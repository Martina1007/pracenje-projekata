// Pristup tablici "aktivnost" (dijete tablice projekt)
const db = require('../db')

// Sve aktivnosti jednog projekta, s brojem zadataka i dovršenih zadataka
async function read(idProjekta) {
  const aktivnosti = await db('aktivnost')
    .where('idProjekta', idProjekta)
    .select('id', 'idProjekta', 'rbr', 'naziv', 'budzet', 'utroseno')
    .orderBy('rbr', 'asc')

  if (aktivnosti.length === 0) return []

  const idevi = aktivnosti.map((a) => a.id)
  const sumZadaci = await db('zadatak')
    .whereIn('idAktivnosti', idevi)
    .groupBy('idAktivnosti')
    .select(
      'idAktivnosti',
      db.raw('COUNT(id) AS brojZadataka'),
      db.raw('COALESCE(SUM(CASE WHEN dovrsen = 1 THEN 1 ELSE 0 END), 0) AS brojDovrsenih'),
    )

  const mapa = new Map(sumZadaci.map((z) => [z.idAktivnosti, z]))

  return aktivnosti.map((a) => {
    const z = mapa.get(a.id)
    return {
      ...a,
      budzet: Number(a.budzet ?? 0),
      utroseno: Number(a.utroseno ?? 0),
      brojZadataka: Number(z?.brojZadataka ?? 0),
      brojDovrsenih: Number(z?.brojDovrsenih ?? 0),
    }
  })
}

// Provjera pripada li aktivnost zadanom projektu
async function pripadaProjektu(idAktivnosti, idProjekta) {
  const red = await db('aktivnost')
    .where({ id: idAktivnosti, idProjekta })
    .first('id', 'naziv')
  return red !== undefined
}

async function create(idProjekta, podaci) {
  const [id] = await db('aktivnost').insert({ ...podaci, idProjekta })
  return id
}

async function update(id, idProjekta, podaci) {
  return db('aktivnost').where({ id, idProjekta }).update(podaci)
}

async function remove(id, idProjekta) {
  return db('aktivnost').where({ id, idProjekta }).del()
}

module.exports = { read, pripadaProjektu, create, update, remove }
