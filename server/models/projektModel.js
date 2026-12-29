// Pristup tablici "projekt" te M:N tablicama "projekt_oznaka" i "projekt_partner"
// Uloge:
//   - gost (user = null): vidi osnovne informacije svih projekata (samo čitanje)
//   - user: vidi i uređuje samo svoje projekte (p.idUser = user.id)
//   - admin: vidi i uređuje sve projekte (može dodatno filtrirati "samoMoji")
const db = require('../db')

// Zajednički dio upita za popis i broj projekata (podržava backend pretraživanje i filtriranje)
function upitPremaFiltru(user, filteri = {}) {
  const { trazi, status, idTip, samoMoji, samoIstaknuti } = filteri
  const upit = db('projekt as p')
    .join('tip_projekta as t', 't.id', 'p.idTip')
    .join('user as u', 'u.id', 'p.idUser')

  // Korisnik s ulogom 'user' vidi isključivo svoje projekte
  if (user && user.uloga !== 'admin') {
    upit.where('p.idUser', user.id)
  } else if (user && user.uloga === 'admin' && samoMoji) {
    upit.where('p.idUser', user.id)
  }

  // Filtriranje samo istaknutih projekata prijavljenog korisnika
  if (user && samoIstaknuti) {
    upit.whereExists(function () {
      this.select(1)
        .from('istaknuti_projekt as ip')
        .whereRaw('ip.idProjekta = p.id')
        .andWhere('ip.idUser', user.id)
    })
  }

  // Filtriranje po statusu
  if (status) {
    upit.where('p.status', status)
  }

  // Filtriranje po tipu projekta
  if (idTip) {
    upit.where('p.idTip', idTip)
  }

  // Pretraživanje na backendu po nazivu, šifri, opisu ili tipu projekta
  if (trazi) {
    const uzorak = `%${trazi}%`
    upit.where((w) =>
      w
        .where('p.naziv', 'like', uzorak)
        .orWhere('p.sifra', 'like', uzorak)
        .orWhere('p.opis', 'like', uzorak)
        .orWhere('t.naziv', 'like', uzorak),
    )
  }

  return upit
}

// Dopušteni stupci za sortiranje na serveru
const SORTIRANJE = {
  sifra: 'p.sifra',
  naziv: 'p.naziv',
  tip: 't.naziv',
  voditelj: 'u.username',
  datumPocetka: 'p.datumPocetka',
  rokZavrsetka: 'p.rokZavrsetka',
  stopaSufinanciranja: 'p.stopaSufinanciranja',
  status: 'p.status',
  ukupniBudzet: db.raw('(SELECT COALESCE(SUM(a.budzet), 0) FROM aktivnost a WHERE a.idProjekta = p.id)'),
}

// Dohvat projekata s oznakama, partnerima i sažecima aktivnosti/zadataka
async function read(user, filteri = {}, poredak = {}) {
  const { sortBy, descending, page = 1, rowsPerPage = 0, idProjekta } = poredak
  const jePrijavljen = !!user
  const jeAdmin = user?.uloga === 'admin'

  const upit = upitPremaFiltru(user, filteri).select(
    'p.id',
    'p.idUser',
    'p.idTip',
    't.naziv as tip',
    'p.sifra',
    'p.naziv',
    'p.opis',
    'p.datumPocetka',
    'p.rokZavrsetka',
    'p.stopaSufinanciranja',
    'p.status',
    db.raw('(p.logo IS NOT NULL) AS imaLogo'),
    'p.datumZadnjePromjene',
    'u.username as voditelj',
  )

  if (idProjekta) {
    upit.where('p.id', idProjekta)
  }

  const stupacSort = SORTIRANJE[sortBy] ?? 'p.rokZavrsetka'
  upit.orderBy(stupacSort, descending ? 'desc' : 'asc').orderBy('p.naziv', 'asc')

  if (rowsPerPage > 0) {
    upit.limit(rowsPerPage).offset((page - 1) * rowsPerPage)
  }

  const projekti = await upit
  if (projekti.length === 0) return []

  const idevi = projekti.map((p) => p.id)

  // Oznake, partneri, budžeti aktivnosti, statistika zadataka i istaknuti projekti - u paralelnim skupnim upitima
  const [oznake, partneri, sumAktivnosti, sumZadaci, istaknutiRedovi] = await Promise.all([
    db('projekt_oznaka as po')
      .join('oznaka as o', 'o.id', 'po.idOznaka')
      .whereIn('po.idProjekta', idevi)
      .select('po.idProjekta', 'o.id', 'o.naziv')
      .orderBy('o.naziv'),
    db('projekt_partner as pp')
      .join('partner as pa', 'pa.id', 'pp.idPartner')
      .whereIn('pp.idProjekta', idevi)
      .select('pp.idProjekta', 'pa.id', 'pa.naziv', 'pa.drzava', 'pa.grad')
      .orderBy('pa.naziv'),
    db('aktivnost')
      .whereIn('idProjekta', idevi)
      .groupBy('idProjekta')
      .select(
        'idProjekta',
        db.raw('COUNT(id) AS brojAktivnosti'),
        db.raw('COALESCE(SUM(budzet), 0) AS ukupniBudzet'),
        db.raw('COALESCE(SUM(utroseno), 0) AS ukupnoUtroseno'),
      ),
    db('zadatak as z')
      .join('aktivnost as a', 'a.id', 'z.idAktivnosti')
      .whereIn('a.idProjekta', idevi)
      .groupBy('a.idProjekta')
      .select(
        'a.idProjekta',
        db.raw('COUNT(z.id) AS brojZadataka'),
        db.raw('COALESCE(SUM(CASE WHEN z.dovrsen = 1 THEN 1 ELSE 0 END), 0) AS brojDovrsenih'),
      ),
    jePrijavljen
      ? db('istaknuti_projekt')
          .where('idUser', user.id)
          .whereIn('idProjekta', idevi)
          .pluck('idProjekta')
      : Promise.resolve([]),
  ])

  const mapaAktivnosti = new Map(sumAktivnosti.map((a) => [a.idProjekta, a]))
  const mapaZadataka = new Map(sumZadaci.map((z) => [z.idProjekta, z]))
  const skupIstaknutih = new Set(istaknutiRedovi)

  return projekti.map((p) => {
    const akt = mapaAktivnosti.get(p.id)
    const zad = mapaZadataka.get(p.id)
    const projektOznake = oznake
      .filter((o) => o.idProjekta === p.id)
      .map((o) => ({ id: o.id, naziv: o.naziv }))
    const projektPartneri = partneri
      .filter((pa) => pa.idProjekta === p.id)
      .map((pa) => ({ id: pa.id, naziv: pa.naziv, drzava: pa.drzava, grad: pa.grad }))

    // Gost vidi osnovne javne informacije projekta bez internih troškova i zadataka
    if (!jePrijavljen) {
      return {
        id: p.id,
        idTip: p.idTip,
        tip: p.tip,
        sifra: p.sifra,
        naziv: p.naziv,
        opis: p.opis,
        datumPocetka: p.datumPocetka,
        rokZavrsetka: p.rokZavrsetka,
        stopaSufinanciranja: p.stopaSufinanciranja,
        status: p.status,
        imaLogo: Boolean(p.imaLogo),
        datumZadnjePromjene: p.datumZadnjePromjene,
        voditelj: p.voditelj,
        ukupniBudzet: Number(akt?.ukupniBudzet ?? 0),
        brojAktivnosti: Number(akt?.brojAktivnosti ?? 0),
        oznake: projektOznake,
        partneri: projektPartneri,
      }
    }

    return {
      ...p,
      imaLogo: Boolean(p.imaLogo),
      voditelj: p.voditelj,
      istaknuti: skupIstaknutih.has(p.id),
      brojAktivnosti: Number(akt?.brojAktivnosti ?? 0),
      ukupniBudzet: Number(akt?.ukupniBudzet ?? 0),
      ukupnoUtroseno: Number(akt?.ukupnoUtroseno ?? 0),
      brojZadataka: Number(zad?.brojZadataka ?? 0),
      brojDovrsenih: Number(zad?.brojDovrsenih ?? 0),
      oznake: projektOznake,
      partneri: projektPartneri,
    }
  })
}

// Ukupan broj projekata prema filtru - za paginaciju tablice
async function broj(user, filteri = {}) {
  const [{ ukupno }] = await upitPremaFiltru(user, filteri).count({ ukupno: 'p.id' })
  return Number(ukupno)
}

// Jedan projekt sa svim podacima (za detalje i ispis)
async function readJedan(id, user) {
  const [projekt] = await read(user, {}, { idProjekta: id })
  return projekt
}

// Osnovni podaci projekta za middleware provjeru vlasništva (bez učitavanja BLOB-a)
async function dohvatiOsnovno(id) {
  return db('projekt').where('id', id).first('id', 'idUser', 'naziv', 'sifra', 'status')
}

// Dohvat binarnog logotipa projekta iz baze (MEDIUMBLOB + MIME tip)
async function dohvatiLogo(id) {
  return db('projekt').where('id', id).first('logo', 'logoTip')
}

// Sažeta statistika za Početnu stranicu (nadzornu ploču)
async function statistika(user) {
  const bazaProjekti = db('projekt')
  if (user && user.uloga !== 'admin') {
    bazaProjekti.where('idUser', user.id)
  }

  const [brojPoStatusu, budzetRed] = await Promise.all([
    bazaProjekti.clone().select('status').count({ broj: 'id' }).groupBy('status'),
    db('aktivnost as a')
      .join('projekt as p', 'p.id', 'a.idProjekta')
      .modify((q) => {
        if (user && user.uloga !== 'admin') q.where('p.idUser', user.id)
      })
      .select(
        db.raw('COALESCE(SUM(a.budzet), 0) AS ukupniBudzet'),
        db.raw('COALESCE(SUM(a.utroseno), 0) AS ukupnoUtroseno'),
      )
      .first(),
  ])

  const statusi = { prijavljen: 0, u_provedbi: 0, zavrsen: 0 }
  for (const r of brojPoStatusu) {
    statusi[r.status] = Number(r.broj)
  }
  const ukupnoProjekata = statusi.prijavljen + statusi.u_provedbi + statusi.zavrsen

  // Gosti vide javni sažetak projekata i budžeta bez detalja zadataka
  if (!user) {
    return {
      ukupnoProjekata,
      ...statusi,
      ukupniBudzet: Number(budzetRed?.ukupniBudzet ?? 0),
    }
  }

  // Prijavljeni korisnici (user / admin) dobivaju i statistiku zadataka i rokova
  const zadaciRed = await db('zadatak as z')
    .join('aktivnost as a', 'a.id', 'z.idAktivnosti')
    .join('projekt as p', 'p.id', 'a.idProjekta')
    .modify((q) => {
      if (user.uloga !== 'admin') q.where('p.idUser', user.id)
    })
    .select(
      db.raw('COUNT(z.id) AS ukupnoZadataka'),
      db.raw('COALESCE(SUM(CASE WHEN z.dovrsen = 1 THEN 1 ELSE 0 END), 0) AS dovrseniZadaci'),
      db.raw(
        'COALESCE(SUM(CASE WHEN z.dovrsen = 0 AND z.rokIzvrsenja < CURDATE() THEN 1 ELSE 0 END), 0) AS kasniZadaci',
      ),
      db.raw(
        'COALESCE(SUM(CASE WHEN z.dovrsen = 0 AND z.rokIzvrsenja BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 7 DAY) THEN 1 ELSE 0 END), 0) AS uskoroZadaci',
      ),
    )
    .first()

  return {
    ukupnoProjekata,
    ...statusi,
    ukupniBudzet: Number(budzetRed?.ukupniBudzet ?? 0),
    ukupnoUtroseno: Number(budzetRed?.ukupnoUtroseno ?? 0),
    ukupnoZadataka: Number(zadaciRed?.ukupnoZadataka ?? 0),
    dovrseniZadaci: Number(zadaciRed?.dovrseniZadaci ?? 0),
    kasniZadaci: Number(zadaciRed?.kasniZadaci ?? 0),
    uskoroZadaci: Number(zadaciRed?.uskoroZadaci ?? 0),
  }
}

// Spremanje M:N veza unutar transakcije
async function spremiOznake(trx, idProjekta, oznake) {
  await trx('projekt_oznaka').where('idProjekta', idProjekta).del()
  if (oznake.length > 0) {
    await trx('projekt_oznaka').insert(oznake.map((idOznaka) => ({ idProjekta, idOznaka })))
  }
}

async function spremiPartnere(trx, idProjekta, partneri) {
  await trx('projekt_partner').where('idProjekta', idProjekta).del()
  if (partneri.length > 0) {
    await trx('projekt_partner').insert(partneri.map((idPartner) => ({ idProjekta, idPartner })))
  }
}

// Novi projekt s oznakama i partnerima u jednoj transakciji
async function create(idUser, podaci, oznake, partneri) {
  return db.transaction(async (trx) => {
    const [id] = await trx('projekt').insert({ ...podaci, idUser })
    await spremiOznake(trx, id, oznake)
    await spremiPartnere(trx, id, partneri)
    return id
  })
}

// Izmjena projekta (user smije samo svoj; admin smije bilo koji)
async function update(id, user, podaci, oznake, partneri) {
  return db.transaction(async (trx) => {
    const upit = trx('projekt').where('id', id)
    if (user.uloga !== 'admin') {
      upit.where('idUser', user.id)
    }
    const broj = await upit.update(podaci)
    if (broj > 0) {
      await spremiOznake(trx, id, oznake)
      await spremiPartnere(trx, id, partneri)
    }
    return broj
  })
}

// Spremanje ili uklanjanje binarnog logotipa u bazi (user smije samo svoj projekt; admin bilo koji)
async function spremiLogo(id, user, buffer, mimeTip) {
  const upit = db('projekt').where('id', id)
  if (user.uloga !== 'admin') {
    upit.where('idUser', user.id)
  }
  return upit.update({
    logo: buffer,
    logoTip: mimeTip,
    datumZadnjePromjene: db.fn.now(),
  })
}

// Brisanje projekta (ON DELETE CASCADE briše aktivnosti, zadatke, oznake, partnere i istaknute)
async function remove(id, user) {
  const upit = db('projekt').where('id', id)
  if (user.uloga !== 'admin') {
    upit.where('idUser', user.id)
  }
  return upit.del()
}

module.exports = {
  read,
  broj,
  readJedan,
  dohvatiOsnovno,
  dohvatiLogo,
  statistika,
  create,
  update,
  spremiLogo,
  remove,
}
