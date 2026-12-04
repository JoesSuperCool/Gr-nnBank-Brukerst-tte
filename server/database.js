// Henter Nodes synkrone SQLite-klasse som repositoryet kjører spørringer gjennom.
// Klammeparentesene ber om navngitte eksporter fra node:sqlite. Navnene i klammeparentesene bindes lokalt,
// og modulen kan gjenbruke dem direkte uten å skrive sin egen implementasjon.
import { DatabaseSync } from 'node:sqlite'
// Henter synkron mappeoppretting slik at datamappen finnes før databasen åpnes.
// Klammeparentesene ber om navngitte eksporter fra node:fs. Navnene i klammeparentesene bindes lokalt, og
// modulen kan gjenbruke dem direkte uten å skrive sin egen implementasjon.
import { mkdirSync } from 'node:fs'
// Henter resolve, som setter sammen stisegmenter og returnerer en absolutt sti.
// Klammeparentesene ber om navngitte eksporter fra node:path. Navnene i klammeparentesene bindes lokalt, og
// modulen kan gjenbruke dem direkte uten å skrive sin egen implementasjon.
import { resolve } from 'node:path'

// Velger datamappen fra miljøet eller bruker data relativt til arbeidsmappen.
// Parentesene i resolve avgrenser argumentene. Resultatet lagres som directory med const, slik at de neste
// stegene kan bruke samme verdi uten å tildele bindingen på nytt. || går videre til høyresiden hvis
// venstresiden er falskaktig. Dette gir enten et ekstra testvilkår eller en reserveverdi, avhengig av
// uttrykkene.
const directory = resolve(process.env.GRONNBANK_DATA_DIR || 'data')
// recursive oppretter eventuelle foreldremapper og tillater at målmappen allerede finnes.
// Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
// at virkningen skjer på riktig sted i den omkringliggende blokken.
mkdirSync(directory, { recursive: true })
// Åpner eller oppretter helpdesk.sqlite i datamappen og eksporterer forbindelsen til repositoryet.
// export gjør verdien tilgjengelig for andre moduler gjennom ES-modulsystemet. Importøren får den samme
// deklarerte verdien ved å bruke standardimport eller samsvarende navngitt import.
export const db = new DatabaseSync(resolve(directory, 'helpdesk.sqlite'))

// Sender en flerlinjestreng til SQLite. exec kjører SQL-setningene etter hverandre.
// db er den åpne forbindelsen. exec kjører SQL-teksten direkte, synkront, og en SQLite-feil kastes videre
// til JavaScript-koden.
db.exec(`
    -- Slår på fremmednøkkelsjekker for denne forbindelsen, blant annet regelen som sletter tilhørende meldinger.
    -- PRAGMA er en SQLite-instruksjon for å lese eller stille inn en egenskap. Tegnet = setter verdien, og
    -- semikolonet avslutter setningen.
    PRAGMA foreign_keys = ON;
    -- Lar SQLite vente opptil 5000 millisekunder når en databaseoperasjon møter en lås.
    -- PRAGMA er en SQLite-instruksjon for å lese eller stille inn en egenskap. Tegnet = setter verdien, og
    -- semikolonet avslutter setningen.
    PRAGMA busy_timeout = 5000;
    -- Oppretter kontotabellen bare hvis den ennå ikke finnes i SQLite-filen.
    -- IF NOT EXISTS gjør oppstarten repeterbar ved at en eksisterende tabell beholdes. Parentesen åpner listen
    -- over kolonner og begrensninger.
    CREATE TABLE IF NOT EXISTS accounts (
        -- Brukernavn er tekst og fungerer som unik nøkkel for oppslag fra saker og meldinger.
        -- PRIMARY KEY gir oppslag og referanser en stabil nøkkel. I en INTEGER PRIMARY KEY kan SQLite knytte
        -- verdien direkte til rad-ID-en.
        username TEXT PRIMARY KEY,
        -- Passordkolonnen krever en verdi. Repositoryet oppretter disse kontoene med en tom streng.
        -- NOT NULL hindrer SQL-verdien NULL i kolonnen. En eventuell DEFAULT brukes når INSERT utelater kolonnen,
        -- og beholdes som egen regel i skjemaet.
        password TEXT NOT NULL,
        -- Rollen må ha en verdi, og CHECK begrenser den til user eller admin.
        -- NOT NULL hindrer SQL-verdien NULL i kolonnen. En eventuell DEFAULT brukes når INSERT utelater kolonnen,
        -- og beholdes som egen regel i skjemaet.
        role TEXT NOT NULL CHECK (role IN ('user', 'admin'))
    -- Avslutter listen over kolonner og hele CREATE-setningen for accounts.
    -- Dette er del av SQL-strengen som SQLite leser ved kjøring. Komma og parenteser avgrenser kolonner eller
    -- uttrykk, og semikolonet avslutter en full SQL-setning.
    );
    -- Oppretter sakstabellen hvis den mangler. Eksisterende tabeller sjekkes for eldre kolonner etter dette.
    -- IF NOT EXISTS gjør oppstarten repeterbar ved at en eksisterende tabell beholdes. Parentesen åpner listen
    -- over kolonner og begrensninger.
    CREATE TABLE IF NOT EXISTS cases (
        -- Hver sak får en numerisk primærnøkkel. AUTOINCREMENT hindrer gjenbruk av tidligere tildelte rad-ID-er.
        -- PRIMARY KEY gir oppslag og referanser en stabil nøkkel. I en INTEGER PRIMARY KEY kan SQLite knytte
        -- verdien direkte til rad-ID-en.
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        -- owner må vise til et eksisterende brukernavn i accounts.
        -- NOT NULL hindrer SQL-verdien NULL i kolonnen. En eventuell DEFAULT brukes når INSERT utelater kolonnen,
        -- og beholdes som egen regel i skjemaet.
        owner TEXT NOT NULL REFERENCES accounts(username),
        -- Innmelderens visningsnavn kan være NULL, blant annet for saker opprettet før feltet fantes.
        -- Dette er del av SQL-strengen som SQLite leser ved kjøring. Komma og parenteser avgrenser kolonner eller
        -- uttrykk, og semikolonet avslutter en full SQL-setning.
        requester_name TEXT,
        -- Prioritet må ha en tekstverdi. Middels brukes når INSERT ikke oppgir feltet.
        -- NOT NULL hindrer SQL-verdien NULL i kolonnen. En eventuell DEFAULT brukes når INSERT utelater kolonnen,
        -- og beholdes som egen regel i skjemaet.
        priority TEXT NOT NULL DEFAULT 'Middels',
        -- Tittel er et obligatorisk tekstfelt som API-et validerer før innsetting.
        -- NOT NULL hindrer SQL-verdien NULL i kolonnen. En eventuell DEFAULT brukes når INSERT utelater kolonnen,
        -- og beholdes som egen regel i skjemaet.
        title TEXT NOT NULL,
        -- Beskrivelsen er en obligatorisk tekstkolonne som lagrer innholdet fra saksfeltet.
        -- NOT NULL hindrer SQL-verdien NULL i kolonnen. En eventuell DEFAULT brukes når INSERT utelater kolonnen,
        -- og beholdes som egen regel i skjemaet.
        description TEXT NOT NULL,
        -- Nye saker får Åpen når innsettingen overlater statusen til databasen.
        -- NOT NULL hindrer SQL-verdien NULL i kolonnen. En eventuell DEFAULT brukes når INSERT utelater kolonnen,
        -- og beholdes som egen regel i skjemaet.
        status TEXT NOT NULL DEFAULT 'Åpen'
    -- Avslutter kolonneskjemaet og SQL-setningen for cases.
    -- Dette er del av SQL-strengen som SQLite leser ved kjøring. Komma og parenteser avgrenser kolonner eller
    -- uttrykk, og semikolonet avslutter en full SQL-setning.
    );
    -- Oppretter tabellen der hver rad representerer én melding til en sak.
    -- IF NOT EXISTS gjør oppstarten repeterbar ved at en eksisterende tabell beholdes. Parentesen åpner listen
    -- over kolonner og begrensninger.
    CREATE TABLE IF NOT EXISTS messages (
        -- Meldings-ID-en er en numerisk primærnøkkel som gir stabil identitet ved visning og sortering.
        -- PRIMARY KEY gir oppslag og referanser en stabil nøkkel. I en INTEGER PRIMARY KEY kan SQLite knytte
        -- verdien direkte til rad-ID-en.
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        -- case_id peker til en sak. ON DELETE CASCADE fjerner meldingen automatisk når saken slettes.
        -- NOT NULL hindrer SQL-verdien NULL i kolonnen. En eventuell DEFAULT brukes når INSERT utelater kolonnen,
        -- og beholdes som egen regel i skjemaet.
        case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
        -- Avsenderen er obligatorisk og må ha en konto som finnes i accounts.
        -- NOT NULL hindrer SQL-verdien NULL i kolonnen. En eventuell DEFAULT brukes når INSERT utelater kolonnen,
        -- og beholdes som egen regel i skjemaet.
        author TEXT NOT NULL REFERENCES accounts(username),
        -- Selve meldingsteksten må være satt når repositoryet skriver raden.
        -- NOT NULL hindrer SQL-verdien NULL i kolonnen. En eventuell DEFAULT brukes når INSERT utelater kolonnen,
        -- og beholdes som egen regel i skjemaet.
        body TEXT NOT NULL,
        -- SQLite setter tidspunktet i UTC ved innsetting når INSERT utelater kolonnen.
        -- NOT NULL hindrer SQL-verdien NULL i kolonnen. En eventuell DEFAULT brukes når INSERT utelater kolonnen,
        -- og beholdes som egen regel i skjemaet.
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    -- Avslutter definisjonen av messages og den siste opprettingssetningen.
    -- Dette er del av SQL-strengen som SQLite leser ved kjøring. Komma og parenteser avgrenser kolonner eller
    -- uttrykk, og semikolonet avslutter en full SQL-setning.
    );
    -- De neste tegnene avslutter SQL-strengen og exec-kallet før skjemamigreringen.
    -- Dette er del av SQL-strengen som SQLite leser ved kjøring. Komma og parenteser avgrenser kolonner eller
    -- uttrykk, og semikolonet avslutter en full SQL-setning.
`)

// Åpner en transaksjon med skrivelås før de faktiske kolonnene leses.
// BEGIN åpner transaksjonen. IMMEDIATE tar skrivelåsen før PRAGMA leser skjemaet, slik at to samtidige
// starter ikke begge prøver å legge til samme kolonne. Låsen varer frem til COMMIT eller ROLLBACK.
db.exec('BEGIN IMMEDIATE')
// Legger skjemasjekkene og COMMIT i en try-blokk slik at en feil kan rulles tilbake.
// Den åpne klammeparentesen starter området som tilhører den påfølgende catch eller finally. Feil vil
// derfor følge denne lokale feilhåndteringen.
try {
    // prepare kompilerer oppslaget av kolonneinformasjon. all henter én rad per eksisterende kolonne.
    // prepare kompilerer SQL til en setning som kan kjøres med separate parameterverdier. Når SQL har
    // spørsmålstegn, bindes argumentene ved kjøring, slik at tekstverdiene behandles som data i spørringen.
    const columns = db.prepare('PRAGMA table_info(cases)').all()
    // some søker etter kolonnen med riktig name. Utropstegnet gjør at blokken kjøres når søket ikke finner den.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres. === krever samme verdi og type, så motoren
    // konverterer ingen av sidene før sammenligningen. Pilen skiller parameterne fra funksjonskroppen.
    // Funksjonen kan lese variablene i det omsluttende omfanget der den er definert.
    if (!columns.some(column => column.name === 'requester_name')) {
        // Legger til en valgfri tekstkolonne. Dermed kan eldre saker fortsatt ha manglende innsendernavn.
        // db er den åpne forbindelsen. exec kjører SQL-teksten direkte, synkront, og en SQLite-feil kastes videre
        // til JavaScript-koden.
        db.exec('ALTER TABLE cases ADD COLUMN requester_name TEXT')
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }
    // Søker etter priority i samme kolonneliste fra før migreringen.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres. === krever samme verdi og type, så motoren
    // konverterer ingen av sidene før sammenligningen. Pilen skiller parameterne fra funksjonskroppen.
    // Funksjonen kan lese variablene i det omsluttende omfanget der den er definert.
    if (!columns.some(column => column.name === 'priority')) {
        // Legger til prioritetskolonnen og gir eksisterende og nye rader standardverdien Middels.
        // db er den åpne forbindelsen. exec kjører SQL-teksten direkte, synkront, og en SQLite-feil kastes videre
        // til JavaScript-koden.
        db.exec("ALTER TABLE cases ADD COLUMN priority TEXT NOT NULL DEFAULT 'Middels'")
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Lagrer eventuelle skjemaendringer og frigir transaksjonens lås.
    // db er den åpne forbindelsen. exec kjører SQL-teksten direkte, synkront, og en SQLite-feil kastes videre
    // til JavaScript-koden.
    db.exec('COMMIT')
// Tar imot feilen som oppstod under sjekk, endring eller lagring av skjemaet.
// catch overtar kontrollen når det kastes en feil i den tilhørende try-blokken. Et eventuelt parameternavn
// binder feilen kun inne i denne grenen.
} catch (error) {
    // Ruller tilbake skjemaendringer som er utført siden BEGIN.
    // db er den åpne forbindelsen. exec kjører SQL-teksten direkte, synkront, og en SQLite-feil kastes videre
    // til JavaScript-koden.
    db.exec('ROLLBACK')
    // Kaster den opprinnelige feilen videre, slik at oppstarten stopper med den faktiske feilen.
    // throw stopper utførelsen på dette punktet og sender feilen oppover i kallkjeden. Ved kjøring i en
    // async-funksjon fører det til at løftet avvises hvis feilen ikke fanges lokalt.
    throw error
// Avslutter håndteringen av feilen.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}
