// Pristup kataloškoj tablici "oznaka" (tematske oznake EU projekata)
const db = require('../db')

async function read() {
  return db('oznaka').select('id', 'naziv').orderBy('naziv')
}

async function create(naziv) {
  const [id] = await db('oznaka').insert({ naziv })
  return id
}

async function update(id, naziv) {
  return db('oznaka').where('id', id).update({ naziv })
}

async function remove(id) {
  return db('oznaka').where('id', id).del()
}

module.exports = { read, create, update, remove }
