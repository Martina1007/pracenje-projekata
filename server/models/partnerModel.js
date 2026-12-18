// Pristup kataloškoj tablici "partner" (partnerske institucije na EU projektima)
const db = require('../db')

async function read() {
  return db('partner').select('id', 'naziv', 'drzava', 'grad', 'kontakt').orderBy('naziv')
}

async function create(podaci) {
  const [id] = await db('partner').insert(podaci)
  return id
}

async function update(id, podaci) {
  return db('partner').where('id', id).update(podaci)
}

async function remove(id) {
  return db('partner').where('id', id).del()
}

module.exports = { read, create, update, remove }
