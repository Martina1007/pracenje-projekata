// Rute za aktivnosti projekta: /api/projekt/:idProjekta/aktivnosti
// mergeParams: true omogućuje čitanje :idProjekta iz rute u server.js
const express = require('express')
const Aktivnost = require('../models/aktivnostModel')
const { provjeriToken } = require('../middleware/auth')
const { provjeriPristupProjektu } = require('../middleware/projekt')
const { obradiGreskuBaze } = require('../utils/greskeBaze')

const router = express.Router({ mergeParams: true })

router.use(provjeriToken)
router.use(provjeriPristupProjektu)

function podaciIzZahtjeva(body) {
  return {
    rbr: Number(body.rbr),
    naziv: (body.naziv || '').trim(),
    budzet: body.budzet === '' || body.budzet === null || body.budzet === undefined ? 0 : Number(body.budzet),
    utroseno:
      body.utroseno === '' || body.utroseno === null || body.utroseno === undefined
        ? 0
        : Number(body.utroseno),
  }
}

function provjeri(p) {
  if (!p.naziv) return 'greske.obavezno'
  if (!Number.isInteger(p.rbr) || p.rbr < 1) return 'greske.neispravanBroj'
  if (Number.isNaN(p.budzet) || p.budzet < 0) return 'greske.neispravanBroj'
  if (Number.isNaN(p.utroseno) || p.utroseno < 0) return 'greske.neispravanBroj'
  return null
}

// GET /api/projekt/:idProjekta/aktivnosti
router.get('/', async (req, res) => {
  try {
    res.json(await Aktivnost.read(req.params.idProjekta))
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

// POST /api/projekt/:idProjekta/aktivnosti
router.post('/', async (req, res) => {
  const podaci = podaciIzZahtjeva(req.body)
  const greska = provjeri(podaci)
  if (greska) {
    return res.status(400).json({ greska })
  }
  try {
    const id = await Aktivnost.create(req.params.idProjekta, podaci)
    res.status(201).json({ id, idProjekta: Number(req.params.idProjekta), ...podaci })
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

// PUT /api/projekt/:idProjekta/aktivnosti/:id
router.put('/:id', async (req, res) => {
  const podaci = podaciIzZahtjeva(req.body)
  const greska = provjeri(podaci)
  if (greska) {
    return res.status(400).json({ greska })
  }
  try {
    const broj = await Aktivnost.update(req.params.id, req.params.idProjekta, podaci)
    if (broj === 0) {
      return res.status(404).json({ greska: 'greske.nePostoji' })
    }
    res.json({ id: Number(req.params.id), idProjekta: Number(req.params.idProjekta), ...podaci })
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

// DELETE /api/projekt/:idProjekta/aktivnosti/:id
router.delete('/:id', async (req, res) => {
  try {
    const broj = await Aktivnost.remove(req.params.id, req.params.idProjekta)
    if (broj === 0) {
      return res.status(404).json({ greska: 'greske.nePostoji' })
    }
    res.status(204).end()
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

module.exports = router
