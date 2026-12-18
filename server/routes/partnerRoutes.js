// Rute za katalog partnera na EU projektima: /api/partner
const express = require('express')
const Partner = require('../models/partnerModel')
const { provjeriToken } = require('../middleware/auth')
const { obradiGreskuBaze } = require('../utils/greskeBaze')

const router = express.Router()

router.use(provjeriToken)

function podaciIzZahtjeva(body) {
  return {
    naziv: (body.naziv || '').trim(),
    drzava: (body.drzava || '').trim() || null,
    grad: (body.grad || '').trim() || null,
    kontakt: (body.kontakt || '').trim() || null,
  }
}

// GET /api/partner
router.get('/', async (req, res) => {
  try {
    res.json(await Partner.read())
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

// POST /api/partner
router.post('/', async (req, res) => {
  const podaci = podaciIzZahtjeva(req.body)
  if (!podaci.naziv) {
    return res.status(400).json({ greska: 'greske.obavezno' })
  }
  try {
    const id = await Partner.create(podaci)
    res.status(201).json({ id, ...podaci })
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

// PUT /api/partner/:id
router.put('/:id', async (req, res) => {
  const podaci = podaciIzZahtjeva(req.body)
  if (!podaci.naziv) {
    return res.status(400).json({ greska: 'greske.obavezno' })
  }
  try {
    const broj = await Partner.update(req.params.id, podaci)
    if (broj === 0) {
      return res.status(404).json({ greska: 'greske.nePostoji' })
    }
    res.json({ id: Number(req.params.id), ...podaci })
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

// DELETE /api/partner/:id
router.delete('/:id', async (req, res) => {
  try {
    const broj = await Partner.remove(req.params.id)
    if (broj === 0) {
      return res.status(404).json({ greska: 'greske.nePostoji' })
    }
    res.status(204).end()
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

module.exports = router
