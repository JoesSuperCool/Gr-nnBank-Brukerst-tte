// Dette repositoryet bruker SQLite direkte. API-et kaller funksjonene etter å ha kontrollert input og tilgang.
import { db } from './database.js'

// Denne faste identiteten brukes for saker og meldinger som brukerstøtte oppretter.
export const supportAuthor = 'support@network'

// Bruk samme felter i oppslag og lister. Navnet lagres separat fra eiernøkkelen som styrer tilgang.
const caseFields = 'id, requester_name AS requesterName, title, description, status'

// Henter saksfeltene etter ID. Spørringen gir undefined hvis saken mangler.
function getCase(id) {
    return db.prepare(`SELECT ${caseFields} FROM cases WHERE id = ?`).get(id)
}

// Returnerer true når saks-ID og eiernøkkel matcher samme rad. API-et bruker svaret ved innsending av meldinger.
function belongsToOwner(id, owner) {
    return Boolean(db.prepare('SELECT 1 FROM cases WHERE id = ? AND owner = ?').get(id, owner))
}

// Sletter saken etter ID. Databasens fremmednøkkel sletter meldingene automatisk.
function removeCase(id) {
    db.prepare('DELETE FROM cases WHERE id = ?').run(id)
}

// Bruk visningsnavn for nettlesereiere slik at eiernøkkelen blir på serveren.
const messageFields = `id, CASE
    WHEN author LIKE 'browser-%' THEN 'Sakseier'
    WHEN author = '${supportAuthor}' THEN 'Brukerstøtte'
    ELSE author
END AS author, body, created_at`

function listCases(owner, isAdmin) {
    // Uten eiernøkkel har vanlige brukere ingen saker å vise.
    if (!isAdmin && !owner) return []

    const items = isAdmin
        ? db.prepare(`SELECT ${caseFields} FROM cases ORDER BY id DESC`).all()
        : db.prepare(`SELECT ${caseFields} FROM cases WHERE owner = ? ORDER BY id DESC`).all(owner)
    // Meldinger legges på hver synlig sak i innsettingsrekkefølge.
    const messages = db.prepare(`SELECT ${messageFields} FROM messages WHERE case_id = ? ORDER BY id`)
    return items.map(item => ({ ...item, messages: messages.all(item.id) }))
}

function createCase(owner, requesterName, title, description) {
    // Oppretter eierkontoen ved behov for å oppfylle fremmednøkkelen.
    db.prepare("INSERT OR IGNORE INTO accounts (username, password, role) VALUES (?, '', 'user')")
        .run(owner)
    // Lagre navnet sammen med de øvrige saksfeltene.
    const { lastInsertRowid } = db.prepare('INSERT INTO cases (owner, requester_name, title, description) VALUES (?, ?, ?, ?)')
        .run(owner, requesterName, title, description)
    // Leser tilbake saks-ID og standardstatus fra databasen.
    return { ...getCase(lastInsertRowid), messages: [] }
}

// Sakseierens konto finnes allerede. Oppretter brukerstøttens avsenderkonto ved behov.
function addMessage(id, author, message) {
    if (author === supportAuthor) {
        db.prepare("INSERT OR IGNORE INTO accounts (username, password, role) VALUES (?, '', 'admin')")
            .run(author)
    }
    const { lastInsertRowid } = db.prepare('INSERT INTO messages (case_id, author, body) VALUES (?, ?, ?)')
        .run(id, author, message)
    return db.prepare(`SELECT ${messageFields} FROM messages WHERE id = ?`).get(lastInsertRowid)
}

// Skriver ferdig validerte verdier og leser saken tilbake for å returnere det som står i databasen.
function updateCase(id, requesterName, title, description, status) {
    db.prepare('UPDATE cases SET requester_name = ?, title = ?, description = ?, status = ? WHERE id = ?')
        .run(requesterName, title, description, status, id)
    return getCase(id)
}

// Samler databaseoperasjonene i et objekt som API-et kan importere.
export default { getCase, belongsToOwner, removeCase, listCases, createCase, addMessage, updateCase }
