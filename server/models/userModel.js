// Pristup tablici "user" - registracija i prijava korisnika
const db = require('../db')

// Provjera postoji li korisnik s tim korisničkim imenom ili e-mailom
async function postoji(username, email) {
  const red = await db('user').where('username', username).orWhere('email', email).first('id')
  return red !== undefined
}

// Novi korisnik - zadana uloga u bazi je 'user'
async function dodaj(username, email, passwordHash) {
  const [id] = await db('user').insert({ username, email, password: passwordHash })
  return id
}

// Dohvat korisnika za prijavu (po korisničkom imenu ili e-mail adresi)
async function dohvatiZaPrijavu(identifikator) {
  return db('user')
    .where('username', identifikator)
    .orWhere('email', identifikator)
    .first('id', 'username', 'email', 'password', 'uloga', 'blokiran')
}

// Dohvat korisnika po ID-u (bez lozinke)
async function dohvatiPoId(id) {
  return db('user').where('id', id).first('id', 'username', 'email', 'uloga', 'blokiran')
}

module.exports = { postoji, dodaj, dohvatiZaPrijavu, dohvatiPoId }
