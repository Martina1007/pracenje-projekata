// Pristup kataloškoj tablici "tip_projekta"
const db = require('../db')

// Svi tipovi EU projekata poredani po nazivu
async function read() {
  return db('tip_projekta').select('id', 'naziv').orderBy('naziv')
}

async function create(naziv) {
  const [id] = await db('tip_projekta').insert({ naziv })
  return id
}

async function update(id, naziv) {
  return db('tip_projekta').where('id', id).update({ naziv })
}

async function remove(id) {
  return db('tip_projekta').where('id', id).del()
}

module.exports = { read, create, update, remove }
