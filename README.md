# Praćenje EU projekata (RIWA projekt)

Klijent–poslužitelj web aplikacija za praćenje EU projekata, projektnih aktivnosti, budžeta i operativnih zadataka izrađena u okviru kolegija **Razvoj interaktivnih web aplikacija** (Veleučilište u Rijeci).

## Struktura projekta

- `server/` — Node.js + Express + Knex + MySQL2 REST API poslužitelj
  - `migrations/pracenje_projekata.sql` — SQL skripta za kreiranje baze i testnih podataka
- `client/` — Quasar Framework + Vue 3 SPA aplikacija

## Postavljanje i pokretanje

### 1. Baza podataka (`ucka.veleri.hr`)
1. Spojite se na svoju MySQL bazu na `ucka.veleri.hr` (HeidiSQL ili phpMyAdmin).
2. Učitajte i izvršite skriptu `server/migrations/pracenje_projekata.sql`.

### 2. Poslužitelj (`server/`)
1. Kopirajte `server/.env.example` u `server/.env` i upišite pristupne podatke za `ucka.veleri.hr` te `JWT_SECRET` (npr. generiran naredbom `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).
2. Instalirajte ovisnosti i pokrenite server:
   ```bash
   cd server
   npm install
   npm run dev
   ```
   Server radi na `http://localhost:3000`.

### 3. Klijent (`client/`)
```bash
cd client
npm install
npm run dev
```
Aplikacija se otvara u pregledniku na `http://localhost:9000`.

## Testni korisnički računi (iz SQL skripte)

| Korisničko ime | Lozinka | Uloga | Ovlasti |
|---|---|---|---|
| `admin` | `admin123` | `admin` | Pregled, uređivanje i brisanje svih projekata (svih korisnika), aktivnosti, zadataka i kataloga (uključujući tipove projekata) |
| `martina` | `korisnik123` | `user` | Pregled, uređivanje i brisanje samo vlastitih projekata (3 projekta), aktivnosti i zadataka |
| `ivan` | `ivan123` | `user` | Pregled, uređivanje i brisanje samo vlastitih projekata (2 projekta), aktivnosti i zadataka |
| `ana` | `ana123` | `user` | Pregled, uređivanje i brisanje samo vlastitih projekata (2 projekta), aktivnosti i zadataka |
| *(bez prijave)* | — | gost | Javni pregled osnovnih informacija o svim projektima s pretraživanjem i detaljima |
