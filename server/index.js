// Importerer HTTP-varianten av createServer under et eget navn, slik at oppstarten kan velge mellom HTTP og HTTPS.
import { createServer as createHttpServer } from 'node:http'
// Importerer HTTPS-varianten under et eget navn.
import { createServer as createHttpsServer } from 'node:https'
// Importerer randomBytes fra Node for å lage den tilfeldige delen av nettleserens eiernøkkel.
import { randomBytes } from 'node:crypto'
// Importerer synkron fillesing.
import { readFileSync } from 'node:fs'
// Importerer verkt?y for ? h?ndtere filstier.
import { extname, resolve, sep } from 'node:path'
// Konverterer modulens file-URL til en filsti som kan sammenlignes med filen Node ble startet med.
import { fileURLToPath } from 'node:url'
// Importerer den asynkrone varianten av readFile for å kunne vente på byggfiler uten å blokkere andre forespørsler under lesingen.
import { readFile } from 'node:fs/promises'
// Standardimporten gir databaseoperasjonene.
import caseRepository, { supportAuthor } from './caseRepository.js'
// Henter statusene som saksvelgeren i React og API-valideringen deler.
import { caseStatuses } from '../src/caseStatuses.js'
// Henter prioritetene som brukes til validering her og visning og sortering i React.
import { casePriorities } from '../src/casePriorities.js'

// resolve gjør dist absolutt med prosessens arbeidsmappe som utgangspunkt.
const dist = resolve('dist')
// Nøklene er filendelser.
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
}

// Tar inn HTTP-svaret, statuskoden og en JavaScript-verdi som skal sendes som JSON.
function send(response, status, data) {
    // writeHead setter statuskoden og begge headerne.
    response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    // JSON.stringify serialiserer data til tekst.
    response.end(JSON.stringify(data))
}

// Samler oppretting av rutefeil med statuskode og melding på ett sted.
function fail(status, message) {
    // Kaster en feil med HTTP-status og feilmelding.
    throw Object.assign(new Error(message), { status })
}

// Merker funksjonen som async fordi den leser en forespørselsstrøm som kan levere deler over tid.
async function readBody(request) {
    // Sammenligner den oppgitte innholdstypen direkte med den forventede verdien.
    if (request.headers['content-type'] !== 'application/json') {
        // Kaster HTTP 415 for en innholdstype API-et ikke støtter.
        fail(415, 'Forventet JSON.')
    }

    // Oppretter en liste som samler de mottatte Buffer-delene fram til JSON skal leses.
    const chunks = []
    // Starter byteantallet på null.
    let receivedBytes = 0
    // Regner ut grensen på 65 536 byte ved å gange 64 med 1024.
    const maxBodyBytes = 64 * 1024
    // for await venter på hver del.
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
        // += legger lengden i byte fra denne delen til summen for hele forespørselen.
        receivedBytes += chunk.length
        // Sammenligner det samlede byteantallet med grensen, uavhengig av hvor mange deler klienten sendte.
        if (receivedBytes > maxBodyBytes) {
            // Avbryter lesingen med HTTP 413 før den for store delen legges i listen.
            fail(413, 'Forespørselen er for stor.')
        }
        // Lagrer delen først etter at størrelsen er kontrollert.
        chunks.push(chunk)
    }

    // Deklarerer variabelen utenfor try, slik at verdien som settes under parsingen også kan valideres etterpå.
    let body
    // Avgrenser håndteringen av feil som oppstår når bytesekvensen tolkes.
    try {
        // concat samler delene, toString dekoder UTF-8 og JSON.parse tolker teksten som en JavaScript-verdi.
        body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    // Fanger feil fra tolking.
    } catch {
        // Rapporterer ugyldig JSON med HTTP 400 og en melding klienten kan vise.
        fail(400, 'Ugyldig JSON.')
    }
    // Avviser falske verdier, verdier av en annen type enn object og arrayer, som JavaScript også regner som objekter.
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        // Kaster HTTP 400 dersom JSON-verdien ikke har objektformen rutene forventer.
        fail(400, 'Ugyldig forespørsel.')
    }
    // Gir det kontrollerte objektet tilbake til ruten som leser saksfeltene.
    return body
}

// Tar imot feltverdien og feltets øvre lengdegrense.
function requiredText(value, limit) {
    // Eller-uttrykket stopper ved første treff.
    if (typeof value !== 'string' || !value.trim() || value.length > limit) {
        // Gjenbruker samme HTTP 400-melding for feil type, blank tekst og for lang verdi.
        fail(400, 'Fyll ut alle feltene innenfor angitt lengde.')
    }
    // Returnerer teksten uten innledende og avsluttende blanktegn til koden som lagrer den.
    return value.trim()
}

// Tar inn forespørselen for å lese forbindelsen og dev for å velge miljøets tilgangsregel.
function adminNetwork(request, dev) {
    // Normaliserer klientens IP-adresse.
    const address = request.socket.remoteAddress?.replace(/^::ffff:/, '') ?? ''
    // I utvikling må både miljøvariabelen og den lokale IPv4-adressen stemme.
    if (dev) return process.env.GRONNBANK_DEV_ADMIN === '1' && address === '127.0.0.1'
    // exec sjekker hele adressen mot nettets prefiks og fanger siste tall i den første gruppen.
    const match = /^192\.168\.20\.(\d+)$/.exec(address)
    if (!match) return false

    // match[1] er den fangede tallteksten.
    const lastOctet = Number(match[1])
    // Begge de inklusive grensene må være oppfylt for at produksjonsregelen skal gi tilgang.
    return lastOctet >= 4 && lastOctet <= 14
}

// response er valgfri.
function browserOwner(request, response, dev) {
    // Leser Cookie-headeren.
    const cookie = request.headers.cookie ?? ''
    // Søker etter kapselnavnet ved en kapselgrense, fanger nettlesernøkkelen i riktig format og henter gruppen hvis exec fant den.
    const existing = /(?:^|;\s*)gronnbank_owner=(browser-[a-f0-9]{64})(?:;|$)/.exec(cookie)?.[1]
    // Gjenbruker nøkkelen hvis den finnes.
    if (existing || !response) return existing ?? null

    // Lager en nettlesern?kkel fra 32 tilfeldige byte.
    const owner = 'browser-' + randomBytes(32).toString('hex')
    // Det ternære uttrykket legger til Secure i produksjon og lar lokal HTTP bruke en tom streng.
    const secure = dev ? '' : '; Secure'
    // Sender nøkkelen med Path for hele nettstedet, HttpOnly for å skjule den fra JavaScript, SameSite=Strict og ett års levetid.
    response.setHeader('Set-Cookie', `gronnbank_owner=${owner}; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000${secure}`)
    // Returnerer den nyskapte eiernøkkelen slik at opprettingsruten kan bruke den i samme forespørsel.
    return owner
}

// Tar den lagrede saken og feltene i PATCH-kallet for å bygge en full oppdatering.
function updateCase(item, body) {
    // Ved undefined brukes lagret navn.
    const requesterName = body.requesterName === undefined ? item.requesterName : requiredText(body.requesterName, 120)
    // Beholder lagret tittel ved utelatelse og kjører samme tekstkontroll på en innsendt tittel.
    const title = body.title === undefined ? item.title : requiredText(body.title, 120)
    // Beholder lagret beskrivelse ved utelatelse.
    const description = body.description === undefined ? item.description : requiredText(body.description, 5000)
    // Velger verdien fra forespørselen hvis status er oppgitt, ellers verdien som ligger i saken.
    const status = body.status === undefined ? item.status : body.status
    // includes slår opp den endelige statusen i den delte listen.
    if (!caseStatuses.includes(status)) fail(400, 'Ugyldig saksstatus.')
    // Velger innsendt prioritet når den finnes og beholder lagret prioritet ved undefined.
    const priority = body.priority === undefined ? item.priority : body.priority
    // includes krever at prioriteten er en av verdiene i den delte listen.
    if (!casePriorities.includes(priority)) {
        // Kaster HTTP 400 før repositoryet får en prioritet som ikke kan vises konsistent i grensesnittet.
        fail(400, 'Ugyldig prioritet.')
    }

    // Sender ID og de fullstendige feltverdiene til SQLite-laget og returnerer den oppdaterte saken.
    return caseRepository.updateCase(item.id, requesterName, title, description, status, priority)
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
    }

    // Avgj?r om foresp?rselen har administratortilgang.
    const isAdmin = adminNetwork(request, dev)

    // Treffer tilgangsruten bare når metoden er GET og stien er /api/access.
    if (method === 'GET' && path === '/api/access') {
        // Sender HTTP 200 og et objekt med isAdmin, som React bruker til å velge visning.
        return send(response, 200, { isAdmin })
    }

    // Treffer listeruten når klienten henter /api/cases med GET.
    if (path === '/api/cases' && method === 'GET') {
        // Leser eksisterende nettlesereier uten å opprette en kapsel ved dette oppslaget.
        const owner = browserOwner(request)
        // Ber repositoryet velge saker og meldinger etter rollen og den eventuelle nettlesereieren.
        const visibleCases = caseRepository.listCases(owner, isAdmin)
        // Skriver den synlige sakslisten som JSON med HTTP 200 og avslutter ruten.
        return send(response, 200, visibleCases)
    }

    // Treffer oppretting når klienten sender POST til /api/cases.
    if (path === '/api/cases' && method === 'POST') {
        // Bruker den faste støttekontoen for administrator.
        const owner = isAdmin ? supportAuthor : browserOwner(request, response, dev)
        // Krever et navn som kan lagres og vises i saken, med en grense på 120 tegn.
        const requesterName = requiredText(body.requesterName, 120)
        // Krever en utfylt tittel med samme grense på 120 tegn.
        const title = requiredText(body.title, 120)
        // Validerer beskrivelsen med den større grensen på 5000 tegn.
        const description = requiredText(body.description, 5000)
        // Oppretter databaseraden med eier og validerte felter og mottar saken med ID og standardverdier.
        const createdCase = caseRepository.createCase(owner, requesterName, title, description)
        // HTTP 201 viser at en sak ble opprettet.
        return send(response, 201, createdCase)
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
    // Et sikkert heltall kan representeres nøyaktig som Number.
    if (!Number.isSafeInteger(id)) fail(404, 'Saken finnes ikke.')

    // Det som gjenstår for vanlige brukere er et kall om å sende melding til en sak.
    if (!isAdmin) {
        // Henter nøkkelen fra kapselen uten å lage en ny dersom den mangler.
        const owner = browserOwner(request)
        // Kortslutter hvis nøkkelen mangler.
        if (!owner || !caseRepository.belongsToOwner(id, owner)) {
            // Bruker samme HTTP 404-melding om saken mangler eller brukeren ikke eier den.
            fail(404, 'Saken finnes ikke.')
        }
        // Validerer at meldingen inneholder tekst innenfor grensen på 5000 tegn.
        const message = requiredText(body.message, 5000)
        // Lagrer meldingen med saks-ID og den verifiserte eieren som avsender.
        const savedMessage = caseRepository.addMessage(id, owner, message)
        // Sender HTTP 201 med den nye meldingen, blant annet ID og tidspunkt fra SQLite.
        return send(response, 201, savedMessage)
    }

    // Leser saken som administrator ber om, med de lagrede feltene som en eventuell PATCH kan gjenbruke.
    const currentCase = caseRepository.getCase(id)
    // Et resultat uten saksrad betyr at forespørselen ikke kan fortsette.
    if (!currentCase) {
        // Kaster HTTP 404 før en melding, oppdatering eller sletting forsøkes på en ukjent sak.
        fail(404, 'Saken finnes ikke.')
    }

    // Denne grenen håndterer administratorens POST til meldingsruten.
    if (sendingMessage) {
        // Kjører samme validering av meldingsfeltet som for sakseiere.
        const message = requiredText(body.message, 5000)
        // Lagrer meldingen med brukerstøttens faste avsenderidentitet.
        const savedMessage = caseRepository.addMessage(id, supportAuthor, message)
        // Returnerer HTTP 201 med den lagrede meldingen til klienten.
        return send(response, 201, savedMessage)
    }
    // Krever PATCH på selve saken.
    if (method === 'PATCH' && !messagePath) {
        // Fyller ut og validerer endringene mot saken som ble hentet, før oppdateringen sendes til SQLite.
        const updatedCase = updateCase(currentCase, body)
        // Returnerer de oppdaterte saksfeltene som JSON, slik at React kan flette dem inn i sitt kort.
        return send(response, 200, updatedCase)
    }
    // Krever DELETE på selve saken, med samme skille mot meldingsstien som PATCH.
    if (method === 'DELETE' && !messagePath) {
        // Sletter raden ved ID.
        caseRepository.removeCase(id)
        // Svarer med HTTP 200 og JSON-verdien null fordi det ikke lenger finnes en sak å returnere.
        return send(response, 200, null)
    }

    // Ruten er gjenkjent, men ingen gren håndterer den oppgitte HTTP-metoden der.
    fail(405, 'Metoden støttes ikke.')
}

// Eksporterer inngangen som både den selvstendige serveren og Vites mellomvare kaller.
export async function handle(request, response, dev = false) {
    // Legger API-ruting og filservering under samme feilhåndtering.
    try {
        // Ber nettleseren følge den oppgitte innholdstypen gjennom nosniff.
        response.setHeader('X-Content-Type-Options', 'nosniff')
        // Tolker den relative URL-en med en base og bruker bare pathname, uten spørringsparametere.
        const path = new URL(request.url, 'http://localhost').pathname
        // Sender API-stier videre til handleApi.
        if (path.startsWith('/api/')) return await handleApi(request, response, path, dev)
        // Vite tar hånd om byggfiler i utvikling.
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
            // ENOENT betyr manglende sti og EISDIR betyr at stien er en mappe.
            if (['ENOENT', 'EISDIR'].includes(error.code)) fail(404, 'Siden finnes ikke.')
            // Sender andre filfeil videre til den ytre feilhåndteringen.
            throw error
        }
        // Setter HTTP 200 og henter riktig innholdstype ved å slå opp filendelsen.
        response.writeHead(200, { 'Content-Type': contentTypes[extname(file)] })
        // HEAD avslutter uten svarinnhold.
        response.end(request.method === 'HEAD' ? undefined : data)
    // Samler feil fra API-ruting, statisk innhold og validering i én responsgren.
    } catch (error) {
        // Logger uventede feil på serveren når de ikke har en status gitt av fail.
        if (!error.status) console.error(error)
        // Bruker oppgitt status og melding for kjente feil.
        send(response, error.status || 500, error.status ? error.message : 'En serverfeil oppstod.')
    }
}

// Starter en lytter bare når filstien fra kommandolinjen peker på denne modulen.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    // Sjekker om kommandolinjen inneholder flagget --dev.
    const dev = process.argv.includes('--dev')
    // Bruker vertsadresse fra miljøet når den er satt, ellers standardadressen for det valgte miljøet.
    const host = process.env.GRONNBANK_HOST || (dev ? '127.0.0.1' : '192.168.20.3')
    // Velger port fra miljøet eller standardporten og konverterer resultatet til et tall.
    const port = Number(process.env.GRONNBANK_PORT || (dev ? 3001 : 443))

    // Bare produksjon krever både TLS-nøkkel og sertifikat.
    if (!dev && (!process.env.GRONNBANK_TLS_KEY || !process.env.GRONNBANK_TLS_CERT)) {
        // Kaster en oppstartsfeil som navngir de to påkrevde innstillingene.
        throw new Error('Angi GRONNBANK_TLS_KEY og GRONNBANK_TLS_CERT før produksjonsstart.')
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
        }, handle)

    // Begynner å lytte på valgt vert og port.
    server.listen(port, host, () => console.log(`GrønnBank lytter på ${host}:${server.address().port}`))
}
