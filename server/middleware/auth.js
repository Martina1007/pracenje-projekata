// Middleware funkcije za autentifikaciju i autorizaciju (JWT)
const jwt = require('jsonwebtoken')

// Obavezna prijava - klijent šalje zaglavlje: Authorization: Bearer <token>
function provjeriToken(req, res, next) {
  const zaglavlje = req.headers.authorization || ''
  const token = zaglavlje.startsWith('Bearer ') ? zaglavlje.slice(7) : null

  if (!token) {
    return res.status(401).json({ greska: 'auth.greske.nijePrijavljen' })
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET)
    next()
  } catch {
    return res.status(401).json({ greska: 'auth.greske.istekla' })
  }
}

// Samo administrator - koristi se uvijek nakon provjeriToken
function samoAdmin(req, res, next) {
  if (req.user?.uloga !== 'admin') {
    return res.status(403).json({ greska: 'auth.greske.nemaOvlasti' })
  }
  next()
}

// Neobavezna prijava - za rute koje mogu vidjeti i gosti (npr. javni popis projekata)
function procitajToken(req, res, next) {
  const zaglavlje = req.headers.authorization || ''
  const token = zaglavlje.startsWith('Bearer ') ? zaglavlje.slice(7) : null
  if (token) {
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET)
    } catch {
      // neispravan ili istekao token - zahtjev se obrađuje kao gost
    }
  }
  next()
}

module.exports = { provjeriToken, samoAdmin, procitajToken }
