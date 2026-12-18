// Pomoćne funkcije za formatiranje iznosa (EUR), datuma i statusa rokova

export function formatEuro(iznos) {
  const broj = Number(iznos || 0)
  return (
    broj.toLocaleString('hr-HR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + ' €'
  )
}

export function formatDatum(isoDatum) {
  if (!isoDatum) return '–'
  const cisti = String(isoDatum).slice(0, 10)
  const dijelovi = cisti.split('-')
  if (dijelovi.length !== 3) return cisti
  return `${dijelovi[2]}.${dijelovi[1]}.${dijelovi[0]}.`
}

// Procjena roka izvršenja zadatka: 'dovrsen' | 'kasni' | 'uskoro' | 'uredno'
export function statusRoka(rokIso, dovrsen) {
  if (dovrsen) return 'dovrsen'
  if (!rokIso) return 'uredno'
  const danas = new Date()
  danas.setHours(0, 0, 0, 0)
  const rok = new Date(String(rokIso).slice(0, 10) + 'T00:00:00')
  const razlikaDana = Math.ceil((rok - danas) / (1000 * 60 * 60 * 24))
  if (razlikaDana < 0) return 'kasni'
  if (razlikaDana <= 7) return 'uskoro'
  return 'uredno'
}

export const bojaStatusaProjekta = {
  prijavljen: 'info',
  u_provedbi: 'warning',
  zavrsen: 'positive',
}

export const bojaPrioriteta = {
  nizak: 'grey-7',
  srednji: 'primary',
  visok: 'negative',
}
