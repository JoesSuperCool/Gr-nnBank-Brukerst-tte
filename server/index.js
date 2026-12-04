// Importerer HTTP-varianten av createServer under et eget navn, slik at oppstarten kan velge mellom HTTP og HTTPS.
import { createServer as createHttpServer } from 'node:http'
// Importerer HTTPS-varianten under et eget navn. Den tar imot TLS-nøkkel og sertifikat ved produksjonsstart.
import { createServer as createHttpsServer } from 'node:https'
// Importerer randomBytes fra Node for å lage den tilfeldige delen av nettleserens eiernøkkel.
import { randomBytes } from 'node:crypto'
// Importerer synkron fillesing. Oppstarten trenger nøkkelen og sertifikatet før HTTPS-serveren kan lytte.
import { readFileSync } from 'node:fs'
// extname leser filendelsen, resolve bygger en absolutt filsti og sep er operativsystemets mappeskilletegn.
import { extname, resolve, sep } from 'node:path'
// Konverterer modulens file-URL til en filsti som kan sammenlignes med filen Node ble startet med.
import { fileURLToPath } from 'node:url'
// Importerer den asynkrone varianten av readFile for å kunne vente på byggfiler uten å blokkere andre forespørsler under lesingen.
import { readFile } from 'node:fs/promises'
// Standardimporten gir databaseoperasjonene. Den navngitte importen gir den faste identiteten som brukes for brukerstøtte.
import caseRepository, { supportAuthor } from './caseRepository.js'
// Henter statusene som saksvelgeren i React og API-valideringen deler.
import { caseStatuses } from '../src/caseStatuses.js'
// Henter prioritetene som brukes til validering her og visning og sortering i React.
import { casePriorities } from '../src/casePriorities.js'

// resolve gjør dist absolutt med prosessens arbeidsmappe som utgangspunkt.
const dist = resolve('dist')
// Nøklene er filendelser. Verdiene brukes som Content-Type når handle leverer en byggfil.
const contentTypes = {
    // HTML sendes som tekstdokument med UTF-8, slik at blant annet norske tegn dekodes riktig.
    '.html': 'text/html; charset=utf-8',
    // JavaScript-bygget får en JavaScript-innholdstype og UTF-8.
    '.js': 'text/javascript; charset=utf-8',
    // CSS sendes som stilark med UTF-8-koding.
    '.css': 'text/css; charset=utf-8',
    // SVG har en egen bildeinnholdstype for XML-basert vektorgrafikk.
    '.svg': 'image/svg+xml',
    // PNG sendes som pikselbilde med PNG-innholdstype.
    '.png': 'image/png'
// Avslutter blokken eller objektet som ble åpnet på dette nivået.
}

// Tar inn HTTP-svaret, statuskoden og en JavaScript-verdi som skal sendes som JSON.
function send(response, status, data) {
    // writeHead setter statuskoden og begge headerne. no-store ber klienten om å unngå å lagre svaret i HTTP-cache.
    response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    // JSON.stringify serialiserer data til tekst. end skriver teksten og avslutter svaret.
    response.end(JSON.stringify(data))
// Avslutter funksjonen send.
}

// Samler oppretting av rutefeil med statuskode og melding på ett sted.
function fail(status, message) {
    // new Error lagrer meldingen, Object.assign legger til status-egenskapen og throw avbryter kallet fram til en catch.
    throw Object.assign(new Error(message), { status })
// Avslutter funksjonen fail.
}

// Merker funksjonen som async fordi den leser en forespørselsstrøm som kan levere deler over tid.
async function readBody(request) {
    // Sammenligner den oppgitte innholdstypen direkte med den forventede verdien.
    if (request.headers['content-type'] !== 'application/json') {
        // Kaster HTTP 415 for en innholdstype API-et ikke støtter.
        fail(415, 'Forventet JSON.')
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    }

    // Oppretter en liste som samler de mottatte Buffer-delene fram til JSON skal leses.
    const chunks = []
    // Starter byteantallet på null. let lar telleren oppdateres for hver del.
    let receivedBytes = 0
    // Regner ut grensen på 65 536 byte ved å gange 64 med 1024.
    const maxBodyBytes = 64 * 1024
    // for await venter på hver del. destroyOnReturn false lar serveren forsøke å svare selv om lesingen avbrytes.
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
        // += legger lengden i byte fra denne delen til summen for hele forespørselen.
        receivedBytes += chunk.length
        // Sammenligner det samlede byteantallet med grensen, uavhengig av hvor mange deler klienten sendte.
        if (receivedBytes > maxBodyBytes) {
            // Avbryter lesingen med HTTP 413 før den for store delen legges i listen.
            fail(413, 'Forespørselen er for stor.')
        // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
        }
        // Lagrer delen først etter at størrelsen er kontrollert.
        chunks.push(chunk)
    // Avslutter løkkekroppen. Neste del behandles i samme løkke når den mottas.
    }

    // Deklarerer variabelen utenfor try, slik at verdien som settes under parsingen også kan valideres etterpå.
    let body
    // Avgrenser håndteringen av feil som oppstår når bytesekvensen tolkes.
    try {
        // concat samler delene, toString dekoder UTF-8 og JSON.parse tolker teksten som en JavaScript-verdi.
        body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    // Fanger feil fra tolking. Feilobjektet trengs ikke for å sende den felles meldingen.
    } catch {
        // Rapporterer ugyldig JSON med HTTP 400 og en melding klienten kan vise.
        fail(400, 'Ugyldig JSON.')
    // Avslutter håndteringen av feilen.
    }
    // Avviser falske verdier, verdier av en annen type enn object og arrayer, som JavaScript også regner som objekter.
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        // Kaster HTTP 400 dersom JSON-verdien ikke har objektformen rutene forventer.
        fail(400, 'Ugyldig forespørsel.')
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    }
    // Gir det kontrollerte objektet tilbake til ruten som leser saksfeltene.
    return body
// Avslutter funksjonen readBody.
}

// Tar imot feltverdien og feltets øvre lengdegrense.
function requiredText(value, limit) {
    // Eller-uttrykket stopper ved første treff. Dermed kalles trim bare for strenger. Grensen sjekkes på den innsendte strengen.
    if (typeof value !== 'string' || !value.trim() || value.length > limit) {
        // Gjenbruker samme HTTP 400-melding for feil type, blank tekst og for lang verdi.
        fail(400, 'Fyll ut alle feltene innenfor angitt lengde.')
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    }
    // Returnerer teksten uten innledende og avsluttende blanktegn til koden som lagrer den.
    return value.trim()
// Avslutter funksjonen requiredText.
}

// Tar inn forespørselen for å lese forbindelsen og dev for å velge miljøets tilgangsregel.
function adminNetwork(request, dev) {
    // Leser socket-adressen hvis den finnes, fjerner et innledende IPv4-i-IPv6-prefiks og bruker tom streng ved manglende adresse.
    const address = request.socket.remoteAddress?.replace(/^::ffff:/, '') ?? ''
    // I utvikling må både miljøvariabelen og den lokale IPv4-adressen stemme. return gjør at de neste sjekkene hoppes over.
    if (dev) return process.env.GRONNBANK_DEV_ADMIN === '1' && address === '127.0.0.1'
    // exec sjekker hele adressen mot nettets prefiks og fanger siste tall i den første gruppen.
    const match = /^192\.168\.20\.(\d+)$/.exec(address)
    // Avslutter med false dersom det regulære uttrykket ikke traff.
    if (!match) return false

    // match[1] er den fangede tallteksten. Number gjør den om til et tall for intervallsjekken.
    const lastOctet = Number(match[1])
    // Begge de inklusive grensene må være oppfylt for at produksjonsregelen skal gi tilgang.
    return lastOctet >= 4 && lastOctet <= 14
// Avslutter funksjonen adminNetwork.
}

// response er valgfri. Opprettingsruten sender den inn når funksjonen kan trenge å sette en informasjonskapsel.
function browserOwner(request, response, dev) {
    // Leser Cookie-headeren. ?? gir den tomme strengen hvis headeren mangler.
    const cookie = request.headers.cookie ?? ''
    // Søker etter kapselnavnet ved en kapselgrense, fanger nettlesernøkkelen i riktig format og henter gruppen hvis exec fant den.
    const existing = /(?:^|;\s*)gronnbank_owner=(browser-[a-f0-9]{64})(?:;|$)/.exec(cookie)?.[1]
    // Gjenbruker nøkkelen hvis den finnes. Ved et rent oppslag uten response faller resultatet tilbake til null.
    if (existing || !response) return existing ?? null

    // Henter 32 tilfeldige byte, skriver dem som 64 heksadesimale tegn og legger til prefikset databasen kjenner igjen.
    const owner = 'browser-' + randomBytes(32).toString('hex')
    // Det ternære uttrykket legger til Secure i produksjon og lar lokal HTTP bruke en tom streng.
    const secure = dev ? '' : '; Secure'
    // Sender nøkkelen med Path for hele nettstedet, HttpOnly for å skjule den fra JavaScript, SameSite=Strict og ett års levetid.
    response.setHeader('Set-Cookie', `gronnbank_owner=${owner}; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000${secure}`)
    // Returnerer den nyskapte eiernøkkelen slik at opprettingsruten kan bruke den i samme forespørsel.
    return owner
// Avslutter funksjonen browserOwner.
}

// Tar den lagrede saken og feltene i PATCH-kallet for å bygge en full oppdatering.
function updateCase(item, body) {
    // Ved undefined brukes lagret navn. Ellers kreves en tekstverdi med maks 120 tegn og blanktegn i endene fjernes.
    const requesterName = body.requesterName === undefined ? item.requesterName : requiredText(body.requesterName, 120)
    // Beholder lagret tittel ved utelatelse og kjører samme tekstkontroll på en innsendt tittel.
    const title = body.title === undefined ? item.title : requiredText(body.title, 120)
    // Beholder lagret beskrivelse ved utelatelse. En innsendt beskrivelse sjekkes med en grense på 5000 tegn.
    const description = body.description === undefined ? item.description : requiredText(body.description, 5000)
    // Velger verdien fra forespørselen hvis status er oppgitt, ellers verdien som ligger i saken.
    const status = body.status === undefined ? item.status : body.status
    // includes slår opp den endelige statusen i den delte listen. Manglende treff gir HTTP 400.
    if (!caseStatuses.includes(status)) fail(400, 'Ugyldig saksstatus.')
    // Velger innsendt prioritet når den finnes og beholder lagret prioritet ved undefined.
    const priority = body.priority === undefined ? item.priority : body.priority
    // includes krever at prioriteten er en av verdiene i den delte listen.
    if (!casePriorities.includes(priority)) {
        // Kaster HTTP 400 før repositoryet får en prioritet som ikke kan vises konsistent i grensesnittet.
        fail(400, 'Ugyldig prioritet.')
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    }

    // Sender ID og de fullstendige feltverdiene til SQLite-laget og returnerer den oppdaterte saken.
    return caseRepository.updateCase(item.id, requesterName, title, description, status, priority)
// Avslutter funksjonen updateCase.
}

// Behandler et API-kall asynkront med HTTP-objektene, den ferdig utledede stien og miljøvalget.
async function handleApi(request, response, path, dev) {
    // Leser HTTP-metoden én gang og bruker den i alle rutesjekkene nedenfor.
    const method = request.method
    // Starter med et tomt objekt for kall som ikke trenger innhold fra klienten.
    let body = {}
    // includes slår opp metoden i listen over skrivende kall som forventer JSON.
    if (['POST', 'PATCH', 'DELETE'].includes(method)) {
        // Venter til readBody har lest og validert JSON før tilgangskontroll og ruting fortsetter.
        body = await readBody(request)
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    }

    // Beregner rollen fra forbindelsen for dette kallet, samme regel som svaret fra tilgangsendepunktet bruker.
    const isAdmin = adminNetwork(request, dev)

    // Treffer tilgangsruten bare når metoden er GET og stien er /api/access.
    if (method === 'GET' && path === '/api/access') {
        // Sender HTTP 200 og et objekt med isAdmin, som React bruker til å velge visning.
        return send(response, 200, { isAdmin })
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    }

    // Treffer listeruten når klienten henter /api/cases med GET.
    if (path === '/api/cases' && method === 'GET') {
        // Leser eksisterende nettlesereier uten å opprette en kapsel ved dette oppslaget.
        const owner = browserOwner(request)
        // Ber repositoryet velge saker og meldinger etter rollen og den eventuelle nettlesereieren.
        const visibleCases = caseRepository.listCases(owner, isAdmin)
        // Skriver den synlige sakslisten som JSON med HTTP 200 og avslutter ruten.
        return send(response, 200, visibleCases)
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    }

    // Treffer oppretting når klienten sender POST til /api/cases.
    if (path === '/api/cases' && method === 'POST') {
        // Bruker den faste støttekontoen for administrator. For andre hentes eller opprettes nettleserens eiernøkkel.
        const owner = isAdmin ? supportAuthor : browserOwner(request, response, dev)
        // Krever et navn som kan lagres og vises i saken, med en grense på 120 tegn.
        const requesterName = requiredText(body.requesterName, 120)
        // Krever en utfylt tittel med samme grense på 120 tegn.
        const title = requiredText(body.title, 120)
        // Validerer beskrivelsen med den større grensen på 5000 tegn.
        const description = requiredText(body.description, 5000)
        // Oppretter databaseraden med eier og validerte felter og mottar saken med ID og standardverdier.
        const createdCase = caseRepository.createCase(owner, requesterName, title, description)
        // HTTP 201 viser at en sak ble opprettet. Svaret inneholder saken klienten kan legge inn i listen.
        return send(response, 201, createdCase)
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    }

    // Leser en numerisk saks-ID og eventuelt meldingsendelsen fra hele stien med to grupper i uttrykket.
    const match = /^\/api\/cases\/(\d+)(\/messages)?$/.exec(path)
    // Kaster HTTP 404 dersom stien verken er en kjent samlingsrute eller matcher en enkeltsak.
    if (!match) fail(404, 'Endepunktet finnes ikke.')

    // Hopper over hele treffet i posisjon null og gir de to fangstgruppene navn.
    const [, caseId, messagePath] = match
    // Marker meldingsoppretting bare når POST kombineres med den valgfrie meldingsendelsen.
    const sendingMessage = method === 'POST' && Boolean(messagePath)
    // Når både administratorrollen og meldingsruten mangler, avsluttes kallet med HTTP 403.
    if (!isAdmin && !sendingMessage) fail(403, 'Handlingen krever administratortilgang.')

    // Number konverterer ID-gruppen fra URL-tekst til tallet som repositoryet forventer.
    const id = Number(caseId)
    // Et sikkert heltall kan representeres nøyaktig som Number. En ID utenfor det området avvises.
    if (!Number.isSafeInteger(id)) fail(404, 'Saken finnes ikke.')

    // Det som gjenstår for vanlige brukere er et kall om å sende melding til en sak.
    if (!isAdmin) {
        // Henter nøkkelen fra kapselen uten å lage en ny dersom den mangler.
        const owner = browserOwner(request)
        // Kortslutter hvis nøkkelen mangler. Ellers sjekker repositoryet at både ID og eier passer på samme rad.
        if (!owner || !caseRepository.belongsToOwner(id, owner)) {
            // Bruker samme HTTP 404-melding om saken mangler eller brukeren ikke eier den.
            fail(404, 'Saken finnes ikke.')
        // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
        }
        // Validerer at meldingen inneholder tekst innenfor grensen på 5000 tegn.
        const message = requiredText(body.message, 5000)
        // Lagrer meldingen med saks-ID og den verifiserte eieren som avsender.
        const savedMessage = caseRepository.addMessage(id, owner, message)
        // Sender HTTP 201 med den nye meldingen, blant annet ID og tidspunkt fra SQLite.
        return send(response, 201, savedMessage)
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    }

    // Leser saken som administrator ber om, med de lagrede feltene som en eventuell PATCH kan gjenbruke.
    const currentCase = caseRepository.getCase(id)
    // Et resultat uten saksrad betyr at forespørselen ikke kan fortsette.
    if (!currentCase) {
        // Kaster HTTP 404 før en melding, oppdatering eller sletting forsøkes på en ukjent sak.
        fail(404, 'Saken finnes ikke.')
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    }

    // Denne grenen håndterer administratorens POST til meldingsruten.
    if (sendingMessage) {
        // Kjører samme validering av meldingsfeltet som for sakseiere.
        const message = requiredText(body.message, 5000)
        // Lagrer meldingen med brukerstøttens faste avsenderidentitet.
        const savedMessage = caseRepository.addMessage(id, supportAuthor, message)
        // Returnerer HTTP 201 med den lagrede meldingen til klienten.
        return send(response, 201, savedMessage)
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    }
    // Krever PATCH på selve saken. Meldingsstien hører til en egen handling.
    if (method === 'PATCH' && !messagePath) {
        // Fyller ut og validerer endringene mot saken som ble hentet, før oppdateringen sendes til SQLite.
        const updatedCase = updateCase(currentCase, body)
        // Returnerer de oppdaterte saksfeltene som JSON, slik at React kan flette dem inn i sitt kort.
        return send(response, 200, updatedCase)
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    }
    // Krever DELETE på selve saken, med samme skille mot meldingsstien som PATCH.
    if (method === 'DELETE' && !messagePath) {
        // Sletter raden ved ID. SQLite fjerner tilhørende meldinger via fremmednøkkelregelen.
        caseRepository.removeCase(id)
        // Svarer med HTTP 200 og JSON-verdien null fordi det ikke lenger finnes en sak å returnere.
        return send(response, 200, null)
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    }

    // Ruten er gjenkjent, men ingen gren håndterer den oppgitte HTTP-metoden der.
    fail(405, 'Metoden støttes ikke.')
// Avslutter funksjonen handleApi.
}

// Eksporterer inngangen som både den selvstendige serveren og Vites mellomvare kaller. dev er false som standard.
export async function handle(request, response, dev = false) {
    // Legger API-ruting og filservering under samme feilhåndtering.
    try {
        // Ber nettleseren følge den oppgitte innholdstypen gjennom nosniff.
        response.setHeader('X-Content-Type-Options', 'nosniff')
        // Tolker den relative URL-en med en base og bruker bare pathname, uten spørringsparametere.
        const path = new URL(request.url, 'http://localhost').pathname
        // Sender API-stier videre til handleApi. await lar avviste løfter fra API-et fanges av catch nedenfor.
        if (path.startsWith('/api/')) return await handleApi(request, response, path, dev)
        // Vite tar hånd om byggfiler i utvikling. Den selvstendige filserveringen godtar GET og HEAD.
        if (dev || !['GET', 'HEAD'].includes(request.method)) fail(404, 'Siden finnes ikke.')

        // Oversetter rotstien til index.html, dekoder andre stier og løser dem relativt til den absolutte dist-mappen.
        const file = resolve(dist, '.' + (path === '/' ? '/index.html' : decodeURIComponent(path)))
        // Krever at den løste stien begynner med dist og et mappeskille, og at filendelsen finnes i innholdstypekartet.
        if (!file.startsWith(dist + sep) || !contentTypes[extname(file)]) fail(404, 'Siden finnes ikke.')

        // Deklarerer data utenfor den indre try-blokken, slik at bytesekvensen kan sendes etter lesingen.
        let data
        // Avgrenser behandling av kjente feil fra selve fillesingen.
        try {
            // Venter asynkront på innholdet i den valgte filen.
            data = await readFile(file)
        // Fanger feilen fra readFile for å skille manglende fil fra andre serverfeil.
        } catch (error) {
            // ENOENT betyr manglende sti og EISDIR betyr at stien er en mappe. Begge gir HTTP 404.
            if (['ENOENT', 'EISDIR'].includes(error.code)) fail(404, 'Siden finnes ikke.')
            // Sender andre filfeil videre til den ytre feilhåndteringen.
            throw error
        // Avslutter håndteringen av feilen.
        }
        // Setter HTTP 200 og henter riktig innholdstype ved å slå opp filendelsen.
        response.writeHead(200, { 'Content-Type': contentTypes[extname(file)] })
        // HEAD avslutter uten svarinnhold. GET får filens bytesekvens.
        response.end(request.method === 'HEAD' ? undefined : data)
    // Samler feil fra API-ruting, statisk innhold og validering i én responsgren.
    } catch (error) {
        // Logger uventede feil på serveren når de ikke har en status gitt av fail.
        if (!error.status) console.error(error)
        // Bruker oppgitt status og melding for kjente feil. Andre feil får HTTP 500 med en generell JSON-melding.
        send(response, error.status || 500, error.status ? error.message : 'En serverfeil oppstod.')
    // Avslutter håndteringen av feilen.
    }
// Avslutter funksjonen handle.
}

// Starter en lytter bare når filstien fra kommandolinjen peker på denne modulen. En import kjører bare oppsettet.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    // Sjekker om kommandolinjen inneholder flagget --dev.
    const dev = process.argv.includes('--dev')
    // Bruker vertsadresse fra miljøet når den er satt, ellers standardadressen for det valgte miljøet.
    const host = process.env.GRONNBANK_HOST || (dev ? '127.0.0.1' : '192.168.20.3')
    // Velger port fra miljøet eller standardporten og konverterer resultatet til et tall.
    const port = Number(process.env.GRONNBANK_PORT || (dev ? 3001 : 443))

    // Bare produksjon krever både TLS-nøkkel og sertifikat. Én manglende miljøvariabel stopper oppstarten.
    if (!dev && (!process.env.GRONNBANK_TLS_KEY || !process.env.GRONNBANK_TLS_CERT)) {
        // Kaster en oppstartsfeil som navngir de to påkrevde innstillingene.
        throw new Error('Angi GRONNBANK_TLS_KEY og GRONNBANK_TLS_CERT før produksjonsstart.')
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    }

    // Begynner et ternært valg mellom en lokal HTTP-server og en HTTPS-server.
    const server = dev
        // Oppretter utviklingsserveren og sender true til handle ved hver forespørsel.
        ? createHttpServer((request, response) => handle(request, response, true))
        // Oppretter produksjonsserveren med et objekt som inneholder TLS-innstillingene.
        : createHttpsServer({
            // Leser privatnøkkelen synkront fra filstien angitt av miljøvariabelen.
            key: readFileSync(process.env.GRONNBANK_TLS_KEY),
            // Leser TLS-sertifikatet synkront fra den andre angitte filstien.
            cert: readFileSync(process.env.GRONNBANK_TLS_CERT)
        // Avslutter TLS-objektet og sender handle som forespørselsfunksjon med standardverdien false for dev.
        }, handle)

    // Begynner å lytte på valgt vert og port. Callbacken skriver porten som faktisk ble bundet.
    server.listen(port, host, () => console.log(`GrønnBank lytter på ${host}:${server.address().port}`))
// Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
}
