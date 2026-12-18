// Middleware koji provjerava postoji li projekt i ima li korisnik pravo pristupa
// (vlasnik projekta ili administrator)
const Projekt = require('../models/projektModel')
const { obradiGreskuBaze } = require('../utils/greskeBaze')

async function provjeriPristupProjektu(req, res, next) {
  try {
    const projekt = await Projekt.dohvatiOsnovno(req.params.idProjekta)
    if (!projekt) {
      return res.status(404).json({ greska: 'greske.nePostoji' })
    }
    const jeVlasnik = projekt.idUser === req.user.id
    const jeAdmin = req.user.uloga === 'admin'
    if (!jeVlasnik && !jeAdmin) {
      return res.status(403).json({ greska: 'auth.greske.nemaOvlasti' })
    }
    req.projekt = projekt
    next()
  } catch (err) {
    obradiGreskuBaze(err, res)
  }
}

module.exports = { provjeriPristupProjektu }
