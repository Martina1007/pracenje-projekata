-- Nadogradnja baze podataka: logotip projekta kao MEDIUMBLOB (projekt.logo + logoTip)
-- i istaknuti projekti (zvjezdica)
-- Sigurno za pokretanje na postojećoj bazi (ne briše postojeće projekte)

SET NAMES utf8mb4;

-- 1. Dodavanje / izmjena stupaca logo (MEDIUMBLOB) i logoTip u tablici projekt
ALTER TABLE projekt
  ADD COLUMN logo MEDIUMBLOB NULL COMMENT 'Binarni sadržaj logotipa projekta (BLOB)' AFTER status,
  ADD COLUMN logoTip VARCHAR(50) NULL COMMENT 'MIME tip logotipa (npr. image/png, image/jpeg)' AFTER logo;

-- 2. Nova M:N tablica istaknuti_projekt (korisnik označava bitne projekte zvjezdicom)
CREATE TABLE IF NOT EXISTS istaknuti_projekt (
    idUser      INT NOT NULL COMMENT 'Vanjski ključ - korisnik (user.id)',
    idProjekta  INT NOT NULL COMMENT 'Vanjski ključ - projekt (projekt.id)',
    PRIMARY KEY (idUser, idProjekta),
    CONSTRAINT fk_ip_user FOREIGN KEY (idUser) REFERENCES user (id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_ip_projekt FOREIGN KEY (idProjekta) REFERENCES projekt (id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_croatian_ci
COMMENT='Istaknuti (prioritetni) projekti koje pojedini korisnik označava zvjezdicom';
