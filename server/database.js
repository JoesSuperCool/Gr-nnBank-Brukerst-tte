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
    CREATE TABLE IF NOT EXISTS accounts (
        username TEXT PRIMARY KEY,
        password TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('user', 'admin'))
    );
    CREATE TABLE IF NOT EXISTS cases (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        owner TEXT NOT NULL REFERENCES accounts(username),
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'Åpen'
    );
    CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
        author TEXT NOT NULL REFERENCES accounts(username),
        body TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
`)
