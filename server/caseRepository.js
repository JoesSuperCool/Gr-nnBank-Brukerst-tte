// Dette repositoryet bruker SQLite direkte. API-et kaller funksjonene etter å ha kontrollert input og tilgang.
import { db } from './database.js'

// Denne faste identiteten brukes for saker og meldinger som brukerstøtte oppretter.
export const supportAuthor = 'support@network'

// Bruk samme felter i oppslag og lister. Navnet lagres separat fra eiernøkkelen som styrer tilgang.
// SQL-aliaset gjør requester_name tilgjengelig som requesterName i JavaScript og API-svar.
const caseFields = 'id, requester_name AS requesterName, title, description, status, priority'

// Oppslaget henter kolonnene som API-et trenger for én bestemt ID. SQLite returnerer undefined når
// det ikke finnes en rad, og ruten kan bruke det til å velge 404.
function getCase(id) {
    // Spørsmålstegnet bindes til id når get kjøres. Verdien settes inn som data i spørringen.
    return db.prepare(`SELECT ${caseFields} FROM cases WHERE id = ?`).get(id)
}

// Spørringen søker etter en rad der både saks-ID og eier stemmer. SELECT 1 er nok fordi funksjonen
// bare trenger å vite om raden finnes.
function belongsToOwner(id, owner) {
    const ownedCase = db.prepare('SELECT 1 FROM cases WHERE id = ? AND owner = ?').get(id, owner)
    return Boolean(ownedCase)
}

// DELETE bruker den bundne ID-en til å velge raden som skal slettes. SQLite fjerner også
// tilhørende meldinger gjennom fremmednøkkelregelen.
function removeCase(id) {
    db.prepare('DELETE FROM cases WHERE id = ?').run(id)
}

// Bruk visningsnavn for nettlesereiere slik at eiernøkkelen blir på serveren.
const messageFields = `id, CASE
    WHEN author LIKE 'browser-%' THEN 'Sakseier'
    WHEN author = '${supportAuthor}' THEN 'Brukerstøtte'
    ELSE author
END AS author, body, created_at`

// Funksjonen velger mellom alle saker og en liste avgrenset til eieren. Deretter utvides hvert
// resultat med en meldingsliste som API-et kan sende direkte.
function listCases(owner, isAdmin) {
    // En vanlig bruker uten nettlesernøkkel har ingen saker å slå opp. Den tomme listen har samme
    // form som et vanlig søkeresultat uten treff.
    if (!isAdmin && !owner) {
        return []
    }

    // Brukerstøtte får alle saker. For vanlige brukere avgrenser WHERE resultatet til eiernøkkelen.
    // Begge spørringene sorterer på synkende ID slik at nye saker kommer først.
    const visibleCases = isAdmin
        ? db.prepare(`SELECT ${caseFields} FROM cases ORDER BY id DESC`).all()
        : db.prepare(`SELECT ${caseFields} FROM cases WHERE owner = ? ORDER BY id DESC`).all(owner)
    // Meldinger legges på hver synlig sak i innsettingsrekkefølge.
    const selectMessages = db.prepare(`SELECT ${messageFields} FROM messages WHERE case_id = ? ORDER BY id`)
    // Samme forberedte spørring brukes for hvert saksnummer. all gir en tom liste når saken mangler meldinger.
    return visibleCases.map(caseItem => {
        const messages = selectMessages.all(caseItem.id)
        return { ...caseItem, messages }
    })
}

// Kontoen opprettes ved behov før saken settes inn, slik at eierens referanse finnes. ID-en SQLite
// returnerer brukes til å lese tilbake den lagrede saken med standardstatus.
function createCase(owner, requesterName, title, description) {
    // Oppretter eierkontoen ved behov for å oppfylle fremmednøkkelen.
    // INSERT OR IGNORE gjør at en konto med samme brukernavn kan gjenbrukes.
    db.prepare("INSERT OR IGNORE INTO accounts (username, password, role) VALUES (?, '', 'user')")
        .run(owner)
    // Lagre navnet sammen med de øvrige saksfeltene.
    const { lastInsertRowid } = db.prepare('INSERT INTO cases (owner, requester_name, title, description) VALUES (?, ?, ?, ?)')
        .run(owner, requesterName, title, description)
    // Leser tilbake saks-ID og standardstatus fra databasen.
    return { ...getCase(lastInsertRowid), messages: [] }
}

// Funksjonen knytter teksten til en saks-ID og avsender i messages. Etter innsetting leses raden
// tilbake med tidspunktet og visningsnavnet klienten trenger.
function addMessage(id, author, message) {
    // Den faste brukerstøtteidentiteten kan trenge en konto før første melding. En vanlig sakseier
    // har allerede en kontoreferanse fra registreringen av saken.
    if (author === supportAuthor) {
        db.prepare("INSERT OR IGNORE INTO accounts (username, password, role) VALUES (?, '', 'admin')")
            .run(author)
    }
    const { lastInsertRowid } = db.prepare('INSERT INTO messages (case_id, author, body) VALUES (?, ?, ?)')
        .run(id, author, message)
    // Les meldingen tilbake for å få tidspunktet fra SQLite og samme avsendernavn som i sakslisten.
    return db.prepare(`SELECT ${messageFields} FROM messages WHERE id = ?`).get(lastInsertRowid)
}

// Repositoryet får ferdig validerte felt fra API-et og skriver dem til raden som matcher ID-en.
// getCase leser resultatet slik det faktisk står i databasen.
function updateCase(id, requesterName, title, description, status, priority) {
    db.prepare('UPDATE cases SET requester_name = ?, title = ?, description = ?, status = ?, priority = ? WHERE id = ?')
        .run(requesterName, title, description, status, priority, id)
    return getCase(id)
}

// Samler databaseoperasjonene i et objekt som API-et kan importere.
export default { getCase, belongsToOwner, removeCase, listCases, createCase, addMessage, updateCase }
