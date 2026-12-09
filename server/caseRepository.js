// Importerer den åpne SQLite-forbindelsen som alle repositoryfunksjonene bruker.
import { db } from './database.js'

// Eksporterer den faste støtteidentiteten slik at API-et og SQL-visningen bruker samme verdi.
export const supportAuthor = 'support@network'

// Lister feltene som sendes til klienten.
const caseFields = 'id, requester_name AS requesterName, title, description, status, priority'

// Tar imot saks-ID-en som API-et vil slå opp.
function getCase(id) {
    // Setter inn feltlisten i SQL, binder id til WHERE-plassholderen og returnerer én rad eller undefined.
    return db.prepare(`SELECT ${caseFields} FROM cases WHERE id = ?`).get(id)
}

// Tar imot saks-ID og eiernøkkel for å sjekke om de hører til samme rad.
function belongsToOwner(id, owner) {
    // SELECT 1 henter en konstant når begge vilkårene er sanne.
    const ownedCase = db.prepare('SELECT 1 FROM cases WHERE id = ? AND owner = ?').get(id, owner)
    // Gjør en funnet rad til true og et manglende resultat til false for API-ets tilgangssjekk.
    return Boolean(ownedCase)
}

// Tar imot ID-en til saken som API-et allerede har gitt klarsignal til å slette.
function removeCase(id) {
    // Forbereder slettingen, binder id til WHERE og kjører spørringen uten å hente rader.
    db.prepare('DELETE FROM cases WHERE id = ?').run(id)
}

// Starter SQL-feltlisten med meldings-ID og et CASE-uttrykk for visningsnavnet til avsenderen.
const messageFields = `id, CASE
    -- LIKE med prosent matcher verdier som starter med browser- og viser dem som Sakseier.
    WHEN author LIKE 'browser-%' THEN 'Sakseier'
    -- Setter inn den faste støtteidentiteten i SQL-strengen og viser den som Brukerstøtte.
    WHEN author = '${supportAuthor}' THEN 'Brukerstøtte'
    -- Beholder den lagrede avsenderverdien for alle andre avsendere.
    ELSE author
-- Avslutter CASE, gir resultatet navnet author og velger også meldingsteksten og tidspunktet.
END AS author, body, created_at`

// Tar imot eiernøkkel og rolle for å avgjøre hvilke saker som skal hentes.
function listCases(owner, isAdmin) {
    // Begge uttrykkene må stemme for tidlig retur.
    if (!isAdmin && !owner) {
        // Returnerer en tom array i samme format som et normalt listeoppslag.
        return []
    }

    // Lar det ternære uttrykket velge én av de to SQL-spørringene ut fra administratorrollen.
    const visibleCases = isAdmin
        // Henter alle saker for administrator.
        ? db.prepare(`SELECT ${caseFields} FROM cases ORDER BY id DESC`).all()
        // Binder eieren i WHERE for vanlige brukere og bruker samme rekkefølge som administratorvisningen.
        : db.prepare(`SELECT ${caseFields} FROM cases WHERE owner = ? ORDER BY id DESC`).all(owner)
    // Forbereder én gjenbrukbar spørring som henter meldinger for en saks-ID i stigende meldingsrekkefølge.
    const selectMessages = db.prepare(`SELECT ${messageFields} FROM messages WHERE case_id = ? ORDER BY id`)
    // map bygger en ny liste med én utvidet verdi per synlige sak.
    return visibleCases.map(caseItem => {
        // Binder sakens ID til meldingsspørringen.
        const messages = selectMessages.all(caseItem.id)
        // Sprer saksfeltene inn i et nytt objekt og legger til listen med tilhørende meldinger.
        return { ...caseItem, messages }
    })
}

// Tar inn eiernøkkel og saksfeltene API-et har kontrollert.
function createCase(owner, requesterName, title, description) {
    // Forbereder en innsetting med eier som plassholder, tomt passordfelt og brukerrolle.
    db.prepare("INSERT OR IGNORE INTO accounts (username, password, role) VALUES (?, '', 'user')")
        // Binder eiernøkkelen og kjører innsettingen før saken trenger kontoreferansen.
        .run(owner)
    // Forbereder INSERT med én parameter per felt og henter lastInsertRowid fra resultatet av run nedenfor.
    const { lastInsertRowid } = db.prepare('INSERT INTO cases (owner, requester_name, title, description) VALUES (?, ?, ?, ?)')
        // Setter eier, innsendernavn, tittel og beskrivelse inn i samme rekkefølge som SQL-kolonnene.
        .run(owner, requesterName, title, description)
    // Returnerer den lagrede saken med en tom meldingsliste.
    return { ...getCase(lastInsertRowid), messages: [] }
}

// Tar saks-ID, avsenderidentitet og ferdig validert meldingstekst.
function addMessage(id, author, message) {
    // Oppretter en avsenderkonto ved behov når avsenderen er den faste brukerstøtteidentiteten.
    if (author === supportAuthor) {
        // Forbereder en konto med administratorrolle og tomt passordfelt.
        db.prepare("INSERT OR IGNORE INTO accounts (username, password, role) VALUES (?, '', 'admin')")
            // Binder støtteidentiteten som kontonavn og kjører spørringen.
            .run(author)
    }
    // Forbereder innsetting i messages og leser ID-en ut av resultatobjektet fra run.
    const { lastInsertRowid } = db.prepare('INSERT INTO messages (case_id, author, body) VALUES (?, ?, ?)')
        // Binder saks-ID, avsender og tekst i rekkefølgen som kolonnene står i INSERT.
        .run(id, author, message)
    // Leser den nye meldingen med SQLite-tidspunktet og CASE-uttrykkets visningsnavn.
    return db.prepare(`SELECT ${messageFields} FROM messages WHERE id = ?`).get(lastInsertRowid)
}

// Mottar ID og alle feltene etter at API-et har slått sammen gamle og nye verdier.
function updateCase(id, requesterName, title, description, status, priority) {
    // Forbereder SET for de fem redigerbare feltene og bruker WHERE til å avgrense oppdateringen til én sak.
    db.prepare('UPDATE cases SET requester_name = ?, title = ?, description = ?, status = ?, priority = ? WHERE id = ?')
        // Binder verdier i samme rekkefølge som SQL-plassholderne, med saks-ID sist for WHERE.
        .run(requesterName, title, description, status, priority, id)
    // Leser saken på nytt slik at API-et får feltene slik de ble lagret.
    return getCase(id)
}

// Lager et standardeksportert objekt der API-et kan slå opp hver funksjon med sitt navn.
export default { getCase, belongsToOwner, removeCase, listCases, createCase, addMessage, updateCase }
