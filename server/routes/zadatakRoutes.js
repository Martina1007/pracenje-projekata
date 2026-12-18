// Rute za zadatke pojedine aktivnosti:
//   /api/projekt/:idProjekta/aktivnosti/:idAktivnosti/zadaci
const express = require('express')
const Aktivnost = require('../models/aktivnostModel')
const Zadatak = require('../models/zadatakModel')
const { provjeriToken } = require('../middleware/auth')
const { provjeriPristupProjektu } = require('../middleware/projekt')
const { obradiGreskuBaze } = require('../utils/greskeBaze')

const router = express.Router({ mergeParams: true })

router.use(provjeriToken)
router.use(provjeriPristupProjektu)

// Provjera pripada li aktivnost zadanom projektu
router.use(async (req, res, next) => {
  try {
    if (!(await Aktivnost.pripadaProjektu(req.params.idAktivnosti, req.params.idProjekta))) {
      return res.status(404).json({ greska: 'greske.nePostoji' })
    }
    next()
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

const PRIORITETI = ['nizak', 'srednji', 'visok']
const DATUM_REGEX = /^\d{4}-\d{2}-\d{2}$/

function podaciIzZahtjeva(body) {
  return {
    naziv: (body.naziv || '').trim(),
    opisZadatka: (body.opisZadatka || '').trim() || null,
    rokIzvrsenja: (body.rokIzvrsenja || '').trim(),
    prioritet: body.prioritet || 'srednji',
    dovrsen: body.dovrsen ? 1 : 0,
  }
}

function provjeri(p) {
  if (!p.naziv || !p.rokIzvrsenja) return 'greske.obavezno'
  if (!DATUM_REGEX.test(p.rokIzvrsenja)) return 'greske.neispravanDatum'
  if (!PRIORITETI.includes(p.prioritet)) return 'greske.neispravanUnos'
  return null
}

// GET /api/projekt/:idProjekta/aktivnosti/:idAktivnosti/zadaci?trazi=...&dovrsen=0|1
router.get('/', async (req, res) => {
  try {
    const filteri = {
      trazi: (req.query.trazi || '').trim(),
      dovrsen: req.query.dovrsen,
    }
    res.json(await Zadatak.read(req.params.idAktivnosti, filteri))
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

// POST /api/projekt/:idProjekta/aktivnosti/:idAktivnosti/zadaci
router.post('/', async (req, res) => {
  const podaci = podaciIzZahtjeva(req.body)
  const greska = provjeri(podaci)
  if (greska) {
    return res.status(400).json({ greska })
  }
  try {
    const id = await Zadatak.create(req.params.idAktivnosti, podaci)
    res.status(201).json({
      id,
      idAktivnosti: Number(req.params.idAktivnosti),
      ...podaci,
      dovrsen: Boolean(podaci.dovrsen),
    })
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

// PUT /api/projekt/:idProjekta/aktivnosti/:idAktivnosti/zadaci/:id
router.put('/:id', async (req, res) => {
  const podaci = podaciIzZahtjeva(req.body)
  const greska = provjeri(podaci)
  if (greska) {
    return res.status(400).json({ greska })
  }
  try {
    const broj = await Zadatak.update(req.params.id, req.params.idAktivnosti, podaci)
    if (broj === 0) {
      return res.status(404).json({ greska: 'greske.nePostoji' })
    }
    res.json({
      id: Number(req.params.id),
      idAktivnosti: Number(req.params.idAktivnosti),
      ...podaci,
      dovrsen: Boolean(podaci.dovrsen),
    })
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

// PATCH /api/projekt/:idProjekta/aktivnosti/:idAktivnosti/zadaci/:id/dovrsen  { dovrsen: true|false }
router.patch('/:id/dovrsen', async (req, res) => {
  if (typeof req.body.dovrsen !== 'boolean') {
    return res.status(400).json({ greska: 'greske.neispravanUnos' })
  }
  try {
    const broj = await Zadatak.promijeniDovrsen(
      req.params.id,
      req.params.idAktivnosti,
      req.body.dovrsen,
    )
    if (broj === 0) {
      return res.status(404).json({ greska: 'greske.nePostoji' })
    }
    res.json({ id: Number(req.params.id), dovrsen: req.body.dovrsen })
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

// DELETE /api/projekt/:idProjekta/aktivnosti/:idAktivnosti/zadaci/:id
router.delete('/:id', async (req, res) => {
  try {
    const broj = await Zadatak.remove(req.params.id, req.params.idAktivnosti)
    if (broj === 0) {
      return res.status(404).json({ greska: 'greske.nePostoji' })
    }
    res.status(204).end()
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

module.exports = router
