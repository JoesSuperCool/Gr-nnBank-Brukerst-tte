// Henter Nodes synkrone SQLite-klasse som repositoryet kjører spørringer gjennom.
import { DatabaseSync } from 'node:sqlite'
// Henter synkron mappeoppretting slik at datamappen finnes før databasen åpnes.
import { mkdirSync } from 'node:fs'
// Henter resolve, som setter sammen stisegmenter og returnerer en absolutt sti.
import { resolve } from 'node:path'

// Velger datamappen fra miljøet eller bruker data relativt til arbeidsmappen.
const directory = resolve(process.env.GRONNBANK_DATA_DIR || 'data')
// recursive oppretter eventuelle foreldremapper og tillater at målmappen allerede finnes.
mkdirSync(directory, { recursive: true })
// Åpner eller oppretter helpdesk.sqlite i datamappen og eksporterer forbindelsen til repositoryet.
export const db = new DatabaseSync(resolve(directory, 'helpdesk.sqlite'))

// Sender en flerlinjestreng til SQLite. exec kjører SQL-setningene etter hverandre.
db.exec(`
    -- Slår på fremmednøkkelsjekker for denne forbindelsen, blant annet regelen som sletter tilhørende meldinger.
    PRAGMA foreign_keys = ON;
    -- Lar SQLite vente opptil 5000 millisekunder når en databaseoperasjon møter en lås.
    PRAGMA busy_timeout = 5000;
    -- Oppretter kontotabellen bare hvis den ennå ikke finnes i SQLite-filen.
    CREATE TABLE IF NOT EXISTS accounts (
        -- Brukernavn er tekst og fungerer som unik nøkkel for oppslag fra saker og meldinger.
        username TEXT PRIMARY KEY,
        -- Passordkolonnen krever en verdi. Repositoryet oppretter disse kontoene med en tom streng.
        password TEXT NOT NULL,
        -- Rollen må ha en verdi, og CHECK begrenser den til user eller admin.
        role TEXT NOT NULL CHECK (role IN ('user', 'admin'))
    -- Avslutter listen over kolonner og hele CREATE-setningen for accounts.
    );
    -- Oppretter sakstabellen hvis den mangler. Eksisterende tabeller sjekkes for eldre kolonner etter dette.
    CREATE TABLE IF NOT EXISTS cases (
        -- Hver sak får en numerisk primærnøkkel. AUTOINCREMENT hindrer gjenbruk av tidligere tildelte rad-ID-er.
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        -- owner må vise til et eksisterende brukernavn i accounts.
        owner TEXT NOT NULL REFERENCES accounts(username),
        -- Innmelderens visningsnavn kan være NULL, blant annet for saker opprettet før feltet fantes.
        requester_name TEXT,
        -- Prioritet må ha en tekstverdi. Middels brukes når INSERT ikke oppgir feltet.
        priority TEXT NOT NULL DEFAULT 'Middels',
        -- Tittel er et obligatorisk tekstfelt som API-et validerer før innsetting.
        title TEXT NOT NULL,
        -- Beskrivelsen er en obligatorisk tekstkolonne som lagrer innholdet fra saksfeltet.
        description TEXT NOT NULL,
        -- Nye saker får Åpen når innsettingen overlater statusen til databasen.
        status TEXT NOT NULL DEFAULT 'Åpen'
    -- Avslutter kolonneskjemaet og SQL-setningen for cases.
    );
    -- Oppretter tabellen der hver rad representerer én melding til en sak.
    CREATE TABLE IF NOT EXISTS messages (
        -- Meldings-ID-en er en numerisk primærnøkkel som gir stabil identitet ved visning og sortering.
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        -- case_id peker til en sak. ON DELETE CASCADE fjerner meldingen automatisk når saken slettes.
        case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
        -- Avsenderen er obligatorisk og må ha en konto som finnes i accounts.
        author TEXT NOT NULL REFERENCES accounts(username),
        -- Selve meldingsteksten må være satt når repositoryet skriver raden.
        body TEXT NOT NULL,
        -- SQLite setter tidspunktet i UTC ved innsetting når INSERT utelater kolonnen.
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    -- Avslutter definisjonen av messages og den siste opprettingssetningen.
    );
    -- De neste tegnene avslutter SQL-strengen og exec-kallet før skjemamigreringen.
`)

// Åpner en transaksjon med skrivelås før de faktiske kolonnene leses.
db.exec('BEGIN IMMEDIATE')
// Legger skjemasjekkene og COMMIT i en try-blokk slik at en feil kan rulles tilbake.
try {
    // prepare kompilerer oppslaget av kolonneinformasjon. all henter én rad per eksisterende kolonne.
    const columns = db.prepare('PRAGMA table_info(cases)').all()
    // some søker etter kolonnen med riktig name. Utropstegnet gjør at blokken kjøres når søket ikke finner den.
    if (!columns.some(column => column.name === 'requester_name')) {
        // Legger til en valgfri tekstkolonne. Dermed kan eldre saker fortsatt ha manglende innsendernavn.
        db.exec('ALTER TABLE cases ADD COLUMN requester_name TEXT')
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    }
    // Søker etter priority i samme kolonneliste fra før migreringen.
    if (!columns.some(column => column.name === 'priority')) {
        // Legger til prioritetskolonnen og gir eksisterende og nye rader standardverdien Middels.
        db.exec("ALTER TABLE cases ADD COLUMN priority TEXT NOT NULL DEFAULT 'Middels'")
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    }

    // Lagrer eventuelle skjemaendringer og frigir transaksjonens lås.
    db.exec('COMMIT')
// Tar imot feilen som oppstod under sjekk, endring eller lagring av skjemaet.
} catch (error) {
    // Ruller tilbake skjemaendringer som er utført siden BEGIN.
    db.exec('ROLLBACK')
    // Kaster den opprinnelige feilen videre, slik at oppstarten stopper med den faktiske feilen.
    throw error
// Avslutter håndteringen av feilen.
}
