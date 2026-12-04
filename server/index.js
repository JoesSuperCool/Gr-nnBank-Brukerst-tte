// Importerer HTTP-varianten av createServer under et eget navn, slik at oppstarten kan velge mellom HTTP og HTTPS.
// Klammeparentesene ber om navngitte eksporter fra node:http. as gir én av eksportene et lokalt navn, slik
// at modulene kan tilby funksjoner med samme eksportnavn.
import { createServer as createHttpServer } from 'node:http'
// Importerer HTTPS-varianten under et eget navn. Den tar imot TLS-nøkkel og sertifikat ved produksjonsstart.
// Klammeparentesene ber om navngitte eksporter fra node:https. as gir én av eksportene et lokalt navn, slik
// at modulene kan tilby funksjoner med samme eksportnavn.
import { createServer as createHttpsServer } from 'node:https'
// Importerer randomBytes fra Node for å lage den tilfeldige delen av nettleserens eiernøkkel.
// Klammeparentesene ber om navngitte eksporter fra node:crypto. Navnene i klammeparentesene bindes lokalt,
// og modulen kan gjenbruke dem direkte uten å skrive sin egen implementasjon.
import { randomBytes } from 'node:crypto'
// Importerer synkron fillesing. Oppstarten trenger nøkkelen og sertifikatet før HTTPS-serveren kan lytte.
// Klammeparentesene ber om navngitte eksporter fra node:fs. Navnene i klammeparentesene bindes lokalt, og
// modulen kan gjenbruke dem direkte uten å skrive sin egen implementasjon.
import { readFileSync } from 'node:fs'
// extname leser filendelsen, resolve bygger en absolutt filsti og sep er operativsystemets mappeskilletegn.
// Klammeparentesene ber om navngitte eksporter fra node:path. Navnene i klammeparentesene bindes lokalt, og
// modulen kan gjenbruke dem direkte uten å skrive sin egen implementasjon.
import { extname, resolve, sep } from 'node:path'
// Konverterer modulens file-URL til en filsti som kan sammenlignes med filen Node ble startet med.
// Klammeparentesene ber om navngitte eksporter fra node:url. Navnene i klammeparentesene bindes lokalt, og
// modulen kan gjenbruke dem direkte uten å skrive sin egen implementasjon.
import { fileURLToPath } from 'node:url'
// Importerer den asynkrone varianten av readFile for å kunne vente på byggfiler uten å blokkere andre forespørsler under lesingen.
// Klammeparentesene ber om navngitte eksporter fra node:fs/promises. Navnene i klammeparentesene bindes
// lokalt, og modulen kan gjenbruke dem direkte uten å skrive sin egen implementasjon.
import { readFile } from 'node:fs/promises'
// Standardimporten gir databaseoperasjonene. Den navngitte importen gir den faste identiteten som brukes for brukerstøtte.
// caseRepository blir det lokale navnet på standardeksporten fra ./caseRepository.js. Stien begynner med
// punktum og tolkes relativt til denne filen.
import caseRepository, { supportAuthor } from './caseRepository.js'
// Henter statusene som saksvelgeren i React og API-valideringen deler.
// Klammeparentesene ber om navngitte eksporter fra ../src/caseStatuses.js. Navnene i klammeparentesene
// bindes lokalt, og modulen kan gjenbruke dem direkte uten å skrive sin egen implementasjon.
import { caseStatuses } from '../src/caseStatuses.js'
// Henter prioritetene som brukes til validering her og visning og sortering i React.
// Klammeparentesene ber om navngitte eksporter fra ../src/casePriorities.js. Navnene i klammeparentesene
// bindes lokalt, og modulen kan gjenbruke dem direkte uten å skrive sin egen implementasjon.
import { casePriorities } from '../src/casePriorities.js'

// resolve gjør dist absolutt med prosessens arbeidsmappe som utgangspunkt.
// Parentesene i resolve avgrenser argumentene. Resultatet lagres som dist med const, slik at de neste
// stegene kan bruke samme verdi uten å tildele bindingen på nytt.
const dist = resolve('dist')
// Nøklene er filendelser. Verdiene brukes som Content-Type når handle leverer en byggfil.
// JavaScript evaluerer høyresiden før den binder resultatet til contentTypes. const sikrer at dette lokale
// navnet peker på samme resultat resten av omfanget.
const contentTypes = {
    // HTML sendes som tekstdokument med UTF-8, slik at blant annet norske tegn dekodes riktig.
    // Kolonet kobler navnet på venstre side til verdien på høyre side. Når objektet brukes videre, leses dette
    // feltet ved det samme navnet.
    '.html': 'text/html; charset=utf-8',
    // JavaScript-bygget får en JavaScript-innholdstype og UTF-8.
    // Kolonet kobler navnet på venstre side til verdien på høyre side. Når objektet brukes videre, leses dette
    // feltet ved det samme navnet.
    '.js': 'text/javascript; charset=utf-8',
    // CSS sendes som stilark med UTF-8-koding.
    // Kolonet kobler navnet på venstre side til verdien på høyre side. Når objektet brukes videre, leses dette
    // feltet ved det samme navnet.
    '.css': 'text/css; charset=utf-8',
    // SVG har en egen bildeinnholdstype for XML-basert vektorgrafikk.
    // Kolonet kobler navnet på venstre side til verdien på høyre side. Når objektet brukes videre, leses dette
    // feltet ved det samme navnet.
    '.svg': 'image/svg+xml',
    // PNG sendes som pikselbilde med PNG-innholdstype.
    // Kolonet kobler navnet på venstre side til verdien på høyre side. Når objektet brukes videre, leses dette
    // feltet ved det samme navnet.
    '.png': 'image/png'
// Avslutter blokken eller objektet som ble åpnet på dette nivået.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Tar inn HTTP-svaret, statuskoden og en JavaScript-verdi som skal sendes som JSON.
// response er Nodes svarobjekt, status er en HTTP-kode og data er verdien som skal bli JSON. Funksjonen har
// ingen uttrykkelig returverdi. Arbeidet er å sette metadata og avslutte svaret slik at rutekalleren ikke
// skriver mer til forbindelsen.
function send(response, status, data) {
    // writeHead setter statuskoden og begge headerne. no-store ber klienten om å unngå å lagre svaret i HTTP-cache.
    // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
    // at virkningen skjer på riktig sted i den omkringliggende blokken.
    response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    // JSON.stringify serialiserer data til tekst. end skriver teksten og avslutter svaret.
    // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
    // at virkningen skjer på riktig sted i den omkringliggende blokken.
    response.end(JSON.stringify(data))
// Avslutter funksjonen send.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Samler oppretting av rutefeil med statuskode og melding på ett sted.
// status og message samler maskinlesbar HTTP-status og en tekst for brukeren. throw avbryter kontrollflyten
// i stedet for å returnere et resultat. Den ytre catch-blokken leser statusen og bruker send til å skrive
// svaret.
function fail(status, message) {
    // new Error lagrer meldingen, Object.assign legger til status-egenskapen og throw avbryter kallet fram til en catch.
    // throw stopper utførelsen på dette punktet og sender feilen oppover i kallkjeden. Ved kjøring i en
    // async-funksjon fører det til at løftet avvises hvis feilen ikke fanges lokalt.
    throw Object.assign(new Error(message), { status })
// Avslutter funksjonen fail.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Merker funksjonen som async fordi den leser en forespørselsstrøm som kan levere deler over tid.
// request er en lesbar strøm. Funksjonen kontrollerer innholdstype, teller byte og tolker de samlede bytene
// som JSON. Løftet inneholder et objekt ved gyldig innhold. Feil ender som avviste løfter som håndteres av
// serverens felles feilkode.
async function readBody(request) {
    // Sammenligner den oppgitte innholdstypen direkte med den forventede verdien.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres. !== er den strenge ulikhetssjekken. Ulik type
    // alene er nok til å få true.
    if (request.headers['content-type'] !== 'application/json') {
        // Kaster HTTP 415 for en innholdstype API-et ikke støtter.
        // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
        // at virkningen skjer på riktig sted i den omkringliggende blokken.
        fail(415, 'Forventet JSON.')
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Oppretter en liste som samler de mottatte Buffer-delene fram til JSON skal leses.
    // JavaScript evaluerer høyresiden før den binder resultatet til chunks. const sikrer at dette lokale navnet
    // peker på samme resultat resten av omfanget.
    const chunks = []
    // Starter byteantallet på null. let lar telleren oppdateres for hver del.
    // let lar koden tildele receivedBytes en ny verdi senere i den samme blokken. Det passer her fordi verdien
    // blir kjent eller kan endres underveis.
    let receivedBytes = 0
    // Regner ut grensen på 65 536 byte ved å gange 64 med 1024.
    // JavaScript evaluerer høyresiden før den binder resultatet til maxBodyBytes. const sikrer at dette lokale
    // navnet peker på samme resultat resten av omfanget.
    const maxBodyBytes = 64 * 1024
    // for await venter på hver del. destroyOnReturn false lar serveren forsøke å svare selv om lesingen avbrytes.
    // for await trekker neste verdi fra den asynkrone iteratoren og venter når ingen del er klar. const
    // innfører en ny lokal binding for hver omgang. await gir kontroll tilbake mens løftet venter. Deretter
    // fortsetter funksjonen med resultatet eller kaster feilen inn i den nærmeste relevante catch-blokken.
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
        // += legger lengden i byte fra denne delen til summen for hele forespørselen.
        // Tildelingen a += b tilsvarer her å lese gammel a, legge til b og lagre summen i a. chunk.length kommer
        // fra den aktuelle binære delen, mens receivedBytes lever på tvers av alle omgangene.
        receivedBytes += chunk.length
        // Sammenligner det samlede byteantallet med grensen, uavhengig av hvor mange deler klienten sendte.
        // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
        // resultat fører til at den tilknyttede handlingen kjøres.
        if (receivedBytes > maxBodyBytes) {
            // Avbryter lesingen med HTTP 413 før den for store delen legges i listen.
            // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
            // at virkningen skjer på riktig sted i den omkringliggende blokken.
            fail(413, 'Forespørselen er for stor.')
        // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
        // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
        // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
        }
        // Lagrer delen først etter at størrelsen er kontrollert.
        // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
        // at virkningen skjer på riktig sted i den omkringliggende blokken.
        chunks.push(chunk)
    // Avslutter løkkekroppen. Neste del behandles i samme løkke når den mottas.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Deklarerer variabelen utenfor try, slik at verdien som settes under parsingen også kan valideres etterpå.
    // let lar koden tildele body en ny verdi senere i den samme blokken. Det passer her fordi verdien blir
    // kjent eller kan endres underveis.
    let body
    // Avgrenser håndteringen av feil som oppstår når bytesekvensen tolkes.
    // Den åpne klammeparentesen starter området som tilhører den påfølgende catch eller finally. Feil vil
    // derfor følge denne lokale feilhåndteringen.
    try {
        // concat samler delene, toString dekoder UTF-8 og JSON.parse tolker teksten som en JavaScript-verdi.
        // Kallene evalueres innenfra og ut. Buffer.concat limer bytefølgene sammen før toString dekoder hele
        // teksten. JSON.parse tar den teksten som argument, og likhetstegnet lagrer resultatet i variabelen utenfor
        // try.
        body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    // Fanger feil fra tolking. Feilobjektet trengs ikke for å sende den felles meldingen.
    // catch overtar kontrollen når det kastes en feil i den tilhørende try-blokken. Et eventuelt parameternavn
    // binder feilen kun inne i denne grenen.
    } catch {
        // Rapporterer ugyldig JSON med HTTP 400 og en melding klienten kan vise.
        // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
        // at virkningen skjer på riktig sted i den omkringliggende blokken.
        fail(400, 'Ugyldig JSON.')
    // Avslutter håndteringen av feilen.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }
    // Avviser falske verdier, verdier av en annen type enn object og arrayer, som JavaScript også regner som objekter.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres. || går videre til høyresiden hvis venstresiden
    // er falskaktig. Dette gir enten et ekstra testvilkår eller en reserveverdi, avhengig av uttrykkene. !== er
    // den strenge ulikhetssjekken. Ulik type alene er nok til å få true.
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        // Kaster HTTP 400 dersom JSON-verdien ikke har objektformen rutene forventer.
        // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
        // at virkningen skjer på riktig sted i den omkringliggende blokken.
        fail(400, 'Ugyldig forespørsel.')
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }
    // Gir det kontrollerte objektet tilbake til ruten som leser saksfeltene.
    // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
    // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback.
    return body
// Avslutter funksjonen readBody.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Tar imot feltverdien og feltets øvre lengdegrense.
// value kan være en hvilken som helst verdi fra JSON, og limit kommer fra regelen for feltet. Den
// kontrollerer først typen, deretter blankt innhold og lengde. Ved gyldig verdi får kalleren teksten med
// blanktegn i endene fjernet.
function requiredText(value, limit) {
    // Eller-uttrykket stopper ved første treff. Dermed kalles trim bare for strenger. Grensen sjekkes på den innsendte strengen.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres. || går videre til høyresiden hvis venstresiden
    // er falskaktig. Dette gir enten et ekstra testvilkår eller en reserveverdi, avhengig av uttrykkene. !== er
    // den strenge ulikhetssjekken. Ulik type alene er nok til å få true.
    if (typeof value !== 'string' || !value.trim() || value.length > limit) {
        // Gjenbruker samme HTTP 400-melding for feil type, blank tekst og for lang verdi.
        // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
        // at virkningen skjer på riktig sted i den omkringliggende blokken.
        fail(400, 'Fyll ut alle feltene innenfor angitt lengde.')
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }
    // Returnerer teksten uten innledende og avsluttende blanktegn til koden som lagrer den.
    // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
    // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback. trim lager en streng
    // uten blanktegn i endene og lar tegnene inne i teksten stå. Den opprinnelige strengen endres ikke.
    return value.trim()
// Avslutter funksjonen requiredText.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Tar inn forespørselen for å lese forbindelsen og dev for å velge miljøets tilgangsregel.
// request gir den faktiske forbindelsens fjernadresse. dev bestemmer hvilken tilgangsregel som brukes. Den
// synkrone funksjonen returnerer et boolsk resultat som API-et bruker til å velge rutegrener og hvilke
// saksdata brukeren får.
function adminNetwork(request, dev) {
    // Leser socket-adressen hvis den finnes, fjerner et innledende IPv4-i-IPv6-prefiks og bruker tom streng ved manglende adresse.
    // JavaScript evaluerer høyresiden før den binder resultatet til address. const sikrer at dette lokale
    // navnet peker på samme resultat resten av omfanget. Operatoren ?. stopper oppslaget hvis venstresiden er
    // null eller undefined. Dermed kan koden håndtere at den forventede verdien ennå ikke finnes. Med ?? brukes
    // høyresiden bare ved null eller undefined. Verdier som false, 0 og tom streng kan derfor beholdes.
    const address = request.socket.remoteAddress?.replace(/^::ffff:/, '') ?? ''
    // I utvikling må både miljøvariabelen og den lokale IPv4-adressen stemme. return gjør at de neste sjekkene hoppes over.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres. && evaluerer uttrykkene fra venstre. Høyresiden
    // evalueres først hvis uttrykket til venstre er sannhetsaktig. === krever samme verdi og type, så motoren
    // konverterer ingen av sidene før sammenligningen.
    if (dev) return process.env.GRONNBANK_DEV_ADMIN === '1' && address === '127.0.0.1'
    // exec sjekker hele adressen mot nettets prefiks og fanger siste tall i den første gruppen.
    // Start- og sluttankrene avgrenser hele adressen. De maskerte punktumene betyr bokstavelige punktum.
    // Tallgruppen er tilgjengelig som match[1] dersom adressen passer.
    const match = /^192\.168\.20\.(\d+)$/.exec(address)
    // Avslutter med false dersom det regulære uttrykket ikke traff.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres.
    if (!match) return false

    // match[1] er den fangede tallteksten. Number gjør den om til et tall for intervallsjekken.
    // Parentesene i Number avgrenser argumentene. Resultatet lagres som lastOctet med const, slik at de neste
    // stegene kan bruke samme verdi uten å tildele bindingen på nytt.
    const lastOctet = Number(match[1])
    // Begge de inklusive grensene må være oppfylt for at produksjonsregelen skal gi tilgang.
    // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
    // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback. && evaluerer uttrykkene
    // fra venstre. Høyresiden evalueres først hvis uttrykket til venstre er sannhetsaktig.
    return lastOctet >= 4 && lastOctet <= 14
// Avslutter funksjonen adminNetwork.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// response er valgfri. Opprettingsruten sender den inn når funksjonen kan trenge å sette en informasjonskapsel.
// request brukes til å lese kapselen. response gis bare når det er lov å skrive en ny, og dev styrer
// Secure-attributtet. Resultatet er en eksisterende eller ny eiernøkkel, eventuelt null ved et oppslag uten
// kjent nøkkel.
function browserOwner(request, response, dev) {
    // Leser Cookie-headeren. ?? gir den tomme strengen hvis headeren mangler.
    // JavaScript evaluerer høyresiden før den binder resultatet til cookie. const sikrer at dette lokale navnet
    // peker på samme resultat resten av omfanget. Med ?? brukes høyresiden bare ved null eller undefined.
    // Verdier som false, 0 og tom streng kan derfor beholdes.
    const cookie = request.headers.cookie ?? ''
    // Søker etter kapselnavnet ved en kapselgrense, fanger nettlesernøkkelen i riktig format og henter gruppen hvis exec fant den.
    // Uttrykket krever starten på kapselteksten eller et semikolon med valgfri luft før feltet. Fangstgruppen
    // tar browser-prefikset og nøyaktig 64 små heksadesimale tegn. Avsluttende semikolon eller strengslutt
    // hindrer et delvis treff, og oppslaget med ?. gir undefined når exec ikke finner feltet.
    const existing = /(?:^|;\s*)gronnbank_owner=(browser-[a-f0-9]{64})(?:;|$)/.exec(cookie)?.[1]
    // Gjenbruker nøkkelen hvis den finnes. Ved et rent oppslag uten response faller resultatet tilbake til null.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres. Med ?? brukes høyresiden bare ved null eller
    // undefined. Verdier som false, 0 og tom streng kan derfor beholdes. || går videre til høyresiden hvis
    // venstresiden er falskaktig. Dette gir enten et ekstra testvilkår eller en reserveverdi, avhengig av
    // uttrykkene.
    if (existing || !response) return existing ?? null

    // Henter 32 tilfeldige byte, skriver dem som 64 heksadesimale tegn og legger til prefikset databasen kjenner igjen.
    // JavaScript evaluerer høyresiden før den binder resultatet til owner. const sikrer at dette lokale navnet
    // peker på samme resultat resten av omfanget.
    const owner = 'browser-' + randomBytes(32).toString('hex')
    // Det ternære uttrykket legger til Secure i produksjon og lar lokal HTTP bruke en tom streng.
    // Spørsmålstegnet og kolon danner et ternært uttrykk. Testen står før ?, verdien ved sant står mellom ? og
    // :, og reservegrenen står etter kolon. JavaScript evaluerer bare grenen som testen velger.
    const secure = dev ? '' : '; Secure'
    // Sender nøkkelen med Path for hele nettstedet, HttpOnly for å skjule den fra JavaScript, SameSite=Strict og ett års levetid.
    // Malstrengen setter inn owner og den valgfrie Secure-delen. Path=/ gjelder alle stier på verten. Sammen
    // med HttpOnly og SameSite=Strict kontrollerer resten av attributtene hvor og hvordan nettleseren kan sende
    // eller gjøre kapselen tilgjengelig. Max-Age oppgis i sekunder.
    response.setHeader('Set-Cookie', `gronnbank_owner=${owner}; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000${secure}`)
    // Returnerer den nyskapte eiernøkkelen slik at opprettingsruten kan bruke den i samme forespørsel.
    // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
    // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback.
    return owner
// Avslutter funksjonen browserOwner.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Tar den lagrede saken og feltene i PATCH-kallet for å bygge en full oppdatering.
// item er raden som er lest fra SQLite. body inneholder feltene klienten valgte å sende. Funksjonen
// validerer nye verdier og sender et komplett sett med redigerbare felter til repositoryet, som returnerer
// den oppdaterte raden.
function updateCase(item, body) {
    // Ved undefined brukes lagret navn. Ellers kreves en tekstverdi med maks 120 tegn og blanktegn i endene fjernes.
    // Spørsmålstegnet og kolon danner et ternært uttrykk. Testen står før ?, verdien ved sant står mellom ? og
    // :, og reservegrenen står etter kolon. JavaScript evaluerer bare grenen som testen velger.
    const requesterName = body.requesterName === undefined ? item.requesterName : requiredText(body.requesterName, 120)
    // Beholder lagret tittel ved utelatelse og kjører samme tekstkontroll på en innsendt tittel.
    // Spørsmålstegnet og kolon danner et ternært uttrykk. Testen står før ?, verdien ved sant står mellom ? og
    // :, og reservegrenen står etter kolon. JavaScript evaluerer bare grenen som testen velger.
    const title = body.title === undefined ? item.title : requiredText(body.title, 120)
    // Beholder lagret beskrivelse ved utelatelse. En innsendt beskrivelse sjekkes med en grense på 5000 tegn.
    // Spørsmålstegnet og kolon danner et ternært uttrykk. Testen står før ?, verdien ved sant står mellom ? og
    // :, og reservegrenen står etter kolon. JavaScript evaluerer bare grenen som testen velger.
    const description = body.description === undefined ? item.description : requiredText(body.description, 5000)
    // Velger verdien fra forespørselen hvis status er oppgitt, ellers verdien som ligger i saken.
    // Spørsmålstegnet og kolon danner et ternært uttrykk. Testen står før ?, verdien ved sant står mellom ? og
    // :, og reservegrenen står etter kolon. JavaScript evaluerer bare grenen som testen velger.
    const status = body.status === undefined ? item.status : body.status
    // includes slår opp den endelige statusen i den delte listen. Manglende treff gir HTTP 400.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres. includes gir true eller false. Dermed kan
    // treffet brukes direkte i rutevalget eller valideringen.
    if (!caseStatuses.includes(status)) fail(400, 'Ugyldig saksstatus.')
    // Velger innsendt prioritet når den finnes og beholder lagret prioritet ved undefined.
    // Spørsmålstegnet og kolon danner et ternært uttrykk. Testen står før ?, verdien ved sant står mellom ? og
    // :, og reservegrenen står etter kolon. JavaScript evaluerer bare grenen som testen velger.
    const priority = body.priority === undefined ? item.priority : body.priority
    // includes krever at prioriteten er en av verdiene i den delte listen.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres. includes gir true eller false. Dermed kan
    // treffet brukes direkte i rutevalget eller valideringen.
    if (!casePriorities.includes(priority)) {
        // Kaster HTTP 400 før repositoryet får en prioritet som ikke kan vises konsistent i grensesnittet.
        // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
        // at virkningen skjer på riktig sted i den omkringliggende blokken.
        fail(400, 'Ugyldig prioritet.')
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Sender ID og de fullstendige feltverdiene til SQLite-laget og returnerer den oppdaterte saken.
    // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
    // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback.
    return caseRepository.updateCase(item.id, requesterName, title, description, status, priority)
// Avslutter funksjonen updateCase.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Behandler et API-kall asynkront med HTTP-objektene, den ferdig utledede stien og miljøvalget.
// request og response representerer HTTP-kallet, path er URL-stien og dev styrer tilgangsregelen. Den
// asynkrone funksjonen leser eventuelt JSON, velger handling og skriver svaret. Tidlige returer hindrer at
// et allerede behandlet kall fortsetter til andre ruter.
async function handleApi(request, response, path, dev) {
    // Leser HTTP-metoden én gang og bruker den i alle rutesjekkene nedenfor.
    // JavaScript evaluerer høyresiden før den binder resultatet til method. const sikrer at dette lokale navnet
    // peker på samme resultat resten av omfanget.
    const method = request.method
    // Starter med et tomt objekt for kall som ikke trenger innhold fra klienten.
    // let lar koden tildele body en ny verdi senere i den samme blokken. Det passer her fordi verdien blir
    // kjent eller kan endres underveis.
    let body = {}
    // includes slår opp metoden i listen over skrivende kall som forventer JSON.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres. includes gir true eller false. Dermed kan
    // treffet brukes direkte i rutevalget eller valideringen.
    if (['POST', 'PATCH', 'DELETE'].includes(method)) {
        // Venter til readBody har lest og validert JSON før tilgangskontroll og ruting fortsetter.
        // await gir kontroll tilbake mens løftet venter. Deretter fortsetter funksjonen med resultatet eller kaster
        // feilen inn i den nærmeste relevante catch-blokken.
        body = await readBody(request)
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Beregner rollen fra forbindelsen for dette kallet, samme regel som svaret fra tilgangsendepunktet bruker.
    // Parentesene i adminNetwork avgrenser argumentene. Resultatet lagres som isAdmin med const, slik at de
    // neste stegene kan bruke samme verdi uten å tildele bindingen på nytt.
    const isAdmin = adminNetwork(request, dev)

    // Treffer tilgangsruten bare når metoden er GET og stien er /api/access.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres. && evaluerer uttrykkene fra venstre. Høyresiden
    // evalueres først hvis uttrykket til venstre er sannhetsaktig. === krever samme verdi og type, så motoren
    // konverterer ingen av sidene før sammenligningen.
    if (method === 'GET' && path === '/api/access') {
        // Sender HTTP 200 og et objekt med isAdmin, som React bruker til å velge visning.
        // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
        // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback.
        return send(response, 200, { isAdmin })
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Treffer listeruten når klienten henter /api/cases med GET.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres. && evaluerer uttrykkene fra venstre. Høyresiden
    // evalueres først hvis uttrykket til venstre er sannhetsaktig. === krever samme verdi og type, så motoren
    // konverterer ingen av sidene før sammenligningen.
    if (path === '/api/cases' && method === 'GET') {
        // Leser eksisterende nettlesereier uten å opprette en kapsel ved dette oppslaget.
        // Parentesene i browserOwner avgrenser argumentene. Resultatet lagres som owner med const, slik at de neste
        // stegene kan bruke samme verdi uten å tildele bindingen på nytt.
        const owner = browserOwner(request)
        // Ber repositoryet velge saker og meldinger etter rollen og den eventuelle nettlesereieren.
        // Parentesene i caseRepository.listCases avgrenser argumentene. Resultatet lagres som visibleCases med
        // const, slik at de neste stegene kan bruke samme verdi uten å tildele bindingen på nytt.
        const visibleCases = caseRepository.listCases(owner, isAdmin)
        // Skriver den synlige sakslisten som JSON med HTTP 200 og avslutter ruten.
        // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
        // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback.
        return send(response, 200, visibleCases)
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Treffer oppretting når klienten sender POST til /api/cases.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres. && evaluerer uttrykkene fra venstre. Høyresiden
    // evalueres først hvis uttrykket til venstre er sannhetsaktig. === krever samme verdi og type, så motoren
    // konverterer ingen av sidene før sammenligningen.
    if (path === '/api/cases' && method === 'POST') {
        // Bruker den faste støttekontoen for administrator. For andre hentes eller opprettes nettleserens eiernøkkel.
        // Spørsmålstegnet og kolon danner et ternært uttrykk. Testen står før ?, verdien ved sant står mellom ? og
        // :, og reservegrenen står etter kolon. JavaScript evaluerer bare grenen som testen velger.
        const owner = isAdmin ? supportAuthor : browserOwner(request, response, dev)
        // Krever et navn som kan lagres og vises i saken, med en grense på 120 tegn.
        // Parentesene i requiredText avgrenser argumentene. Resultatet lagres som requesterName med const, slik at
        // de neste stegene kan bruke samme verdi uten å tildele bindingen på nytt.
        const requesterName = requiredText(body.requesterName, 120)
        // Krever en utfylt tittel med samme grense på 120 tegn.
        // Parentesene i requiredText avgrenser argumentene. Resultatet lagres som title med const, slik at de neste
        // stegene kan bruke samme verdi uten å tildele bindingen på nytt.
        const title = requiredText(body.title, 120)
        // Validerer beskrivelsen med den større grensen på 5000 tegn.
        // Parentesene i requiredText avgrenser argumentene. Resultatet lagres som description med const, slik at de
        // neste stegene kan bruke samme verdi uten å tildele bindingen på nytt.
        const description = requiredText(body.description, 5000)
        // Oppretter databaseraden med eier og validerte felter og mottar saken med ID og standardverdier.
        // Parentesene i caseRepository.createCase avgrenser argumentene. Resultatet lagres som createdCase med
        // const, slik at de neste stegene kan bruke samme verdi uten å tildele bindingen på nytt.
        const createdCase = caseRepository.createCase(owner, requesterName, title, description)
        // HTTP 201 viser at en sak ble opprettet. Svaret inneholder saken klienten kan legge inn i listen.
        // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
        // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback.
        return send(response, 201, createdCase)
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Leser en numerisk saks-ID og eventuelt meldingsendelsen fra hele stien med to grupper i uttrykket.
    // Start- og sluttankrene krever at hele stien matcher. Gruppen med sifre gir ID-en som tekst.
    // Spørsmålstegnet etter gruppen for meldingsdelen gjør den valgbar, slik at samme mønster dekker både en
    // sak og dens meldingsrute.
    const match = /^\/api\/cases\/(\d+)(\/messages)?$/.exec(path)
    // Kaster HTTP 404 dersom stien verken er en kjent samlingsrute eller matcher en enkeltsak.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres.
    if (!match) fail(404, 'Endepunktet finnes ikke.')

    // Hopper over hele treffet i posisjon null og gir de to fangstgruppene navn.
    // Arraydestruktureringen hopper over første posisjon med et tomt plasselement. Resten leses etter posisjon,
    // så rekkefølgen her svarer til rekkefølgen på fangstgruppene.
    const [, caseId, messagePath] = match
    // Marker meldingsoppretting bare når POST kombineres med den valgfrie meldingsendelsen.
    // JavaScript evaluerer høyresiden før den binder resultatet til sendingMessage. const sikrer at dette
    // lokale navnet peker på samme resultat resten av omfanget. && evaluerer uttrykkene fra venstre. Høyresiden
    // evalueres først hvis uttrykket til venstre er sannhetsaktig. === krever samme verdi og type, så motoren
    // konverterer ingen av sidene før sammenligningen.
    const sendingMessage = method === 'POST' && Boolean(messagePath)
    // Når både administratorrollen og meldingsruten mangler, avsluttes kallet med HTTP 403.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres. && evaluerer uttrykkene fra venstre. Høyresiden
    // evalueres først hvis uttrykket til venstre er sannhetsaktig.
    if (!isAdmin && !sendingMessage) fail(403, 'Handlingen krever administratortilgang.')

    // Number konverterer ID-gruppen fra URL-tekst til tallet som repositoryet forventer.
    // Parentesene i Number avgrenser argumentene. Resultatet lagres som id med const, slik at de neste stegene
    // kan bruke samme verdi uten å tildele bindingen på nytt.
    const id = Number(caseId)
    // Et sikkert heltall kan representeres nøyaktig som Number. En ID utenfor det området avvises.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres.
    if (!Number.isSafeInteger(id)) fail(404, 'Saken finnes ikke.')

    // Det som gjenstår for vanlige brukere er et kall om å sende melding til en sak.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres.
    if (!isAdmin) {
        // Henter nøkkelen fra kapselen uten å lage en ny dersom den mangler.
        // Parentesene i browserOwner avgrenser argumentene. Resultatet lagres som owner med const, slik at de neste
        // stegene kan bruke samme verdi uten å tildele bindingen på nytt.
        const owner = browserOwner(request)
        // Kortslutter hvis nøkkelen mangler. Ellers sjekker repositoryet at både ID og eier passer på samme rad.
        // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
        // resultat fører til at den tilknyttede handlingen kjøres. || går videre til høyresiden hvis venstresiden
        // er falskaktig. Dette gir enten et ekstra testvilkår eller en reserveverdi, avhengig av uttrykkene.
        if (!owner || !caseRepository.belongsToOwner(id, owner)) {
            // Bruker samme HTTP 404-melding om saken mangler eller brukeren ikke eier den.
            // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
            // at virkningen skjer på riktig sted i den omkringliggende blokken.
            fail(404, 'Saken finnes ikke.')
        // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
        // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
        // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
        }
        // Validerer at meldingen inneholder tekst innenfor grensen på 5000 tegn.
        // Parentesene i requiredText avgrenser argumentene. Resultatet lagres som message med const, slik at de
        // neste stegene kan bruke samme verdi uten å tildele bindingen på nytt.
        const message = requiredText(body.message, 5000)
        // Lagrer meldingen med saks-ID og den verifiserte eieren som avsender.
        // Parentesene i caseRepository.addMessage avgrenser argumentene. Resultatet lagres som savedMessage med
        // const, slik at de neste stegene kan bruke samme verdi uten å tildele bindingen på nytt.
        const savedMessage = caseRepository.addMessage(id, owner, message)
        // Sender HTTP 201 med den nye meldingen, blant annet ID og tidspunkt fra SQLite.
        // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
        // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback.
        return send(response, 201, savedMessage)
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Leser saken som administrator ber om, med de lagrede feltene som en eventuell PATCH kan gjenbruke.
    // Parentesene i caseRepository.getCase avgrenser argumentene. Resultatet lagres som currentCase med const,
    // slik at de neste stegene kan bruke samme verdi uten å tildele bindingen på nytt.
    const currentCase = caseRepository.getCase(id)
    // Et resultat uten saksrad betyr at forespørselen ikke kan fortsette.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres.
    if (!currentCase) {
        // Kaster HTTP 404 før en melding, oppdatering eller sletting forsøkes på en ukjent sak.
        // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
        // at virkningen skjer på riktig sted i den omkringliggende blokken.
        fail(404, 'Saken finnes ikke.')
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Denne grenen håndterer administratorens POST til meldingsruten.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres.
    if (sendingMessage) {
        // Kjører samme validering av meldingsfeltet som for sakseiere.
        // Parentesene i requiredText avgrenser argumentene. Resultatet lagres som message med const, slik at de
        // neste stegene kan bruke samme verdi uten å tildele bindingen på nytt.
        const message = requiredText(body.message, 5000)
        // Lagrer meldingen med brukerstøttens faste avsenderidentitet.
        // Parentesene i caseRepository.addMessage avgrenser argumentene. Resultatet lagres som savedMessage med
        // const, slik at de neste stegene kan bruke samme verdi uten å tildele bindingen på nytt.
        const savedMessage = caseRepository.addMessage(id, supportAuthor, message)
        // Returnerer HTTP 201 med den lagrede meldingen til klienten.
        // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
        // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback.
        return send(response, 201, savedMessage)
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }
    // Krever PATCH på selve saken. Meldingsstien hører til en egen handling.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres. && evaluerer uttrykkene fra venstre. Høyresiden
    // evalueres først hvis uttrykket til venstre er sannhetsaktig. === krever samme verdi og type, så motoren
    // konverterer ingen av sidene før sammenligningen.
    if (method === 'PATCH' && !messagePath) {
        // Fyller ut og validerer endringene mot saken som ble hentet, før oppdateringen sendes til SQLite.
        // Parentesene i updateCase avgrenser argumentene. Resultatet lagres som updatedCase med const, slik at de
        // neste stegene kan bruke samme verdi uten å tildele bindingen på nytt.
        const updatedCase = updateCase(currentCase, body)
        // Returnerer de oppdaterte saksfeltene som JSON, slik at React kan flette dem inn i sitt kort.
        // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
        // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback.
        return send(response, 200, updatedCase)
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }
    // Krever DELETE på selve saken, med samme skille mot meldingsstien som PATCH.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres. && evaluerer uttrykkene fra venstre. Høyresiden
    // evalueres først hvis uttrykket til venstre er sannhetsaktig. === krever samme verdi og type, så motoren
    // konverterer ingen av sidene før sammenligningen.
    if (method === 'DELETE' && !messagePath) {
        // Sletter raden ved ID. SQLite fjerner tilhørende meldinger via fremmednøkkelregelen.
        // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
        // at virkningen skjer på riktig sted i den omkringliggende blokken.
        caseRepository.removeCase(id)
        // Svarer med HTTP 200 og JSON-verdien null fordi det ikke lenger finnes en sak å returnere.
        // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
        // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback.
        return send(response, 200, null)
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Ruten er gjenkjent, men ingen gren håndterer den oppgitte HTTP-metoden der.
    // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
    // at virkningen skjer på riktig sted i den omkringliggende blokken.
    fail(405, 'Metoden støttes ikke.')
// Avslutter funksjonen handleApi.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Eksporterer inngangen som både den selvstendige serveren og Vites mellomvare kaller. dev er false som standard.
// Den navngitte eksporten gjør at Vite kan importere samme forespørselsfunksjon som den selvstendige
// serveren bruker. dev har false som standard når Node kaller den med to argumenter. Funksjonen ruter API
// og statiske filer og fanger feil som må omformes til HTTP-svar.
export async function handle(request, response, dev = false) {
    // Legger API-ruting og filservering under samme feilhåndtering.
    // Den åpne klammeparentesen starter området som tilhører den påfølgende catch eller finally. Feil vil
    // derfor følge denne lokale feilhåndteringen.
    try {
        // Ber nettleseren følge den oppgitte innholdstypen gjennom nosniff.
        // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
        // at virkningen skjer på riktig sted i den omkringliggende blokken.
        response.setHeader('X-Content-Type-Options', 'nosniff')
        // Tolker den relative URL-en med en base og bruker bare pathname, uten spørringsparametere.
        // Parentesene i URL avgrenser argumentene. Resultatet lagres som path med const, slik at de neste stegene
        // kan bruke samme verdi uten å tildele bindingen på nytt.
        const path = new URL(request.url, 'http://localhost').pathname
        // Sender API-stier videre til handleApi. await lar avviste løfter fra API-et fanges av catch nedenfor.
        // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
        // resultat fører til at den tilknyttede handlingen kjøres. await gir kontroll tilbake mens løftet venter.
        // Deretter fortsetter funksjonen med resultatet eller kaster feilen inn i den nærmeste relevante
        // catch-blokken.
        if (path.startsWith('/api/')) return await handleApi(request, response, path, dev)
        // Vite tar hånd om byggfiler i utvikling. Den selvstendige filserveringen godtar GET og HEAD.
        // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
        // resultat fører til at den tilknyttede handlingen kjøres. || går videre til høyresiden hvis venstresiden
        // er falskaktig. Dette gir enten et ekstra testvilkår eller en reserveverdi, avhengig av uttrykkene.
        // includes gir true eller false. Dermed kan treffet brukes direkte i rutevalget eller valideringen.
        if (dev || !['GET', 'HEAD'].includes(request.method)) fail(404, 'Siden finnes ikke.')

        // Oversetter rotstien til index.html, dekoder andre stier og løser dem relativt til den absolutte dist-mappen.
        // Spørsmålstegnet og kolon danner et ternært uttrykk. Testen står før ?, verdien ved sant står mellom ? og
        // :, og reservegrenen står etter kolon. JavaScript evaluerer bare grenen som testen velger.
        const file = resolve(dist, '.' + (path === '/' ? '/index.html' : decodeURIComponent(path)))
        // Krever at den løste stien begynner med dist og et mappeskille, og at filendelsen finnes i innholdstypekartet.
        // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
        // resultat fører til at den tilknyttede handlingen kjøres. || går videre til høyresiden hvis venstresiden
        // er falskaktig. Dette gir enten et ekstra testvilkår eller en reserveverdi, avhengig av uttrykkene.
        if (!file.startsWith(dist + sep) || !contentTypes[extname(file)]) fail(404, 'Siden finnes ikke.')

        // Deklarerer data utenfor den indre try-blokken, slik at bytesekvensen kan sendes etter lesingen.
        // let lar koden tildele data en ny verdi senere i den samme blokken. Det passer her fordi verdien blir
        // kjent eller kan endres underveis.
        let data
        // Avgrenser behandling av kjente feil fra selve fillesingen.
        // Den åpne klammeparentesen starter området som tilhører den påfølgende catch eller finally. Feil vil
        // derfor følge denne lokale feilhåndteringen.
        try {
            // Venter asynkront på innholdet i den valgte filen.
            // await gir kontroll tilbake mens løftet venter. Deretter fortsetter funksjonen med resultatet eller kaster
            // feilen inn i den nærmeste relevante catch-blokken.
            data = await readFile(file)
        // Fanger feilen fra readFile for å skille manglende fil fra andre serverfeil.
        // catch overtar kontrollen når det kastes en feil i den tilhørende try-blokken. Et eventuelt parameternavn
        // binder feilen kun inne i denne grenen.
        } catch (error) {
            // ENOENT betyr manglende sti og EISDIR betyr at stien er en mappe. Begge gir HTTP 404.
            // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
            // resultat fører til at den tilknyttede handlingen kjøres. includes gir true eller false. Dermed kan
            // treffet brukes direkte i rutevalget eller valideringen.
            if (['ENOENT', 'EISDIR'].includes(error.code)) fail(404, 'Siden finnes ikke.')
            // Sender andre filfeil videre til den ytre feilhåndteringen.
            // throw stopper utførelsen på dette punktet og sender feilen oppover i kallkjeden. Ved kjøring i en
            // async-funksjon fører det til at løftet avvises hvis feilen ikke fanges lokalt.
            throw error
        // Avslutter håndteringen av feilen.
        // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
        // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
        }
        // Setter HTTP 200 og henter riktig innholdstype ved å slå opp filendelsen.
        // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
        // at virkningen skjer på riktig sted i den omkringliggende blokken.
        response.writeHead(200, { 'Content-Type': contentTypes[extname(file)] })
        // HEAD avslutter uten svarinnhold. GET får filens bytesekvens.
        // Spørsmålstegnet og kolon danner et ternært uttrykk. Testen står før ?, verdien ved sant står mellom ? og
        // :, og reservegrenen står etter kolon. JavaScript evaluerer bare grenen som testen velger.
        response.end(request.method === 'HEAD' ? undefined : data)
    // Samler feil fra API-ruting, statisk innhold og validering i én responsgren.
    // catch overtar kontrollen når det kastes en feil i den tilhørende try-blokken. Et eventuelt parameternavn
    // binder feilen kun inne i denne grenen.
    } catch (error) {
        // Logger uventede feil på serveren når de ikke har en status gitt av fail.
        // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
        // resultat fører til at den tilknyttede handlingen kjøres.
        if (!error.status) console.error(error)
        // Bruker oppgitt status og melding for kjente feil. Andre feil får HTTP 500 med en generell JSON-melding.
        // Spørsmålstegnet og kolon danner et ternært uttrykk. Testen står før ?, verdien ved sant står mellom ? og
        // :, og reservegrenen står etter kolon. JavaScript evaluerer bare grenen som testen velger.
        send(response, error.status || 500, error.status ? error.message : 'En serverfeil oppstod.')
    // Avslutter håndteringen av feilen.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }
// Avslutter funksjonen handle.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Starter en lytter bare når filstien fra kommandolinjen peker på denne modulen. En import kjører bare oppsettet.
// Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
// resultat fører til at den tilknyttede handlingen kjøres. && evaluerer uttrykkene fra venstre. Høyresiden
// evalueres først hvis uttrykket til venstre er sannhetsaktig. === krever samme verdi og type, så motoren
// konverterer ingen av sidene før sammenligningen.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    // Sjekker om kommandolinjen inneholder flagget --dev.
    // Parentesene i process.argv.includes avgrenser argumentene. Resultatet lagres som dev med const, slik at
    // de neste stegene kan bruke samme verdi uten å tildele bindingen på nytt. includes gir true eller false.
    // Dermed kan treffet brukes direkte i rutevalget eller valideringen.
    const dev = process.argv.includes('--dev')
    // Bruker vertsadresse fra miljøet når den er satt, ellers standardadressen for det valgte miljøet.
    // Spørsmålstegnet og kolon danner et ternært uttrykk. Testen står før ?, verdien ved sant står mellom ? og
    // :, og reservegrenen står etter kolon. JavaScript evaluerer bare grenen som testen velger.
    const host = process.env.GRONNBANK_HOST || (dev ? '127.0.0.1' : '192.168.20.3')
    // Velger port fra miljøet eller standardporten og konverterer resultatet til et tall.
    // Spørsmålstegnet og kolon danner et ternært uttrykk. Testen står før ?, verdien ved sant står mellom ? og
    // :, og reservegrenen står etter kolon. JavaScript evaluerer bare grenen som testen velger.
    const port = Number(process.env.GRONNBANK_PORT || (dev ? 3001 : 443))

    // Bare produksjon krever både TLS-nøkkel og sertifikat. Én manglende miljøvariabel stopper oppstarten.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres. && evaluerer uttrykkene fra venstre. Høyresiden
    // evalueres først hvis uttrykket til venstre er sannhetsaktig. || går videre til høyresiden hvis
    // venstresiden er falskaktig. Dette gir enten et ekstra testvilkår eller en reserveverdi, avhengig av
    // uttrykkene.
    if (!dev && (!process.env.GRONNBANK_TLS_KEY || !process.env.GRONNBANK_TLS_CERT)) {
        // Kaster en oppstartsfeil som navngir de to påkrevde innstillingene.
        // throw stopper utførelsen på dette punktet og sender feilen oppover i kallkjeden. Ved kjøring i en
        // async-funksjon fører det til at løftet avvises hvis feilen ikke fanges lokalt.
        throw new Error('Angi GRONNBANK_TLS_KEY og GRONNBANK_TLS_CERT før produksjonsstart.')
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Begynner et ternært valg mellom en lokal HTTP-server og en HTTPS-server.
    // JavaScript evaluerer høyresiden før den binder resultatet til server. const sikrer at dette lokale navnet
    // peker på samme resultat resten av omfanget.
    const server = dev
        // Oppretter utviklingsserveren og sender true til handle ved hver forespørsel.
        // Pilen skiller parameterne fra funksjonskroppen. Funksjonen kan lese variablene i det omsluttende omfanget
        // der den er definert.
        ? createHttpServer((request, response) => handle(request, response, true))
        // Oppretter produksjonsserveren med et objekt som inneholder TLS-innstillingene.
        // Kolonet kobler navnet på venstre side til verdien på høyre side. Når objektet brukes videre, leses dette
        // feltet ved det samme navnet.
        : createHttpsServer({
            // Leser privatnøkkelen synkront fra filstien angitt av miljøvariabelen.
            // Kolonet kobler navnet på venstre side til verdien på høyre side. Når objektet brukes videre, leses dette
            // feltet ved det samme navnet.
            key: readFileSync(process.env.GRONNBANK_TLS_KEY),
            // Leser TLS-sertifikatet synkront fra den andre angitte filstien.
            // Kolonet kobler navnet på venstre side til verdien på høyre side. Når objektet brukes videre, leses dette
            // feltet ved det samme navnet.
            cert: readFileSync(process.env.GRONNBANK_TLS_CERT)
        // Avslutter TLS-objektet og sender handle som forespørselsfunksjon med standardverdien false for dev.
        // Klammeparentesen lukker den foregående delen. Eventuelle tegn som følger den, avslutter det omsluttende
        // kallet eller skiller denne delen fra den neste.
        }, handle)

    // Begynner å lytte på valgt vert og port. Callbacken skriver porten som faktisk ble bundet.
    // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
    // at virkningen skjer på riktig sted i den omkringliggende blokken. Pilen skiller parameterne fra
    // funksjonskroppen. Funksjonen kan lese variablene i det omsluttende omfanget der den er definert.
    server.listen(port, host, () => console.log(`GrønnBank lytter på ${host}:${server.address().port}`))
// Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}
