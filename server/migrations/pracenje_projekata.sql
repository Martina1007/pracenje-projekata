-- ==============================================================================
--  Skripta za kreiranje baze podataka: Praćenje EU projekata
--  Kolegij: Razvoj interaktivnih web aplikacija (RIWA) - Veleučilište u Rijeci
--
--  Relacijski model:
--    user             (id, username, email, password, uloga, blokiran)
--    tip_projekta     (id, naziv)
--    oznaka           (id, naziv)
--    partner          (id, naziv, drzava, grad, kontakt)
--    projekt          (id, idUser, idTip, sifra, naziv, opis, datumPocetka,
--                      rokZavrsetka, stopaSufinanciranja, status, datumZadnjePromjene)
--    projekt_oznaka   (idProjekta, idOznaka)             -- M:N agregacija
--    projekt_partner  (idProjekta, idPartner)            -- M:N agregacija
--    aktivnost        (id, idProjekta, rbr, naziv, budzet, utroseno)
--    zadatak          (id, idAktivnosti, naziv, opisZadatka, rokIzvrsenja,
--                      prioritet, dovrsen)
--
--  Obavezni tipovi podataka prema specifikaciji kolegija:
--    integer  -> projekt.stopaSufinanciranja, aktivnost.rbr
--    decimal  -> aktivnost.budzet, aktivnost.utroseno
--    string   -> naziv, opis, sifra, opisZadatka, drzava, grad, kontakt
--    boolean  -> zadatak.dovrsen, user.blokiran
--    enum     -> projekt.status, zadatak.prioritet, user.uloga
--    date     -> projekt.datumPocetka, projekt.rokZavrsetka, zadatak.rokIzvrsenja
-- ==============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- Brisanje postojećih tablica (od djece prema roditeljima)
DROP TABLE IF EXISTS istaknuti_projekt;
DROP TABLE IF EXISTS zadatak;
DROP TABLE IF EXISTS aktivnost;
DROP TABLE IF EXISTS projekt_partner;
DROP TABLE IF EXISTS projekt_oznaka;
DROP TABLE IF EXISTS projekt;
DROP TABLE IF EXISTS partner;
DROP TABLE IF EXISTS oznaka;
DROP TABLE IF EXISTS tip_projekta;
DROP TABLE IF EXISTS user;

SET FOREIGN_KEY_CHECKS = 1;

-- ==============================================================================
-- 1. USER (Korisnici aplikacije - prijava i uloge)
-- ==============================================================================
CREATE TABLE user (
    id        INT                   NOT NULL AUTO_INCREMENT COMMENT 'Jedinstveni identifikator korisnika',
    username  VARCHAR(50)           NOT NULL                COMMENT 'Korisničko ime - jedinstveno',
    email     VARCHAR(255)          NOT NULL                COMMENT 'E-mail adresa - jedinstvena',
    password  VARCHAR(255)          NOT NULL                COMMENT 'Bcrypt hash lozinke',
    uloga     ENUM('user', 'admin') NOT NULL DEFAULT 'user' COMMENT 'user = samo svoji projekti; admin = svi projekti i šifrarnik tipova',
    blokiran  BOOLEAN               NOT NULL DEFAULT 0      COMMENT 'Blokirani korisnik se ne može prijaviti (0=ne, 1=da)',
    PRIMARY KEY (id),
    UNIQUE KEY uq_user_username (username),
    UNIQUE KEY uq_user_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_croatian_ci
COMMENT='Korisnici sustava za praćenje EU projekata';

-- ==============================================================================
-- 2. TIP PROJEKTA (Kataloška tablica - uređuje samo admin)
-- ==============================================================================
CREATE TABLE tip_projekta (
    id     INT          NOT NULL AUTO_INCREMENT COMMENT 'Jedinstveni identifikator tipa projekta',
    naziv  VARCHAR(255) NOT NULL                COMMENT 'Naziv tipa/programa EU projekta (npr. Erasmus+, Obzor Europa)',
    PRIMARY KEY (id),
    UNIQUE KEY uq_tip_naziv (naziv)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_croatian_ci
COMMENT='Tipovi / programi EU projekata - koristi se za kategorizaciju';

-- ==============================================================================
-- 3. OZNAKA (Kataloška tablica za M:N vezu s projektima)
-- ==============================================================================
CREATE TABLE oznaka (
    id     INT         NOT NULL AUTO_INCREMENT COMMENT 'Jedinstveni identifikator oznake',
    naziv  VARCHAR(80) NOT NULL                COMMENT 'Naziv tematske oznake (npr. Digitalizacija, Zelena tranzicija)',
    PRIMARY KEY (id),
    UNIQUE KEY uq_oznaka_naziv (naziv)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_croatian_ci
COMMENT='Tematske oznake EU projekata';

-- ==============================================================================
-- 4. PARTNER (Kataloška tablica partnerskih institucija za M:N vezu)
-- ==============================================================================
CREATE TABLE partner (
    id       INT          NOT NULL AUTO_INCREMENT COMMENT 'Jedinstveni identifikator partnera',
    naziv    VARCHAR(255) NOT NULL                COMMENT 'Naziv partnerske organizacije/institucije',
    drzava   VARCHAR(100) NULL                    COMMENT 'Država sjedišta partnera',
    grad     VARCHAR(100) NULL                    COMMENT 'Grad sjedišta partnera',
    kontakt  VARCHAR(255) NULL                    COMMENT 'Kontakt osoba ili e-mail',
    PRIMARY KEY (id),
    UNIQUE KEY uq_partner_naziv (naziv)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_croatian_ci
COMMENT='Partnerske institucije koje sudjeluju na EU projektima';

-- ==============================================================================
-- 5. PROJEKT (Glavna tablica - dijete od user i tip_projekta)
-- ==============================================================================
CREATE TABLE projekt (
    id                   INT                                       NOT NULL AUTO_INCREMENT COMMENT 'Jedinstveni identifikator projekta',
    idUser               INT                                       NOT NULL                COMMENT 'Vanjski ključ - voditelj / vlasnik projekta (user.id)',
    idTip                INT                                       NOT NULL                COMMENT 'Vanjski ključ - tip projekta (tip_projekta.id)',
    sifra                VARCHAR(50)                               NULL                    COMMENT 'Službena referentna šifra EU projekta (npr. UP.03.1.1.02.0027)',
    naziv                VARCHAR(255)                              NOT NULL                COMMENT 'Naziv EU projekta',
    opis                 LONGTEXT                                  NULL                    COMMENT 'Detaljan opis i ciljevi projekta',
    datumPocetka         DATE                                      NOT NULL                COMMENT 'Datum početka provedbe projekta',
    rokZavrsetka         DATE                                      NOT NULL                COMMENT 'Krajnji rok završetka projekta',
    stopaSufinanciranja  INT                                       NOT NULL DEFAULT 85     COMMENT 'Postotak EU sufinanciranja (0 - 100%)',
    status               ENUM('prijavljen', 'u_provedbi', 'zavrsen') NOT NULL DEFAULT 'prijavljen'
                                                                                           COMMENT 'Trenutni status EU projekta',
    logo                 MEDIUMBLOB                                NULL                    COMMENT 'Binarni sadržaj logotipa projekta (BLOB)',
    logoTip              VARCHAR(50)                               NULL                    COMMENT 'MIME tip logotipa (npr. image/png, image/jpeg)',
    datumZadnjePromjene  DATETIME                                  NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                                                                                           COMMENT 'Datum i vrijeme zadnje izmjene zapisa',
    PRIMARY KEY (id),
    UNIQUE KEY uq_projekt_user_naziv (idUser, naziv),
    CONSTRAINT fk_projekt_user FOREIGN KEY (idUser) REFERENCES user (id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_projekt_tip FOREIGN KEY (idTip) REFERENCES tip_projekta (id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_croatian_ci
COMMENT='Glavna tablica za evidentiranje i praćenje EU projekata';

-- ==============================================================================
-- 6. PROJEKT_OZNAKA (M:N agregacija projekt - oznaka)
-- ==============================================================================
CREATE TABLE projekt_oznaka (
    idProjekta  INT NOT NULL COMMENT 'Vanjski ključ - projekt (projekt.id)',
    idOznaka    INT NOT NULL COMMENT 'Vanjski ključ - oznaka (oznaka.id)',
    PRIMARY KEY (idProjekta, idOznaka),
    CONSTRAINT fk_po_projekt FOREIGN KEY (idProjekta) REFERENCES projekt (id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_po_oznaka FOREIGN KEY (idOznaka) REFERENCES oznaka (id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_croatian_ci
COMMENT='Poveznica projekata i njihovih tematskih oznaka';

-- ==============================================================================
-- 6b. ISTAKNUTI_PROJEKT (M:N - korisnik označava prioritetne projekte zvjezdicom)
-- ==============================================================================
CREATE TABLE istaknuti_projekt (
    idUser      INT NOT NULL COMMENT 'Vanjski ključ - korisnik (user.id)',
    idProjekta  INT NOT NULL COMMENT 'Vanjski ključ - projekt (projekt.id)',
    PRIMARY KEY (idUser, idProjekta),
    CONSTRAINT fk_ip_user FOREIGN KEY (idUser) REFERENCES user (id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_ip_projekt FOREIGN KEY (idProjekta) REFERENCES projekt (id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_croatian_ci
COMMENT='Istaknuti (prioritetni) projekti koje pojedini korisnik označava zvjezdicom';

-- ==============================================================================
-- 7. PROJEKT_PARTNER (M:N agregacija projekt - partner)
-- ==============================================================================
CREATE TABLE projekt_partner (
    idProjekta  INT NOT NULL COMMENT 'Vanjski ključ - projekt (projekt.id)',
    idPartner   INT NOT NULL COMMENT 'Vanjski ključ - partner (partner.id)',
    PRIMARY KEY (idProjekta, idPartner),
    CONSTRAINT fk_pp_projekt FOREIGN KEY (idProjekta) REFERENCES projekt (id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_pp_partner FOREIGN KEY (idPartner) REFERENCES partner (id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_croatian_ci
COMMENT='Partnerske institucije uključene u pojedini EU projekt';

-- ==============================================================================
-- 8. AKTIVNOST (Dijete od projekt, Roditelj od zadatak)
-- ==============================================================================
CREATE TABLE aktivnost (
    id          INT           NOT NULL AUTO_INCREMENT COMMENT 'Jedinstveni identifikator aktivnosti',
    idProjekta  INT           NOT NULL                COMMENT 'Vanjski ključ - projekt kojem aktivnost pripada (projekt.id)',
    rbr         INT           NOT NULL                COMMENT 'Redni broj aktivnosti / radnog paketa unutar projekta',
    naziv       VARCHAR(255)  NOT NULL                COMMENT 'Naziv projektne aktivnosti',
    budzet      DECIMAL(12,2) NOT NULL DEFAULT 0.00   COMMENT 'Planirani budžet aktivnosti u EUR',
    utroseno    DECIMAL(12,2) NOT NULL DEFAULT 0.00   COMMENT 'Dosad utrošeni iznos u EUR',
    PRIMARY KEY (id),
    UNIQUE KEY uq_aktivnost_projekt_rbr (idProjekta, rbr),
    CONSTRAINT fk_aktivnost_projekt FOREIGN KEY (idProjekta) REFERENCES projekt (id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_croatian_ci
COMMENT='Aktivnosti unutar pojedinog EU projekta';

-- ==============================================================================
-- 9. ZADATAK (Dijete od aktivnost)
-- ==============================================================================
CREATE TABLE zadatak (
    id            INT                                 NOT NULL AUTO_INCREMENT COMMENT 'Jedinstveni identifikator zadatka',
    idAktivnosti  INT                                 NOT NULL                COMMENT 'Vanjski ključ - aktivnost kojoj zadatak pripada (aktivnost.id)',
    naziv         VARCHAR(255)                        NOT NULL                COMMENT 'Kratki naziv zadatka',
    opisZadatka   LONGTEXT                            NULL                    COMMENT 'Detaljan opis postupka / isporuke zadatka',
    rokIzvrsenja  DATE                                NOT NULL                COMMENT 'Krajnji rok izvršenja zadatka',
    prioritet     ENUM('nizak', 'srednji', 'visok')   NOT NULL DEFAULT 'srednji'
                                                                              COMMENT 'Prioritet izvršenja zadatka',
    dovrsen       BOOLEAN                             NOT NULL DEFAULT 0      COMMENT 'Oznaka je li zadatak dovršen (0=ne, 1=da)',
    PRIMARY KEY (id),
    CONSTRAINT fk_zadatak_aktivnost FOREIGN KEY (idAktivnosti) REFERENCES aktivnost (id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_croatian_ci
COMMENT='Konkretni operativni zadaci unutar pojedine aktivnosti';

-- ==============================================================================
--  POČETNI TESTNI PODACI
--  Testni korisnici:
--    1) admin   / admin123     (uloga: admin - vidi i uređuje sve projekte i tipove)
--    2) martina / korisnik123  (uloga: user  - vidi i uređuje samo svoje projekte)
--    3) ivan    / ivan123      (uloga: user  - vidi i uređuje samo svoje projekte)
--    4) ana     / ana123       (uloga: user  - vidi i uređuje samo svoje projekte)
-- ==============================================================================

INSERT INTO user (id, username, email, password, uloga, blokiran) VALUES
(1, 'admin',   'admin@eu-projekti.hr',   '$2b$10$/06aPY9AUzFmK18FLoxzMeBjJRBwdBE3qTlZzwo7NDT5NVAsFpY.O', 'admin', 0),
(2, 'martina', 'martina@eu-projekti.hr', '$2b$10$eTjzLOSXLh1DMmsPhfqSNu.TQM1zZW.u1hxAD9Rt/8.Vx/PWQLXr2', 'user',  0),
(3, 'ivan',    'ivan@eu-projekti.hr',    '$2b$10$l//03PRVYpvqqJbP7n5/8u/pjs6de7Rx8xnL3ZnrT2BIdd3gQIQvu', 'user',  0),
(4, 'ana',     'ana@eu-projekti.hr',     '$2b$10$0FINKRYS7MTAVn.T3jkm9.LqreaWyfIpdsudz2/Gi/KpqVNopgEay', 'user',  0);

INSERT INTO tip_projekta (id, naziv) VALUES
(1, 'Erasmus+'),
(2, 'Obzor Europa (Horizon Europe)'),
(3, 'NPOO - Nacionalni plan oporavka i otpornosti'),
(4, 'Interreg - Prekogranična suradnja'),
(5, 'ESF+ - Europski socijalni fond plus'),
(6, 'EFRR - Infrastrukturni projekti');

INSERT INTO oznaka (id, naziv) VALUES
(1, 'Digitalizacija'),
(2, 'Zelena tranzicija'),
(3, 'Obrazovanje i edukacija'),
(4, 'Istraživanje i razvoj'),
(5, 'Nabava opreme'),
(6, 'Mobilnost'),
(7, 'Održiva energija'),
(8, 'Inovacije');

INSERT INTO partner (id, naziv, drzava, grad, kontakt) VALUES
(1, 'Veleučilište u Rijeci',              'Hrvatska',  'Rijeka',    'projekti@veleri.hr'),
(2, 'Sveučilište u Rijeci',               'Hrvatska',  'Rijeka',    'ured.projekti@uniri.hr'),
(3, 'Grad Rijeka',                        'Hrvatska',  'Rijeka',    'eu@rijeka.hr'),
(4, 'Sveučilište u Ljubljani',            'Slovenija', 'Ljubljana', 'eu-office@uni-lj.si'),
(5, 'Politecnico di Milano',              'Italija',   'Milano',    'grants@polimi.it'),
(6, 'Hrvatska gospodarska komora - ŽK RI','Hrvatska',  'Rijeka',    'hgkri@hgk.hr');

INSERT INTO projekt (id, idUser, idTip, sifra, naziv, opis, datumPocetka, rokZavrsetka, stopaSufinanciranja, status) VALUES
(1, 2, 3, 'NPOO.C1.1.2.R2-I3.01', 'Digitalna transformacija laboratorija i nastave',
 'Modernizacija informatičke infrastrukture, nabava IoT opreme i razvoj digitalnih nastavnih sadržaja za studente i nastavnike.',
 '2026-01-15', '2027-06-30', 85, 'u_provedbi'),
(2, 2, 1, '2026-1-HR01-KA220-HED', 'Pametni zeleni kampusi u regiji',
 'Suradnja visokoškolskih ustanova na razvoju mikrokvalifikacija iz područja održivog razvoja i energetske učinkovitosti.',
 '2026-09-01', '2028-08-31', 80, 'prijavljen'),
(3, 1, 4, 'SI-HR-2025-0142', 'Jadranska mreža za održivu mobilnost',
 'Prekogranični projekt razvoja pametnih biciklističkih i mikromobilnosnih sustava između Rijeke i Ljubljane.',
 '2025-03-01', '2027-02-28', 85, 'u_provedbi'),
(4, 2, 5, 'UP.03.1.1.02.0027', 'Veleri IoT škola i jačanje kompetencija',
 'Izrada kurikuluma i priručnika za internet stvari te provedba praktičnih radionica za studente stručnih studija.',
 '2024-02-01', '2025-11-30', 100, 'zavrsen'),
(5, 3, 2, 'HORIZON-CL4-2026-AI', 'Primjena umjetne inteligencije u pomorskoj logistici',
 'Razvoj prediktivnih AI algoritama za optimizaciju lučkog prometa, smanjenje čekanja brodova i emisija CO2.',
 '2026-02-01', '2028-01-31', 100, 'u_provedbi'),
(6, 3, 6, 'EFRR.04.2.1-011', 'Energetska obnova i solarne elektrane na zgradama',
 'Postavljanje fotonaponskih panela i pametnog sustava mjerenja potrošnje na zgradama javne namjene.',
 '2027-01-01', '2028-12-31', 85, 'prijavljen'),
(7, 4, 1, '2026-1-HR01-KA131-HED', 'Međunarodna mobilnost studenata i nastavnika 2026',
 'Organizacija studijskih boravaka, stručnih praksi i gostujućih predavanja na partnerskim institucijama u EU.',
 '2026-06-01', '2027-07-31', 100, 'u_provedbi'),
(8, 4, 5, 'SF.3.4.06.0019', 'Podrška studentima s invaliditetom i inkluzivno obrazovanje',
 'Nabava asistivne tehnologije, prilagodba nastavnih materijala i edukacija nastavnika za inkluzivnu nastavu.',
 '2024-09-01', '2026-08-31', 95, 'zavrsen');

INSERT INTO projekt_oznaka (idProjekta, idOznaka) VALUES
(1, 1), (1, 3), (1, 5),
(2, 2), (2, 3), (2, 7),
(3, 2), (3, 6), (3, 8),
(4, 1), (4, 3), (4, 4),
(5, 1), (5, 4), (5, 8),
(6, 2), (6, 7),
(7, 3), (7, 6),
(8, 3), (8, 5);

INSERT INTO projekt_partner (idProjekta, idPartner) VALUES
(1, 1), (1, 2),
(2, 1), (2, 4), (2, 5),
(3, 1), (3, 3), (3, 4), (3, 6),
(4, 1), (4, 6),
(5, 1), (5, 5), (5, 6),
(6, 1), (6, 3),
(7, 1), (7, 4), (7, 5),
(8, 1), (8, 2), (8, 3);

INSERT INTO aktivnost (id, idProjekta, rbr, naziv, budzet, utroseno) VALUES
-- Projekt 1 (martina)
(1,  1, 1, 'Upravljanje projektom i vidljivost',        18500.00,  9200.00),
(2,  1, 2, 'Nabava laboratorijske i mrežne opreme',     95000.00, 62400.00),
(3,  1, 3, 'Edukacija zaposlenika i izrada priručnika', 26500.00,  8100.00),
-- Projekt 2 (martina)
(4,  2, 1, 'Priprema prijavne dokumentacije i partnerstva', 12000.00, 2500.00),
(5,  2, 2, 'Razvoj kurikuluma mikrokvalifikacija',      48000.00,     0.00),
-- Projekt 3 (admin)
(6,  3, 1, 'Analiza prometnih tokova i studija',        34000.00, 31500.00),
(7,  3, 2, 'Pilot postavljanje pametnih stanica',      120000.00, 54000.00),
-- Projekt 4 (martina - završen)
(8,  4, 1, 'Izrada nastavnih materijala za IoT',        22000.00, 22000.00),
(9,  4, 2, 'Provedba radionica i završno izvješće',     19500.00, 19450.00),
-- Projekt 5 (ivan)
(10, 5, 1, 'Istraživanje i prikupljanje lučkih podataka', 52000.00, 28400.00),
(11, 5, 2, 'Razvoj prediktivnog AI modela',              88000.00, 19500.00),
-- Projekt 6 (ivan)
(12, 6, 1, 'Izrada energetskog certifikata i dokumentacije', 24500.00, 6200.00),
-- Projekt 7 (ana)
(13, 7, 1, 'Natječaj i selekcija sudionika mobilnosti',  14000.00, 11800.00),
(14, 7, 2, 'Isplata potpora i praćenje boravka u EU',    64000.00, 29000.00),
-- Projekt 8 (ana - završen)
(15, 8, 1, 'Nabava asistivne tehnologije za učionice',   38000.00, 37900.00),
(16, 8, 2, 'Edukacija nastavnika za inkluzivnu nastavu', 16500.00, 16500.00);

INSERT INTO zadatak (id, idAktivnosti, naziv, opisZadatka, rokIzvrsenja, prioritet, dovrsen) VALUES
-- Aktivnost 1
(1,  1, 'Predaja kvartalnog financijskog izvješća (ZNS)', 'Pripremiti tablice troškova, račune i izvode te učitati u sustav eFondovi.', '2026-12-20', 'visok',   0),
(2,  1, 'Objava priopćenja na web stranici projekta',     'Sastaviti kratki osvrt na nabavu opreme uz obavezne EU logotipe vidljivosti.', '2026-11-30', 'srednji', 1),
-- Aktivnost 2
(3,  2, 'Tehnička specifikacija za javnu nabavu',         'Definirati minimalne zahtjeve za poslužitelje, mrežne preklopnike i senzore.', '2026-06-15', 'visok',   1),
(4,  2, 'Zaprimanje i popisivanje isporučene opreme',     'Provjeriti serijske brojeve, potpisati zapisnik o primopredaji i označiti naljepnicama.', '2026-12-10', 'visok',   0),
(5,  2, 'Konfiguracija razvojnog laboratorija',           'Instalirati operacijske sustave i razvojne alate na 24 radne stanice.', '2027-01-25', 'srednji', 0),
-- Aktivnost 3
(6,  3, 'Organizacija radionice za nastavnike',           'Rezervirati dvoranu, poslati pozive i pripremiti potpisnu listu sudionika.', '2026-12-18', 'srednji', 0),
(7,  3, 'Lektura i prijelom priručnika',                  'Poslati završnu verziju digitalnog priručnika na grafičku pripremu.', '2027-03-15', 'nizak',   0),
-- Aktivnost 4
(8,  4, 'Prikupljanje potpisanih pisama namjere partnera','Kontaktirati partnere iz Ljubljane i Milana radi ovjere mandata.', '2026-12-22', 'visok',   0),
(9,  4, 'Usklađivanje proračunske tablice',               'Provjeriti jedinične troškove putovanja i radnih dana po partnerima.', '2026-12-28', 'srednji', 1),
-- Aktivnost 5
(10, 5, 'Nacrt silabusa za modul Održiva energija',       'Definirati ishode učenja i opterećenje u ECTS bodovima.', '2027-02-10', 'srednji', 0),
-- Aktivnost 6 (admin)
(11, 6, 'Predaja završne studije prometnih tokova',       'Objediniti podatke iz Rijeke i Ljubljane i predati koordinacijskom odboru.', '2026-10-01', 'visok',   1),
-- Aktivnost 7 (admin)
(12, 7, 'Odabir mikrolokacija za punionice',             'Usuglasiti suglasnosti s Gradom Rijekom za 5 pilot lokacija.', '2026-12-19', 'visok',   0),
-- Aktivnost 8 & 9 (martina - završen projekt)
(13, 8, 'Objava otvorenih priručnika na repozitoriju',    'Postaviti PDF priručnike u digitalni repozitorij ustanove.', '2025-09-15', 'srednji', 1),
(14, 9, 'Završna revizija i zatvaranje projekta',         'Odobren završni zahtjev za nadoknadu sredstava bez korekcija.', '2025-11-25', 'visok',   1),
-- Aktivnosti 10 & 11 (ivan - Projekt 5)
(15, 10, 'Ugovor o razmjeni podataka s lučkom upravom',   'Potpisati sporazum o anonimiziranim podacima dolazaka i pretovara.', '2026-08-15', 'visok',   1),
(16, 10, 'Čišćenje i validacija skupa podataka',          'Provjeriti nedostajuće zapise za razdoblje 2023.–2026. i pripremiti CSV izvoz.', '2026-12-23', 'srednji', 0),
(17, 11, 'Treniranje početne verzije modela',             'Evaluirati točnost predikcije gužvi na terminalu na testnom skupu.', '2027-03-10', 'visok',   0),
(18, 11, 'Izrada API sučelja za pilot testiranje',        'Pripremiti REST endpoint za partnere iz Milana.', '2027-05-01', 'srednji', 0),
-- Aktivnost 12 (ivan - Projekt 6)
(19, 12, 'Snimanje stanja krovišta i potrošnje energije', 'Prikupljanje računa za električnu energiju zadnjih 24 mjeseca.', '2026-11-20', 'srednji', 1),
(20, 12, 'Predaja projektnog prijedloga na poziv EFRR',   'Učitati finalni troškovnik i glavni projekt u sustav.', '2026-12-24', 'visok',   0),
-- Aktivnosti 13 & 14 (ana - Projekt 7)
(21, 13, 'Objava Erasmus+ natječaja za ljetni semestar',  'Objaviti poziv studentima na webu i održati info dan.', '2026-09-30', 'visok',   1),
(22, 13, 'Rang lista odabranih studenata i nastavnika',   'Povjerenstvo potvrdilo konačnu listu 18 sudionika mobilnosti.', '2026-11-10', 'srednji', 1),
(23, 14, 'Priprema ugovora o financijskoj potpori',       'Poslati ugovore i Learning Agreement dokumente na potpis.', '2026-12-14', 'visok',   0),
(24, 14, 'Provjera polica zdravstvenog osiguranja',       'Prikupiti potvrde svih odlaznih studenata prije putovanja.', '2027-01-20', 'nizak',   0),
-- Aktivnosti 15 & 16 (ana - Projekt 8, završen)
(25, 15, 'Instalacija čitača ekrana i induktivnih petlji','Opremljene 3 predavaonice i testirana oprema sa studentima.', '2025-10-15', 'visok',   1),
(26, 16, 'Provedba 4 radionice i završno izvješće',       'Izrađen sažetak evaluacije i predan završni izvještaj agenciji.', '2026-08-20', 'srednji', 1);
