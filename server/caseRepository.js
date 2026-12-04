// Importerer den åpne SQLite-forbindelsen som alle repositoryfunksjonene bruker.
// Klammeparentesene ber om navngitte eksporter fra ./database.js. Navnene i klammeparentesene bindes
// lokalt, og modulen kan gjenbruke dem direkte uten å skrive sin egen implementasjon.
import { db } from './database.js'

// Eksporterer den faste støtteidentiteten slik at API-et og SQL-visningen bruker samme verdi.
// export gjør verdien tilgjengelig for andre moduler gjennom ES-modulsystemet. Importøren får den samme
// deklarerte verdien ved å bruke standardimport eller samsvarende navngitt import.
export const supportAuthor = 'support@network'

// Lister feltene som sendes til klienten. AS oversetter requester_name til requesterName.
// JavaScript evaluerer høyresiden før den binder resultatet til caseFields. const sikrer at dette lokale
// navnet peker på samme resultat resten av omfanget.
const caseFields = 'id, requester_name AS requesterName, title, description, status, priority'

// Tar imot saks-ID-en som API-et vil slå opp.
// id er nøkkelen cases har som primærnøkkel. Repositoryet binder verdien til SQL og returnerer én rad med
// de valgte kolonnene eller undefined hvis den ikke finnes. API-et bruker resultatet videre ved
// oppdatering, sletting og meldinger.
function getCase(id) {
    // Setter inn feltlisten i SQL, binder id til WHERE-plassholderen og returnerer én rad eller undefined.
    // prepare kompilerer SQL til en setning som kan kjøres med separate parameterverdier. Når SQL har
    // spørsmålstegn, bindes argumentene ved kjøring, slik at tekstverdiene behandles som data i spørringen.
    return db.prepare(`SELECT ${caseFields} FROM cases WHERE id = ?`).get(id)
// Avslutter funksjonen getCase.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Tar imot saks-ID og eiernøkkel for å sjekke om de hører til samme rad.
// id og owner må matche samme saksrad. Spørringen trenger bare å påvise at raden finnes, så den velger
// konstanten 1 og mapper treffet til true. API-et bruker boolsk resultat før en sakseier kan lagre en
// melding.
function belongsToOwner(id, owner) {
    // SELECT 1 henter en konstant når begge vilkårene er sanne. get binder argumentene i rekkefølgen til spørsmålstegnene.
    // prepare kompilerer SQL til en setning som kan kjøres med separate parameterverdier. Når SQL har
    // spørsmålstegn, bindes argumentene ved kjøring, slik at tekstverdiene behandles som data i spørringen.
    const ownedCase = db.prepare('SELECT 1 FROM cases WHERE id = ? AND owner = ?').get(id, owner)
    // Gjør en funnet rad til true og et manglende resultat til false for API-ets tilgangssjekk.
    // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
    // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback.
    return Boolean(ownedCase)
// Avslutter funksjonen belongsToOwner.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Tar imot ID-en til saken som API-et allerede har gitt klarsignal til å slette.
// id avgrenser DELETE til den aktuelle raden. Funksjonen returnerer ingen data. Databasens
// fremmednøkkelregel rydder opp meldingene mens API-et står for å sjekke tilgang og skrive svaret.
function removeCase(id) {
    // Forbereder slettingen, binder id til WHERE og kjører spørringen uten å hente rader.
    // prepare kompilerer SQL til en setning som kan kjøres med separate parameterverdier. Når SQL har
    // spørsmålstegn, bindes argumentene ved kjøring, slik at tekstverdiene behandles som data i spørringen.
    db.prepare('DELETE FROM cases WHERE id = ?').run(id)
// Avslutter funksjonen removeCase.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Starter SQL-feltlisten med meldings-ID og et CASE-uttrykk for visningsnavnet til avsenderen.
// JavaScript evaluerer høyresiden før den binder resultatet til messageFields. const sikrer at dette lokale
// navnet peker på samme resultat resten av omfanget.
const messageFields = `id, CASE
    -- LIKE med prosent matcher verdier som starter med browser- og viser dem som Sakseier.
    -- WHEN prøves fra toppen av CASE-uttrykket. THEN-verdien fra første treff blir kolonneverdien som SELECT
    -- sender tilbake.
    WHEN author LIKE 'browser-%' THEN 'Sakseier'
    -- Setter inn den faste støtteidentiteten i SQL-strengen og viser den som Brukerstøtte.
    -- WHEN prøves fra toppen av CASE-uttrykket. THEN-verdien fra første treff blir kolonneverdien som SELECT
    -- sender tilbake.
    WHEN author = '${supportAuthor}' THEN 'Brukerstøtte'
    -- Beholder den lagrede avsenderverdien for alle andre avsendere.
    -- ELSE gir CASE en reserveverdi for rader der ingen tidligere WHEN-gren traff.
    ELSE author
-- Avslutter CASE, gir resultatet navnet author og velger også meldingsteksten og tidspunktet.
-- END avslutter beregningen og AS gir den samme feltnøkkelen til alle resultatene. Kommaene etterpå velger
-- flere ordinære kolonner.
END AS author, body, created_at`

// Tar imot eiernøkkel og rolle for å avgjøre hvilke saker som skal hentes.
// owner er en eventuell nettlesernøkkel, og isAdmin velger om SQL skal kreve et eiertreff. Resultatet er en
// array med saksobjekter, der hvert objekt utvides med sin egen meldingsliste før det serialiseres i
// API-et.
function listCases(owner, isAdmin) {
    // Begge uttrykkene må stemme for tidlig retur. Kallet må gjelde en vanlig bruker som mangler eiernøkkel.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres. && evaluerer uttrykkene fra venstre. Høyresiden
    // evalueres først hvis uttrykket til venstre er sannhetsaktig.
    if (!isAdmin && !owner) {
        // Returnerer en tom array i samme format som et normalt listeoppslag.
        // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
        // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback.
        return []
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Lar det ternære uttrykket velge én av de to SQL-spørringene ut fra administratorrollen.
    // JavaScript evaluerer høyresiden før den binder resultatet til visibleCases. const sikrer at dette lokale
    // navnet peker på samme resultat resten av omfanget.
    const visibleCases = isAdmin
        // Henter alle saker for administrator. DESC gir høyeste ID først.
        // prepare kompilerer SQL til en setning som kan kjøres med separate parameterverdier. Når SQL har
        // spørsmålstegn, bindes argumentene ved kjøring, slik at tekstverdiene behandles som data i spørringen.
        ? db.prepare(`SELECT ${caseFields} FROM cases ORDER BY id DESC`).all()
        // Binder eieren i WHERE for vanlige brukere og bruker samme rekkefølge som administratorvisningen.
        // prepare kompilerer SQL til en setning som kan kjøres med separate parameterverdier. Når SQL har
        // spørsmålstegn, bindes argumentene ved kjøring, slik at tekstverdiene behandles som data i spørringen.
        : db.prepare(`SELECT ${caseFields} FROM cases WHERE owner = ? ORDER BY id DESC`).all(owner)
    // Forbereder én gjenbrukbar spørring som henter meldinger for en saks-ID i stigende meldingsrekkefølge.
    // prepare kompilerer SQL til en setning som kan kjøres med separate parameterverdier. Når SQL har
    // spørsmålstegn, bindes argumentene ved kjøring, slik at tekstverdiene behandles som data i spørringen.
    const selectMessages = db.prepare(`SELECT ${messageFields} FROM messages WHERE case_id = ? ORDER BY id`)
    // map bygger en ny liste med én utvidet verdi per synlige sak.
    // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
    // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback. Pilen skiller
    // parameterne fra funksjonskroppen. Funksjonen kan lese variablene i det omsluttende omfanget der den er
    // definert.
    return visibleCases.map(caseItem => {
        // Binder sakens ID til meldingsspørringen. all gir en liste, også når ingen meldinger finnes.
        // Parentesene i selectMessages.all avgrenser argumentene. Resultatet lagres som messages med const, slik at
        // de neste stegene kan bruke samme verdi uten å tildele bindingen på nytt. all lager en array av radene.
        // Argumentene i parentes bindes i den rekkefølgen SQL-plassholderne står.
        const messages = selectMessages.all(caseItem.id)
        // Sprer saksfeltene inn i et nytt objekt og legger til listen med tilhørende meldinger.
        // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
        // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback. Tre prikker sprer
        // eksisterende data inn i en ny liste eller et nytt objekt. Kopien er grunn, så underliggende objekter
        // beholdes som referanser.
        return { ...caseItem, messages }
    // Lukker funksjonsblokken eller objektet og fullfører kallet.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    })
// Avslutter funksjonen listCases.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Tar inn eiernøkkel og saksfeltene API-et har kontrollert.
// owner knytter saken til accounts, mens de tre øvrige parameterne er felter fra skjemaet. Funksjonen
// sikrer at eierreferansen finnes, skriver saken og slår den opp med SQLite-ID-en. Returnert objekt får en
// tom meldingsliste slik at det har samme form som saker fra listCases.
function createCase(owner, requesterName, title, description) {
    // Forbereder en innsetting med eier som plassholder, tomt passordfelt og brukerrolle. OR IGNORE lar en eksisterende konto gjenbrukes.
    // prepare kompilerer SQL til en setning som kan kjøres med separate parameterverdier. Når SQL har
    // spørsmålstegn, bindes argumentene ved kjøring, slik at tekstverdiene behandles som data i spørringen.
    db.prepare("INSERT OR IGNORE INTO accounts (username, password, role) VALUES (?, '', 'user')")
        // Binder eiernøkkelen og kjører innsettingen før saken trenger kontoreferansen.
        // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
        // at virkningen skjer på riktig sted i den omkringliggende blokken. run utfører SQL-setningen med de
        // oppgitte verdiene og gir metadata om skrivingen, som kan inneholde ID-en til den nye raden.
        .run(owner)
    // Forbereder INSERT med én parameter per felt og henter lastInsertRowid fra resultatet av run nedenfor.
    // prepare kompilerer SQL til en setning som kan kjøres med separate parameterverdier. Når SQL har
    // spørsmålstegn, bindes argumentene ved kjøring, slik at tekstverdiene behandles som data i spørringen.
    const { lastInsertRowid } = db.prepare('INSERT INTO cases (owner, requester_name, title, description) VALUES (?, ?, ?, ?)')
        // Setter eier, innsendernavn, tittel og beskrivelse inn i samme rekkefølge som SQL-kolonnene.
        // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
        // at virkningen skjer på riktig sted i den omkringliggende blokken. run utfører SQL-setningen med de
        // oppgitte verdiene og gir metadata om skrivingen, som kan inneholde ID-en til den nye raden.
        .run(owner, requesterName, title, description)
    // Leser den nye raden med databasens standardverdier, kopierer saksfeltene og legger til en tom meldingsliste.
    // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
    // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback. Tre prikker sprer
    // eksisterende data inn i en ny liste eller et nytt objekt. Kopien er grunn, så underliggende objekter
    // beholdes som referanser.
    return { ...getCase(lastInsertRowid), messages: [] }
// Avslutter funksjonen createCase.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Tar saks-ID, avsenderidentitet og ferdig validert meldingstekst.
// id peker til saken, author identifiserer avsenderen og message er teksten som skal inn i body. Etter
// innsetting bruker funksjonen ny rad-ID til å lese tidspunkt og visningsnavn, slik at meldingen kan vises
// direkte i React.
function addMessage(id, author, message) {
    // Oppretter en avsenderkonto ved behov når avsenderen er den faste brukerstøtteidentiteten.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres. === krever samme verdi og type, så motoren
    // konverterer ingen av sidene før sammenligningen.
    if (author === supportAuthor) {
        // Forbereder en konto med administratorrolle og tomt passordfelt. En eksisterende rad kan beholdes.
        // prepare kompilerer SQL til en setning som kan kjøres med separate parameterverdier. Når SQL har
        // spørsmålstegn, bindes argumentene ved kjøring, slik at tekstverdiene behandles som data i spørringen.
        db.prepare("INSERT OR IGNORE INTO accounts (username, password, role) VALUES (?, '', 'admin')")
            // Binder støtteidentiteten som kontonavn og kjører spørringen.
            // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
            // at virkningen skjer på riktig sted i den omkringliggende blokken. run utfører SQL-setningen med de
            // oppgitte verdiene og gir metadata om skrivingen, som kan inneholde ID-en til den nye raden.
            .run(author)
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }
    // Forbereder innsetting i messages og leser ID-en ut av resultatobjektet fra run.
    // prepare kompilerer SQL til en setning som kan kjøres med separate parameterverdier. Når SQL har
    // spørsmålstegn, bindes argumentene ved kjøring, slik at tekstverdiene behandles som data i spørringen.
    const { lastInsertRowid } = db.prepare('INSERT INTO messages (case_id, author, body) VALUES (?, ?, ?)')
        // Binder saks-ID, avsender og tekst i rekkefølgen som kolonnene står i INSERT.
        // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
        // at virkningen skjer på riktig sted i den omkringliggende blokken. run utfører SQL-setningen med de
        // oppgitte verdiene og gir metadata om skrivingen, som kan inneholde ID-en til den nye raden.
        .run(id, author, message)
    // Leser den nye meldingen med SQLite-tidspunktet og CASE-uttrykkets visningsnavn.
    // prepare kompilerer SQL til en setning som kan kjøres med separate parameterverdier. Når SQL har
    // spørsmålstegn, bindes argumentene ved kjøring, slik at tekstverdiene behandles som data i spørringen.
    return db.prepare(`SELECT ${messageFields} FROM messages WHERE id = ?`).get(lastInsertRowid)
// Avslutter funksjonen addMessage.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Mottar ID og alle feltene etter at API-et har slått sammen gamle og nye verdier.
// Mottar en kjent saks-ID og fem feltverdier i samme rekkefølge som SQL-setningen. Den synkrone
// oppdateringen binder hver verdi separat og bruker ID som siste parameter for WHERE. getCase leser raden
// tilbake i formen klienten kjenner.
function updateCase(id, requesterName, title, description, status, priority) {
    // Forbereder SET for de fem redigerbare feltene og bruker WHERE til å avgrense oppdateringen til én sak.
    // prepare kompilerer SQL til en setning som kan kjøres med separate parameterverdier. Når SQL har
    // spørsmålstegn, bindes argumentene ved kjøring, slik at tekstverdiene behandles som data i spørringen.
    db.prepare('UPDATE cases SET requester_name = ?, title = ?, description = ?, status = ?, priority = ? WHERE id = ?')
        // Binder verdier i samme rekkefølge som SQL-plassholderne, med saks-ID sist for WHERE.
        // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
        // at virkningen skjer på riktig sted i den omkringliggende blokken. run utfører SQL-setningen med de
        // oppgitte verdiene og gir metadata om skrivingen, som kan inneholde ID-en til den nye raden.
        .run(requesterName, title, description, status, priority, id)
    // Leser saken på nytt slik at API-et får feltene slik de ble lagret.
    // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
    // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback.
    return getCase(id)
// Avslutter funksjonen updateCase.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Lager et standardeksportert objekt der API-et kan slå opp hver funksjon med sitt navn.
// export gjør verdien tilgjengelig for andre moduler gjennom ES-modulsystemet. Importøren får den samme
// deklarerte verdien ved å bruke standardimport eller samsvarende navngitt import.
export default { getCase, belongsToOwner, removeCase, listCases, createCase, addMessage, updateCase }
