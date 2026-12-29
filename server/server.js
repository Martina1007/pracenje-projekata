const express = require('express')
const cors = require('cors')
const db = require('./db') // učitava .env i stvara Knex vezu prema MySQL bazi

const app = express()
const PORT = process.env.PORT || 3000

app.use(cors())
// Veći limit za prijenos logotipa projekta (base64 -> sprema se kao MEDIUMBLOB u MySQL)
app.use(express.json({ limit: '10mb' }))

// Rute REST API-ja
app.use('/api/auth', require('./routes/authRoutes'))
app.use('/api/tip-projekta', require('./routes/tipProjektaRoutes'))
app.use('/api/oznaka', require('./routes/oznakaRoutes'))
app.use('/api/partner', require('./routes/partnerRoutes'))
app.use('/api/projekt', require('./routes/projektRoutes'))
app.use('/api/projekt/:idProjekta/aktivnosti', require('./routes/aktivnostRoutes'))
app.use(
  '/api/projekt/:idProjekta/aktivnosti/:idAktivnosti/zadaci',
  require('./routes/zadatakRoutes'),
)
app.use('/api/zadaci', require('./routes/sviZadaciRoutes'))

app.get('/', (req, res) => {
  res.send('API za praćenje EU projekata radi')
})

app.listen(PORT, async () => {
  console.log(`Server pokrenut na portu ${PORT}`)
  if (!process.env.JWT_SECRET) {
    console.error('U .env datoteci nedostaje JWT_SECRET - prijava neće raditi')
  }
  try {
    await db.raw('SELECT 1')
    console.log(`Spojeno na bazu ${process.env.DB_NAME}`)
  } catch (err) {
    console.error('Spajanje na bazu nije uspjelo:', err.message)
  }
})
