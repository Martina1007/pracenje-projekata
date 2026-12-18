// Pretvaranje grešaka MySQL baze u razumljiv HTTP odgovor klijentu
// Server uvijek vraća ključ prijevoda (greska), a klijent ga prevodi na odabrani jezik
function obradiGreskuBaze(err, res) {
  // UNIQUE ključ - zapis s tim nazivom ili rednim brojem već postoji
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ greska: 'greske.postoji' })
  }
  // Strani ključ - zapis se koristi u drugoj tablici (ON DELETE RESTRICT) pa se ne može obrisati
  if (err.code === 'ER_ROW_IS_REFERENCED_2') {
    return res.status(409).json({ greska: 'greske.koristiSe' })
  }
  // Strani ključ - odabrani roditeljski zapis ne postoji (npr. nepostojeći tip projekta)
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ greska: 'greske.neispravanUnos' })
  }
  console.error(err)
  return res.status(500).json({ greska: 'greske.server' })
}

module.exports = { obradiGreskuBaze }
