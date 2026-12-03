// Node-modulene håndterer nettverk, filer og generering av eiernøkler. Saksrepositoryet utfører databasespørringene.
import { createServer as createHttpServer } from 'node:http'
import { createServer as createHttpsServer } from 'node:https'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readFile } from 'node:fs/promises'
import caseRepository, { supportAuthor } from './caseRepository.js'
import { caseStatuses } from '../src/caseStatuses.js'
import { casePriorities } from '../src/casePriorities.js'

// I produksjon leveres filene fra Vite-bygget.
const dist = resolve('dist')
// Filendelsen avgjør hvilke byggfiler som leveres og hvilken innholdstype nettleseren får.
const contentTypes = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png'
}

// Svarfunksjonen skriver HTTP-status og JSON-headere før den avslutter responsen med det
// serialiserte innholdet. Cache-Control gjør at saksdata hentes på nytt ved neste forespørsel.
function send(response, status, data) {
    // Statuskoden forteller klienten hvordan kallet gikk. JSON-innholdet gir resultatet eller feilmeldingen.
    response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    response.end(JSON.stringify(data))
}

// Funksjonen kaster en feil med statuskode og lesbar tekst. Den felles feilhåndteringen kan dermed
// sende et HTTP-svar selv om feilen oppstod flere steg inn i forespørselen.
function fail(status, message) {
    // handle leser status fra feilen og bruker den til å sende riktig HTTP-svar.
    throw Object.assign(new Error(message), { status })
}

// Funksjonen leser strømmen i deler og teller bytene før den bygger en ferdig tekst. Den
// returnerer et JavaScript-objekt som rutene kan hente felter fra.
async function readBody(request) {
    // Skrivende kall forventes å oppgi JSON som innholdstype. En annen type gir 415 før serveren
    // forsøker å lese og tolke innholdet.
    if (request.headers['content-type'] !== 'application/json') {
        fail(415, 'Forventet JSON.')
    }

    // Teller byte mens dataene kommer inn.
    const chunks = []
    let receivedBytes = 0
    const maxBodyBytes = 64 * 1024
    // Forespørselen leverer deler etter hvert som de kommer inn. Iteratoren lar serveren avbryte
    // lesingen ved størrelsesgrensen og fortsatt forsøke å sende et feilsvar.
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
        receivedBytes += chunk.length
        // Grensen gjelder den samlede størrelsen, uavhengig av hvor mange deler innholdet kom i.
        // Når summen passerer grensen, kastes en feil med status 413.
        if (receivedBytes > maxBodyBytes) {
            fail(413, 'Forespørselen er for stor.')
        }
        chunks.push(chunk)
    }

    // Gjør de mottatte bytene om til et JavaScript-objekt.
    // JSON.parse kan godta tall og lister. Sjekken etterpå krever et objekt med felter.
    let body
    // Tolking skjer etter at alle delene er lest. Buffer samler hele bytefølgen før den
    // dekodes som UTF-8, også når ett tegn går over grensen mellom to deler.
    try {
        body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    // JSON.parse kaster en feil når teksten ikke følger JSON-syntaksen. API-et oversetter dette
    // til en 400-melding som klienten kan vise.
    } catch {
        fail(400, 'Ugyldig JSON.')
    }
    // API-et forventer navngitte felter som title og description. null, lister og enkeltverdier
    // avvises selv om de er gyldig JSON.
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        fail(400, 'Ugyldig forespørsel.')
    }
    return body
}

// Valideringen brukes for tekst som skal lagres i en sak eller melding. Funksjonen returnerer den
// trimmede teksten når verdien oppfyller reglene.
function requiredText(value, limit) {
    // Sjekken av typen kommer først, slik at trim bare kalles på strenger. Tom eller for lang
    // tekst gir samme feilmelding om å fylle ut feltet innenfor grensen.
    if (typeof value !== 'string' || !value.trim() || value.length > limit) {
        fail(400, 'Fyll ut alle feltene innenfor angitt lengde.')
    }
    return value.trim()
}

// Denne funksjonen gir et boolsk svar som API-et bruker ved valg av rolle. Den vurderer adressen
// fra selve forbindelsen med reglene for gjeldende miljø.
function adminNetwork(request, dev) {
    // Fjern IPv6-prefikset fra IPv4-adresser. Utviklingsmodus krever både en miljøinnstilling og lokal adresse.
    const address = request.socket.remoteAddress?.replace(/^::ffff:/, '') ?? ''
    // I utvikling kreves miljøvalget og en lokal adresse samtidig. Tidlig retur gjør at
    // produksjonsreglene bare brukes utenfor utviklingsmodus.
    if (dev) return process.env.GRONNBANK_DEV_ADMIN === '1' && address === '127.0.0.1'
    // I produksjon må adressen først ligge på riktig nett før siste del sjekkes.
    const match = /^192\.168\.20\.(\d+)$/.exec(address)
    // match er null når adressen faller utenfor det forventede mønsteret. Da finnes ingen siste
    // adressegruppe å vurdere, og funksjonen returnerer false.
    if (!match) return false

    // Siste tall i IPv4-adressen må ligge innenfor intervallet som er satt av til brukerstøtte.
    const lastOctet = Number(match[1])
    return lastOctet >= 4 && lastOctet <= 14
}

// Funksjonen leser identifikatoren som knytter nettleseren til sakene. Ved oppretting kan den også
// lage en nøkkel og sende den tilbake gjennom informasjonskapselen.
function browserOwner(request, response, dev) {
    // Les eiernøkkelen hvis formatet stemmer. Kall uten svarobjekt kan bare slå opp eksisterende eierskap.
    const cookie = request.headers.cookie ?? ''
    const existing = /(?:^|;\s*)gronnbank_owner=(browser-[a-f0-9]{64})(?:;|$)/.exec(cookie)?.[1]
    // En eksisterende nøkkel kan brukes med én gang. Ved oppslag uten svarobjekt returneres null
    // om nøkkelen mangler, fordi kallet bare skal lese.
    if (existing || !response) return existing ?? null

    // Generer en tilfeldig nøkkel og sett en HttpOnly-informasjonskapsel. I produksjon sendes den over HTTPS.
    const owner = 'browser-' + randomBytes(32).toString('hex')
    // Utviklingsserveren kjører på lokal HTTP. Produksjonskapselen har Secure og sendes over HTTPS.
    const secure = dev ? '' : '; Secure'
    response.setHeader('Set-Cookie', `gronnbank_owner=${owner}; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000${secure}`)
    return owner
}

// PATCH kan sende en del av saksfeltene. Funksjonen bygger de fullstendige verdiene fra
// forespørselen og den lagrede saken før repositoryet skriver dem.
function updateCase(item, body) {
    // Statusendringer sender vanligvis bare status, så innsendernavnet beholdes hvis feltet mangler.
    // undefined betyr at feltet mangler fra PATCH. Et felt som er sendt inn, valideres før lagring.
    const requesterName = body.requesterName === undefined ? item.requesterName : requiredText(body.requesterName, 120)
    const title = body.title === undefined ? item.title : requiredText(body.title, 120)
    const description = body.description === undefined ? item.description : requiredText(body.description, 5000)
    const status = body.status === undefined ? item.status : body.status
    // Serveren sammenligner den endelige statusverdien med samme liste som brukes av
    // grensesnittet. En ukjent verdi avvises før saken skrives til databasen.
    if (!caseStatuses.includes(status)) fail(400, 'Ugyldig saksstatus.')
    // Administratorens PATCH kan endre bare prioriteten. Når feltet mangler,
    // beholdes den lagrede verdien, for eksempel ved et statusbytte.
    const priority = body.priority === undefined ? item.priority : body.priority
    if (!casePriorities.includes(priority)) {
        fail(400, 'Ugyldig prioritet.')
    }

    return caseRepository.updateCase(item.id, requesterName, title, description, status, priority)
}

// Ruten velges ut fra kombinasjonen av metode og sti. Tilgang og felter sjekkes på serveren før
// repositoryet gjør et oppslag eller en endring.
async function handleApi(request, response, path, dev) {
    const method = request.method
    // GET bruker stien til å velge hva som hentes. POST, PATCH og DELETE leser også forespørselens innhold.
    // Skrivende endepunkter krever JSON, også ved sletting.
    let body = {}
    // Disse metodene har innhold som serveren leser gjennom readBody. GET-rutene kan arbeide med
    // metode og sti uten å lese et JSON-objekt.
    if (['POST', 'PATCH', 'DELETE'].includes(method)) {
        body = await readBody(request)
    }

    // Administratorrettigheter følger kilden til TCP-forbindelsen.
    // Rollen avgjøres på serveren ved hvert kall, også når klienten allerede har hentet /api/access.
    const isAdmin = adminNetwork(request, dev)

    // Klienten henter rollen ved innlasting for å velge riktig overskrift og handlinger. Svaret
    // består av isAdmin, som kan være true eller false.
    if (method === 'GET' && path === '/api/access') {
        return send(response, 200, { isAdmin })
    }

    // Repositoryet får rollen og den eventuelle nettlesernøkkelen for å finne de synlige sakene.
    // Svaret inkluderer meldingene som hører til hver synlige sak.
    if (path === '/api/cases' && method === 'GET') {
        const owner = browserOwner(request)
        // Et vanlig listekall uten eiernøkkel gir en tom liste. Oppretting setter kapselen ved behov.
        const visibleCases = caseRepository.listCases(owner, isAdmin)
        return send(response, 200, visibleCases)
    }

    // Ruten bestemmer hvem som skal eie saken og validerer feltene. Det lagrede objektet sendes
    // med 201, slik at klienten kan vise den tildelte ID-en og standardstatusen.
    if (path === '/api/cases' && method === 'POST') {
        const owner = isAdmin ? supportAuthor : browserOwner(request, response, dev)
        // Navnet er et påkrevd saksfelt. Tilgang styres fortsatt av eiernøkkelen og rollen.
        const requesterName = requiredText(body.requesterName, 120)
        const title = requiredText(body.title, 120)
        const description = requiredText(body.description, 5000)
        const createdCase = caseRepository.createCase(owner, requesterName, title, description)
        return send(response, 201, createdCase)
    }

    // Leser saks-ID og eventuell meldingssti fra URL-en.
    const match = /^\/api\/cases\/(\d+)(\/messages)?$/.exec(path)
    // Ruter for enkeltsaker trenger en ID i stien og kan ha en meldingsdel. Hvis mønsteret ikke
    // passer, avslutter API-et med 404 før det gjør databaseoppslag.
    if (!match) fail(404, 'Endepunktet finnes ikke.')

    // Det første treffet er hele stien. De neste verdiene gir ID-en og en eventuell /messages-del.
    const [, caseId, messagePath] = match
    const sendingMessage = method === 'POST' && Boolean(messagePath)
    // Vanlige brukere kan sende meldinger til egne saker. Andre handlinger på enkeltsaker krever
    // brukerstøtterollen og avvises før saken hentes.
    if (!isAdmin && !sendingMessage) fail(403, 'Handlingen krever administratortilgang.')

    // Godta bare ID-er som JavaScript kan representere nøyaktig som heltall.
    const id = Number(caseId)
    // Verdien i URL-en må kunne brukes som en nøyaktig heltalls-ID i JavaScript. Urepresenterbare
    // ID-er behandles som en sak som ikke finnes.
    if (!Number.isSafeInteger(id)) fail(404, 'Saken finnes ikke.')

    // For en vanlig bruker er dette meldingsflyten. Serveren henter eiernøkkelen og sjekker at den
    // tilhører saken før den lagrer teksten.
    if (!isAdmin) {
        // Bruk samme svar for andres saker og saker som ikke finnes.
        const owner = browserOwner(request)
        // Manglende nøkkel og et mislykket eierskapsoppslag gir samme 404-svar. Dermed får
        // klienten samme resultat for en utilgjengelig sak og en manglende sak.
        if (!owner || !caseRepository.belongsToOwner(id, owner)) {
            fail(404, 'Saken finnes ikke.')
        }
        const message = requiredText(body.message, 5000)
        // Svaret inneholder den lagrede meldingen, slik at klienten kan oppdatere kortet direkte.
        const savedMessage = caseRepository.addMessage(id, owner, message)
        return send(response, 201, savedMessage)
    }

    // Slå opp saken før brukerstøtte kan endre den eller sende en melding.
    const currentCase = caseRepository.getCase(id)
    // Brukerstøtte trenger en eksisterende sak å arbeide på. Manglende rad avslutter ruten før
    // endring, melding eller sletting.
    if (!currentCase) {
        fail(404, 'Saken finnes ikke.')
    }

    // Brukerstøttens melding lagres med den faste avsenderen og den validerte teksten. API-et
    // sender den nye meldingen tilbake slik at klienten kan legge den inn i samtalen.
    if (sendingMessage) {
        const message = requiredText(body.message, 5000)
        const savedMessage = caseRepository.addMessage(id, supportAuthor, message)
        return send(response, 201, savedMessage)
    }
    // PATCH på saksstien oppdaterer oppgitte saksfelt. Sjekken av messagePath holder denne
    // handlingen adskilt fra stien for innsending av meldinger.
    if (method === 'PATCH' && !messagePath) {
        const updatedCase = updateCase(currentCase, body)
        return send(response, 200, updatedCase)
    }
    // DELETE på saksstien fjerner saken etter oppslaget over. Databasens fremmednøkkel sørger for
    // at tilhørende meldinger også slettes.
    if (method === 'DELETE' && !messagePath) {
        // Klienten trenger ingen saksdata etter sletting, men får et JSON-svar for å kunne fullføre handlingen.
        caseRepository.removeCase(id)
        return send(response, 200, null)
    }

    // Stien er kjent, men kombinasjonen av sti og HTTP-metode har ingen handling.
    fail(405, 'Metoden støttes ikke.')
}

// Dette er den felles inngangen for API-kall og produksjonens statiske filer. Feil som oppstår
// mens forespørselen behandles, samles i catch-blokken nederst.
export async function handle(request, response, dev = false) {
    try {
        // Be nettleseren respektere oppgitt innholdstype. URL-objektet skiller stien fra spørringsparametrene.
        response.setHeader('X-Content-Type-Options', 'nosniff')
        // Samme funksjon håndterer utviklingskall fra Vite og forespørsler på produksjonsserveren.
        const path = new URL(request.url, 'http://localhost').pathname
        // API-stier sendes til handleApi før reglene for statiske filer brukes. await gjør at en
        // asynkron feil fortsatt kan fanges her.
        if (path.startsWith('/api/')) return await handleApi(request, response, path, dev)
        // Vite leverer statiske filer når handle kalles i utvikling. Produksjonsserverens filgren
        // er beregnet på lesing med GET eller HEAD.
        if (dev || !['GET', 'HEAD'].includes(request.method)) fail(404, 'Siden finnes ikke.')

        // Tillater bare støttede filer som ligger i byggmappen.
        // Rotstien peker til index.html. Andre stier må peke til en støttet fil i byggmappen.
        const file = resolve(dist, '.' + (path === '/' ? '/index.html' : decodeURIComponent(path)))
        // Den ferdig oppløste stien må ligge i byggmappen og ha en filtype serveren kjenner. Først
        // da forsøker funksjonen å lese filen.
        if (!file.startsWith(dist + sep) || !contentTypes[extname(file)]) fail(404, 'Siden finnes ikke.')

        // Leser byggfilen asynkront slik at serveren kan behandle andre forespørsler.
        let data
        // Fillesingen kan feile etter at stien har bestått kontrollene. Den lokale catch-blokken
        // oversetter vanlige oppslagsfeil før resten går til den felles feilhåndteringen.
        try {
            data = await readFile(file)
        } catch (error) {
            // En fil som mangler, eller en sti som peker til en mappe, gir 404. Andre lesefeil
            // kastes videre slik at de håndteres som serverfeil.
            if (['ENOENT', 'EISDIR'].includes(error.code)) fail(404, 'Siden finnes ikke.')
            throw error
        }
        // HEAD får de samme responsheaderne som GET, uten filinnhold.
        response.writeHead(200, { 'Content-Type': contentTypes[extname(file)] })
        response.end(request.method === 'HEAD' ? undefined : data)
    } catch (error) {
        // Forventede API-feil har en status fra fail. Feil uten en slik status logges på serveren
        // og klienten får en generell 500-melding.
        if (!error.status) console.error(error)
        send(response, error.status || 500, error.status ? error.message : 'En serverfeil oppstod.')
    }
}

// Stien til startfilen sammenlignes med denne modulen. Ved direkte kjøring åpnes serverporten,
// mens en import fra Vite bare gjør funksjonen tilgjengelig.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    // Startargumentet velger utviklingsmodus. Miljøvariabler kan overstyre standardadresse og port.
    const dev = process.argv.includes('--dev')
    const host = process.env.GRONNBANK_HOST || (dev ? '127.0.0.1' : '192.168.20.3')
    const port = Number(process.env.GRONNBANK_PORT || (dev ? 3001 : 443))

    // I produksjon trenger HTTPS både en sertifikatfil og en nøkkelfil. Manglende miljøverdier
    // stopper oppstarten før serveren prøver å lese filene.
    if (!dev && (!process.env.GRONNBANK_TLS_KEY || !process.env.GRONNBANK_TLS_CERT)) {
        throw new Error('Angi GRONNBANK_TLS_KEY og GRONNBANK_TLS_CERT før produksjonsstart.')
    }

    // Starter vanlig HTTP for lokal utvikling og HTTPS i produksjon.
    const server = dev
        ? createHttpServer((request, response) => handle(request, response, true))
        : createHttpsServer({
            key: readFileSync(process.env.GRONNBANK_TLS_KEY),
            cert: readFileSync(process.env.GRONNBANK_TLS_CERT)
        }, handle)

    // Åpner serverporten og skriver adressen til terminalen.
    server.listen(port, host, () => console.log(`GrønnBank lytter på ${host}:${server.address().port}`))
}
