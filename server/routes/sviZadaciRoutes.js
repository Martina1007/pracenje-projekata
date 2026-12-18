// Rute za objedinjeni pregled svih zadataka kroz sve projekte: /api/zadaci
// Dostupno prijavljenim korisnicima (user vidi svoje zadatke, admin vidi sve)
const express = require('express')
const Zadatak = require('../models/zadatakModel')
const { provjeriToken } = require('../middleware/auth')
const { obradiGreskuBaze } = require('../utils/greskeBaze')

const router = express.Router()

const PRIORITETI = ['nizak', 'srednji', 'visok']

router.use(provjeriToken)

// GET /api/zadaci?trazi=...&dovrsen=0|1&prioritet=...&idProjekta=...&samoKasni=true
router.get('/', async (req, res) => {
  const filteri = {
    trazi: (req.query.trazi || '').trim(),
    dovrsen: req.query.dovrsen,
    prioritet: PRIORITETI.includes(req.query.prioritet) ? req.query.prioritet : null,
    idProjekta: Number(req.query.idProjekta) > 0 ? Number(req.query.idProjekta) : null,
    samoKasni: req.query.samoKasni === 'true',
  }

  try {
    res.json(await Zadatak.readSvi(req.user, filteri))
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
})

module.exports = router
