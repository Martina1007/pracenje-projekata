// Spajanje na MySQL bazu pomoću Knexa - "query builder"
// Pristupni podaci čitaju se iz .env datoteke - nikad se ne pišu u izvorni kod
require('dotenv').config()
const knex = require('knex')

const db = knex({
  client: 'mysql2',
  connection: {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    // Stupce tipa DECIMAL vraća kao broj (1250.5), a ne kao tekst ('1250.50')
    decimalNumbers: true,
    // Stupce tipa DATE/DATETIME vraća kao string ('2026-05-01'), bez pomaka vremenske zone
    dateStrings: true,
  },
  pool: { min: 0, max: 10 },
})

module.exports = db
