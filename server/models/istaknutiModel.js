// Pristup tablici "istaknuti_projekt" - projekti koje je korisnik označio zvjezdicom (obrati pažnju)
// Primarni ključ je (idUser, idProjekta) - isti projekt ne može biti dvaput istaknut za istog korisnika
const db = require('../db')

async function create(idUser, idProjekta) {
  await db('istaknuti_projekt')
    .insert({ idUser, idProjekta })
    .onConflict(['idUser', 'idProjekta'])
    .ignore()
}

async function remove(idUser, idProjekta) {
  return db('istaknuti_projekt').where({ idUser, idProjekta }).del()
}

module.exports = { create, remove }
