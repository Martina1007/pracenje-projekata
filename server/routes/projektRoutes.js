// Rute za EU projekte: /api/projekt
// Gost: samo osnovni popis projekata (GET / i GET /statistika)
// User: pregled, unos, uređivanje, brisanje i ispis samo svojih projekata
// Admin: pregled, unos, uređivanje, brisanje i ispis svih projekata
const express = require('express')
const Projekt = require('../models/projektModel')
const Aktivnost = require('../models/aktivnostModel')
const Zadatak = require('../models/zadatakModel')
const { provjeriToken, procitajToken } = require('../middleware/auth')
const { obradiGreskuBaze } = require('../utils/greskeBaze')

const router = express.Router()

const STATUSI = ['prijavljen', 'u_provedbi', 'zavrsen']
const DATUM_REGEX = /^\d{4}-\d{2}-\d{2}$/

function podaciIzZahtjeva(body) {
  return {
    idTip: Number(body.idTip),
    sifra: (body.sifra || '').trim() || null,
    naziv: (body.naziv || '').trim(),
    opis: (body.opis || '').trim() || null,
    datumPocetka: (body.datumPocetka || '').trim(),
    rokZavrsetka: (body.rokZavrsetka || '').trim(),
    stopaSufinanciranja: Number(body.stopaSufinanciranja),
    status: body.status || 'prijavljen',
  }
}

// Niz ID-ova iz zahtjeva (za M:N tablice projekt_oznaka i projekt_partner)
function nizIdeva(polje) {
  const niz = polje || []
  if (!Array.isArray(niz)) return null
  const idevi = niz.map(Number)
  if (!idevi.every((id) => Number.isInteger(id) && id > 0)) return null
  return [...new Set(idevi)]
}

function provjeri(p) {
  if (!p.naziv || !p.idTip || !p.datumPocetka || !p.rokZavrsetka) {
    return 'greske.obavezno'
  }
  if (!DATUM_REGEX.test(p.datumPocetka) || !DATUM_REGEX.test(p.rokZavrsetka)) {
    return 'greske.neispravanDatum'
  }
  if (p.rokZavrsetka < p.datumPocetka) {
    return 'greske.rokPrijePocetka'
  }
  if (
    !Number.isInteger(p.stopaSufinanciranja) ||
    p.stopaSufinanciranja < 0 ||
    p.stopaSufinanciranja > 100
  ) {
    return 'greske.neispravanPostotak'
  }
  if (!STATUSI.includes(p.status)) {
    return 'greske.neispravanUnos'
  }
  return null
}

// ===== Rute dostupne i gostima (procitajToken) =====

// GET /api/projekt/statistika - sažetak za Početnu stranicu
router.get('/statistika', procitajToken, async (req, res) => {
  try {
    res.json(await Projekt.statistika(req.user ?? null))
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

// GET /api/projekt?trazi=...&status=...&idTip=...&samoMoji=true&sortBy=...&descending=...&page=1&rowsPerPage=10
router.get('/', procitajToken, async (req, res) => {
  const status = STATUSI.includes(req.query.status) ? req.query.status : null
  const idTip = Number(req.query.idTip) > 0 ? Number(req.query.idTip) : null
  const filteri = {
    trazi: (req.query.trazi || '').trim(),
    status,
    idTip,
    samoMoji: req.query.samoMoji === 'true',
  }
  const poredak = {
    sortBy: req.query.sortBy,
    descending: req.query.descending === 'true',
    page: Math.max(1, Number(req.query.page) || 1),
    rowsPerPage: Math.max(0, Number(req.query.rowsPerPage) || 0),
  }

  try {
    const user = req.user ?? null
    const [rows, rowsNumber] = await Promise.all([
      Projekt.read(user, filteri, poredak),
      Projekt.broj(user, filteri),
    ])
    res.json({ rows, rowsNumber })
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

// ===== Sve rute ispod traže prijavljenog korisnika =====
router.use(provjeriToken)

// GET /api/projekt/:id/ispis - cjeloviti izvještaj projekta (aktivnosti + zadaci) za ispis / PDF
router.get('/:id/ispis', async (req, res) => {
  try {
    const projekt = await Projekt.readJedan(req.params.id, req.user)
    if (!projekt) {
      return res.status(404).json({ greska: 'greske.nePostoji' })
    }
    const aktivnosti = await Aktivnost.read(projekt.id)
    for (const aktivnost of aktivnosti) {
      aktivnost.zadaci = await Zadatak.read(aktivnost.id)
    }
    projekt.aktivnosti = aktivnosti
    res.json(projekt)
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

// POST /api/projekt
router.post('/', async (req, res) => {
  const podaci = podaciIzZahtjeva(req.body)
  const oznake = nizIdeva(req.body.oznake)
  const partneri = nizIdeva(req.body.partneri)
  const greska = oznake && partneri ? provjeri(podaci) : 'greske.neispravanUnos'
  if (greska) {
    return res.status(400).json({ greska })
  }

  try {
    const id = await Projekt.create(req.user.id, podaci, oznake, partneri)
    res.status(201).json({ id })
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

// PUT /api/projekt/:id
router.put('/:id', async (req, res) => {
  const podaci = podaciIzZahtjeva(req.body)
  const oznake = nizIdeva(req.body.oznake)
  const partneri = nizIdeva(req.body.partneri)
  const greska = oznake && partneri ? provjeri(podaci) : 'greske.neispravanUnos'
  if (greska) {
    return res.status(400).json({ greska })
  }

  try {
    const broj = await Projekt.update(req.params.id, req.user, podaci, oznake, partneri)
    if (broj === 0) {
      return res.status(404).json({ greska: 'greske.nePostoji' })
    }
    res.json({ id: Number(req.params.id) })
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

// DELETE /api/projekt/:id
router.delete('/:id', async (req, res) => {
  try {
    const broj = await Projekt.remove(req.params.id, req.user)
    if (broj === 0) {
      return res.status(404).json({ greska: 'greske.nePostoji' })
    }
    res.status(204).end()
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

module.exports = router
