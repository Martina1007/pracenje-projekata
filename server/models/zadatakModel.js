// Pristup tablici "zadatak" (dijete tablice aktivnost)
const db = require('../db')

// Svi zadaci jedne aktivnosti (uz opcionalno filtriranje na backendu)
async function read(idAktivnosti, filteri = {}) {
  const { trazi, dovrsen } = filteri
  const upit = db('zadatak')
    .where('idAktivnosti', idAktivnosti)
    .select('id', 'idAktivnosti', 'naziv', 'opisZadatka', 'rokIzvrsenja', 'prioritet', 'dovrsen')

  if (dovrsen === '0' || dovrsen === '1') {
    upit.where('dovrsen', Number(dovrsen))
  }
  if (trazi) {
    const uzorak = `%${trazi}%`
    upit.where((w) => w.where('naziv', 'like', uzorak).orWhere('opisZadatka', 'like', uzorak))
  }

  const redovi = await upit.orderBy('dovrsen', 'asc').orderBy('rokIzvrsenja', 'asc')
  return redovi.map((z) => ({ ...z, dovrsen: Boolean(z.dovrsen) }))
}

// Pregled svih zadataka kroz sve projekte korisnika (ili sve projekte za admina)
// Podržava pretraživanje i filtriranje preko backenda
async function readSvi(user, filteri = {}) {
  const { trazi, dovrsen, prioritet, idProjekta, samoKasni } = filteri

  const upit = db('zadatak as z')
    .join('aktivnost as a', 'a.id', 'z.idAktivnosti')
    .join('projekt as p', 'p.id', 'a.idProjekta')
    .join('user as u', 'u.id', 'p.idUser')
    .select(
      'z.id',
      'z.idAktivnosti',
      'z.naziv',
      'z.opisZadatka',
      'z.rokIzvrsenja',
      'z.prioritet',
      'z.dovrsen',
      'a.naziv as aktivnost',
      'a.rbr as rbrAktivnosti',
      'p.id as idProjekta',
      'p.naziv as projekt',
      'p.sifra as sifraProjekta',
      'u.username as voditelj',
    )

  if (user.uloga !== 'admin') {
    upit.where('p.idUser', user.id)
  }
  if (idProjekta) {
    upit.where('p.id', idProjekta)
  }
  if (dovrsen === '0' || dovrsen === '1') {
    upit.where('z.dovrsen', Number(dovrsen))
  }
  if (prioritet) {
    upit.where('z.prioritet', prioritet)
  }
  if (samoKasni) {
    upit.where('z.dovrsen', 0).whereRaw('z.rokIzvrsenja < CURDATE()')
  }
  if (trazi) {
    const uzorak = `%${trazi}%`
    upit.where((w) =>
      w
        .where('z.naziv', 'like', uzorak)
        .orWhere('z.opisZadatka', 'like', uzorak)
        .orWhere('a.naziv', 'like', uzorak)
        .orWhere('p.naziv', 'like', uzorak),
    )
  }

  const redovi = await upit.orderBy('z.dovrsen', 'asc').orderBy('z.rokIzvrsenja', 'asc')
  return redovi.map((z) => ({
    ...z,
    dovrsen: Boolean(z.dovrsen),
    voditelj: user.uloga === 'admin' ? z.voditelj : undefined,
  }))
}

async function create(idAktivnosti, podaci) {
  const [id] = await db('zadatak').insert({ ...podaci, idAktivnosti })
  return id
}

async function update(id, idAktivnosti, podaci) {
  return db('zadatak').where({ id, idAktivnosti }).update(podaci)
}

async function promijeniDovrsen(id, idAktivnosti, dovrsen) {
  return db('zadatak').where({ id, idAktivnosti }).update({ dovrsen: dovrsen ? 1 : 0 })
}

async function remove(id, idAktivnosti) {
  return db('zadatak').where({ id, idAktivnosti }).del()
}

module.exports = { read, readSvi, create, update, promijeniDovrsen, remove }
