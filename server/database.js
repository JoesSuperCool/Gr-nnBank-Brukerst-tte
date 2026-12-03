// Node sin SQLite-modul åpner databasen. Filmodulene finner og oppretter mappen der den skal lagres.
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

// Oppretter datamappen og åpner SQLite-filen.
// GRONNBANK_DATA_DIR kan peke på en annen datamappe. Ellers opprettes data under arbeidsmappen.
const directory = resolve(process.env.GRONNBANK_DATA_DIR || 'data')
mkdirSync(directory, { recursive: true })
export const db = new DatabaseSync(resolve(directory, 'helpdesk.sqlite'))

// Oppstarten kjører innstillingene og oppretter tabellene i samme oppsett. Eksisterende tabeller
// beholdes slik at tidligere saker og meldinger fortsatt kan leses.
db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    -- Kontoene gir saker og meldinger en stabil referanse til eier og avsender.
    CREATE TABLE IF NOT EXISTS accounts (
        username TEXT PRIMARY KEY,
        password TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('user', 'admin'))
    );
    -- owner knytter saken til en konto. requester_name er navnet som vises i saksoversikten.
    -- Hver sak får en egen ID og starter med standardstatus Åpen.
    CREATE TABLE IF NOT EXISTS cases (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        owner TEXT NOT NULL REFERENCES accounts(username),
        requester_name TEXT,
        priority TEXT NOT NULL DEFAULT 'Middels',
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'Åpen'
    );
    -- ON DELETE CASCADE fjerner rader i messages når den tilhørende saken slettes.
    -- Meldinger tilhører en sak og en avsender. SQLite setter opprettelsestidspunktet ved innsetting.
    CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
        author TEXT NOT NULL REFERENCES accounts(username),
        body TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
`)

// Eldre databaser mangler navnekolonnen. En skrivelås gjør at samtidige oppstarter sjekker og oppgraderer skjemaet én om gangen.
db.exec('BEGIN IMMEDIATE')
// BEGIN IMMEDIATE har allerede tatt en skrivelås når denne blokken starter. Skjemasjekken og den
// eventuelle endringen kjøres som én transaksjon.
try {
    // PRAGMA table_info viser de faktiske kolonnene i filen som ble åpnet.
    // En eksisterende tabell endres ikke av CREATE TABLE IF NOT EXISTS.
    const columns = db.prepare('PRAGMA table_info(cases)').all()
    // some returnerer true så snart den finner kolonnen requester_name. ALTER TABLE kjøres bare
    // ved manglende kolonne, slik at oppstart fungerer også etter at databasen er oppgradert.
    if (!columns.some(column => column.name === 'requester_name')) {
        // Eksisterende saker får NULL fordi det opprinnelige innsendernavnet er ukjent.
        db.exec('ALTER TABLE cases ADD COLUMN requester_name TEXT')
    }
    // Eldre saker får Middels når kolonnen legges til. Nye saker får samme
    // standardverdi ved innsetting, også når en vanlig bruker oppretter saken.
    if (!columns.some(column => column.name === 'priority')) {
        db.exec("ALTER TABLE cases ADD COLUMN priority TEXT NOT NULL DEFAULT 'Middels'")
    }

    // Når sjekkene og eventuelle endringer er ferdige, frigir COMMIT skrivelåsen.
    db.exec('COMMIT')
// En feil i skjemasjekken eller endringen fører til rollback. Feilen kastes videre, slik at
// serveren ikke fortsetter med et uavklart databaseskjema.
} catch (error) {
    // Rull tilbake skjemaendringen hvis oppgraderingen mislykkes.
    db.exec('ROLLBACK')
    throw error
}
