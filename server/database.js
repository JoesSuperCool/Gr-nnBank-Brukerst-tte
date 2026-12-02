// Node sin SQLite-modul åpner databasen. Filmodulene finner og oppretter mappen der den skal lagres.
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

// Oppretter datamappen og åpner SQLite-filen.
const directory = resolve(process.env.GRONNBANK_DATA_DIR || 'data')
mkdirSync(directory, { recursive: true })
export const db = new DatabaseSync(resolve(directory, 'helpdesk.sqlite'))

// Oppretter tabellene første gang. Sletting av en sak fjerner også meldingene.
// Ved kortvarig låsing kan SQLite vente i opptil fem sekunder.
db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    -- Kontoene gir saker og meldinger en stabil referanse til eier og avsender.
    CREATE TABLE IF NOT EXISTS accounts (
        username TEXT PRIMARY KEY,
        password TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('user', 'admin'))
    );
    -- Hver sak får en egen ID og starter med standardstatus Åpen.
    CREATE TABLE IF NOT EXISTS cases (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        owner TEXT NOT NULL REFERENCES accounts(username),
        requester_name TEXT,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'Åpen'
    );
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
try {
    const columns = db.prepare('PRAGMA table_info(cases)').all()
    if (!columns.some(column => column.name === 'requester_name')) {
        // Eksisterende saker får NULL fordi det opprinnelige innsendernavnet er ukjent.
        db.exec('ALTER TABLE cases ADD COLUMN requester_name TEXT')
    }
    db.exec('COMMIT')
} catch (error) {
    // Rull tilbake skjemaendringen hvis oppgraderingen mislykkes.
    db.exec('ROLLBACK')
    throw error
}
