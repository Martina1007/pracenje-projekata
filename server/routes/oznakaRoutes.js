// Rute za katalog tematskih oznaka: /api/oznaka
const express = require('express')
const Oznaka = require('../models/oznakaModel')
const { provjeriToken } = require('../middleware/auth')
const { obradiGreskuBaze } = require('../utils/greskeBaze')

const router = express.Router()

router.use(provjeriToken)

// GET /api/oznaka
router.get('/', async (req, res) => {
  try {
    res.json(await Oznaka.read())
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

// POST /api/oznaka   { naziv }
router.post('/', async (req, res) => {
  const naziv = (req.body.naziv || '').trim()
  if (!naziv) {
    return res.status(400).json({ greska: 'greske.obavezno' })
  }
  try {
    const id = await Oznaka.create(naziv)
    res.status(201).json({ id, naziv })
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

// PUT /api/oznaka/:id   { naziv }
router.put('/:id', async (req, res) => {
  const naziv = (req.body.naziv || '').trim()
  if (!naziv) {
    return res.status(400).json({ greska: 'greske.obavezno' })
  }
  try {
    const broj = await Oznaka.update(req.params.id, naziv)
    if (broj === 0) {
      return res.status(404).json({ greska: 'greske.nePostoji' })
    }
    res.json({ id: Number(req.params.id), naziv })
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

// DELETE /api/oznaka/:id
router.delete('/:id', async (req, res) => {
  try {
    const broj = await Oznaka.remove(req.params.id)
    if (broj === 0) {
      return res.status(404).json({ greska: 'greske.nePostoji' })
    }
    res.status(204).end()
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

module.exports = router
