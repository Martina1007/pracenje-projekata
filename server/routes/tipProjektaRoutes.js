// Rute za katalog tipova EU projekata: /api/tip-projekta
// Čitanje je dostupno svima (i gostima za filtriranje), a unos/izmjena/brisanje samo adminu
const express = require('express')
const TipProjekta = require('../models/tipProjektaModel')
const { provjeriToken, samoAdmin } = require('../middleware/auth')
const { obradiGreskuBaze } = require('../utils/greskeBaze')

const router = express.Router()

// GET /api/tip-projekta
router.get('/', async (req, res) => {
  try {
    res.json(await TipProjekta.read())
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

// POST /api/tip-projekta   { naziv }  - samo admin
router.post('/', provjeriToken, samoAdmin, async (req, res) => {
  const naziv = (req.body.naziv || '').trim()
  if (!naziv) {
    return res.status(400).json({ greska: 'greske.obavezno' })
  }
  try {
    const id = await TipProjekta.create(naziv)
    res.status(201).json({ id, naziv })
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

// PUT /api/tip-projekta/:id   { naziv }  - samo admin
router.put('/:id', provjeriToken, samoAdmin, async (req, res) => {
  const naziv = (req.body.naziv || '').trim()
  if (!naziv) {
    return res.status(400).json({ greska: 'greske.obavezno' })
  }
  try {
    const broj = await TipProjekta.update(req.params.id, naziv)
    if (broj === 0) {
      return res.status(404).json({ greska: 'greske.nePostoji' })
    }
    res.json({ id: Number(req.params.id), naziv })
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

// DELETE /api/tip-projekta/:id  - samo admin
router.delete('/:id', provjeriToken, samoAdmin, async (req, res) => {
  try {
    const broj = await TipProjekta.remove(req.params.id)
    if (broj === 0) {
      return res.status(404).json({ greska: 'greske.nePostoji' })
    }
    res.status(204).end()
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

module.exports = router
