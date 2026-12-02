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

// I produksjon leveres filene fra Vite-bygget.
const dist = resolve('dist')
// Filendelsen avgjør hvilke byggfiler som leveres og hvilken innholdstype nettleseren får.
const contentTypes = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png'
}

// Sender JSON og hindrer mellomlagring av API-svar.
function send(response, status, data) {
    response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    response.end(JSON.stringify(data))
}

// Avbryter forespørselen med en HTTP-status og en forklaring.
function fail(status, message) {
    throw Object.assign(new Error(message), { status })
}

// Sjekker at innholdet er et JSON-objekt og begrenser størrelsen.
async function readBody(request) {
    // Skrivende API-kall må oppgi JSON som innholdstype før serveren leser dataene.
    if (request.headers['content-type'] !== 'application/json') {
        fail(415, 'Forventet JSON.')
    }

    // Teller byte mens dataene kommer inn.
    const chunks = []
    let bytes = 0
    // Les én del av forespørselen om gangen. Iteratoren lar serveren sende et feilsvar hvis grensen overskrides.
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
        bytes += chunk.length
        if (bytes > 64 * 1024) {
            fail(413, 'Forespørselen er for stor.')
        }
        chunks.push(chunk)
    }

    // Gjør de mottatte bytene om til et JavaScript-objekt.
    let body
    try {
        body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    } catch {
        fail(400, 'Ugyldig JSON.')
    }
    // Et JSON-objekt gir API-et navngitte felter som tittel og beskrivelse.
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        fail(400, 'Ugyldig forespørsel.')
    }
    return body
}

// Sjekker at et tekstfelt er utfylt og innenfor lengdegrensen.
function requiredText(value, limit) {
    if (typeof value !== 'string' || !value.trim() || value.length > limit) {
        fail(400, 'Fyll ut alle feltene innenfor angitt lengde.')
    }
    return value.trim()
}

// Bruk TCP-forbindelsens adresse. Klienten kan ikke velge segment med HTTP-headere.
function adminNetwork(request, dev) {
    // Fjern IPv6-prefikset fra IPv4-adresser. Utviklingsmodus krever både en miljøinnstilling og lokal adresse.
    const address = request.socket.remoteAddress?.replace(/^::ffff:/, '') ?? ''
    if (dev) return process.env.GRONNBANK_DEV_ADMIN === '1' && address === '127.0.0.1'
    const match = /^192\.168\.20\.(\d+)$/.exec(address)
    if (!match) return false

    // Siste tall i IPv4-adressen må ligge innenfor intervallet som er satt av til brukerstøtte.
    const lastOctet = Number(match[1])
    return lastOctet >= 4 && lastOctet <= 14
}

// Nettleserens tilfeldige nøkkel brukes til å finne dens egne saker.
function browserOwner(request, response, dev) {
    // Les eiernøkkelen hvis formatet stemmer. Kall uten svarobjekt kan bare slå opp eksisterende eierskap.
    const cookie = request.headers.cookie ?? ''
    const existing = /(?:^|;\s*)gronnbank_owner=(browser-[a-f0-9]{64})(?:;|$)/.exec(cookie)?.[1]
    if (existing || !response) return existing ?? null

    // Generer en tilfeldig nøkkel og sett en HttpOnly-informasjonskapsel. I produksjon sendes den over HTTPS.
    const owner = 'browser-' + randomBytes(32).toString('hex')
    const secure = dev ? '' : '; Secure'
    response.setHeader('Set-Cookie', `gronnbank_owner=${owner}; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000${secure}`)
    return owner
}

// Beholder verdiene for felter som mangler i forespørselen.
function updateCase(item, body) {
    // Statusendringer sender vanligvis bare status, så innsendernavnet beholdes hvis feltet mangler.
    const requesterName = body.requesterName === undefined ? item.requesterName : requiredText(body.requesterName, 120)
    const title = body.title === undefined ? item.title : requiredText(body.title, 120)
    const description = body.description === undefined ? item.description : requiredText(body.description, 5000)
    const status = body.status === undefined ? item.status : body.status
    if (!caseStatuses.includes(status)) fail(400, 'Ugyldig saksstatus.')
    return caseRepository.updateCase(item.id, requesterName, title, description, status)
}

// Velger handling ut fra HTTP-metoden og adressen.
async function handleApi(request, response, path, dev) {
    const method = request.method
    // Skrivende endepunkter krever JSON, også ved sletting.
    let body = {}
    if (['POST', 'PATCH', 'DELETE'].includes(method)) {
        body = await readBody(request)
    }

    // Administratorrettigheter følger kilden til TCP-forbindelsen.
    const isAdmin = adminNetwork(request, dev)

    // React bruker tilgangssvaret til å velge overskrift og vise administrasjonsknappene.
    if (method === 'GET' && path === '/api/access') {
        return send(response, 200, { isAdmin })
    }

    // Sakslisten inneholder de sakene rollen eller eiernøkkelen gir tilgang til.
    if (path === '/api/cases' && method === 'GET') {
        return send(response, 200, caseRepository.listCases(browserOwner(request), isAdmin))
    }

    // Nye saker får en eier og validerte tekstfelter. Svaret inneholder de lagrede verdiene.
    if (path === '/api/cases' && method === 'POST') {
        const owner = isAdmin ? supportAuthor : browserOwner(request, response, dev)
        // Navnet er et påkrevd saksfelt. Tilgang styres fortsatt av eiernøkkelen og rollen.
        const requesterName = requiredText(body.requesterName, 120)
        const title = requiredText(body.title, 120)
        const description = requiredText(body.description, 5000)
        return send(response, 201, caseRepository.createCase(owner, requesterName, title, description))
    }

    // Leser saks-ID og eventuell meldingssti fra URL-en.
    const match = /^\/api\/cases\/(\d+)(\/messages)?$/.exec(path)
    if (!match) fail(404, 'Endepunktet finnes ikke.')

    const [, caseId, messagePath] = match
    const sendingMessage = method === 'POST' && Boolean(messagePath)
    // Sakseiere kan sende meldinger. Øvrige handlinger krever administratortilgang.
    if (!isAdmin && !sendingMessage) fail(403, 'Handlingen krever administratortilgang.')

    // Godta bare ID-er som JavaScript kan representere nøyaktig som heltall.
    const id = Number(caseId)
    if (!Number.isSafeInteger(id)) fail(404, 'Saken finnes ikke.')

    if (!isAdmin) {
        // Bruk samme svar for andres saker og saker som ikke finnes.
        const owner = browserOwner(request)
        if (!owner || !caseRepository.belongsToOwner(id, owner)) {
            fail(404, 'Saken finnes ikke.')
        }
        return send(response, 201, caseRepository.addMessage(id, owner, requiredText(body.message, 5000)))
    }

    // Slå opp saken før brukerstøtte kan endre den eller sende en melding.
    const item = caseRepository.getCase(id)
    if (!item) fail(404, 'Saken finnes ikke.')
    if (sendingMessage) {
        return send(response, 201, caseRepository.addMessage(id, supportAuthor, requiredText(body.message, 5000)))
    }
    // PATCH oppdaterer saksfeltene. DELETE fjerner saken, og SQLite fjerner tilhørende meldinger.
    if (method === 'PATCH' && !messagePath) {
        return send(response, 200, updateCase(item, body))
    }
    if (method === 'DELETE' && !messagePath) {
        caseRepository.removeCase(id)
        return send(response, 200, null)
    }

    // Stien er kjent, men kombinasjonen av sti og HTTP-metode har ingen handling.
    fail(405, 'Metoden støttes ikke.')
}

// Tar imot forespørsler til både API-et og nettsiden.
export async function handle(request, response, dev = false) {
    try {
        // Be nettleseren respektere oppgitt innholdstype. URL-objektet skiller stien fra spørringsparametrene.
        response.setHeader('X-Content-Type-Options', 'nosniff')
        const path = new URL(request.url, 'http://localhost').pathname
        // Vent på API-kallet her, slik at catch-blokken også fanger asynkrone API-feil.
        if (path.startsWith('/api/')) return await handleApi(request, response, path, dev)
        if (dev || !['GET', 'HEAD'].includes(request.method)) fail(404, 'Siden finnes ikke.')

        // Tillater bare støttede filer som ligger i byggmappen.
        const file = resolve(dist, '.' + (path === '/' ? '/index.html' : decodeURIComponent(path)))
        if (!file.startsWith(dist + sep) || !contentTypes[extname(file)]) fail(404, 'Siden finnes ikke.')

        // Leser byggfilen asynkront slik at serveren kan behandle andre forespørsler.
        let data
        try {
            data = await readFile(file)
        } catch (error) {
            if (['ENOENT', 'EISDIR'].includes(error.code)) fail(404, 'Siden finnes ikke.')
            throw error
        }
        // HEAD får de samme responsheaderne som GET, uten filinnhold.
        response.writeHead(200, { 'Content-Type': contentTypes[extname(file)] })
        response.end(request.method === 'HEAD' ? undefined : data)
    } catch (error) {
        // Logger uventede feil på serveren og sender en enkel feilmelding til klienten.
        if (!error.status) console.error(error)
        send(response, error.status || 500, error.status ? error.message : 'En serverfeil oppstod.')
    }
}

// Starter en egen lytter når filen kjøres direkte.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    // Startargumentet velger utviklingsmodus. Miljøvariabler kan overstyre standardadresse og port.
    const dev = process.argv.includes('--dev')
    const host = process.env.GRONNBANK_HOST || (dev ? '127.0.0.1' : '192.168.20.3')
    const port = Number(process.env.GRONNBANK_PORT || (dev ? 3001 : 443))

    // Sjekker at sertifikat og privat nøkkel er oppgitt i produksjon.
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
