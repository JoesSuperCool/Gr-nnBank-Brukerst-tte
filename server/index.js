import { createServer as createHttpServer } from 'node:http'
import { createServer as createHttpsServer } from 'node:https'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { db } from './database.js'
import { caseStatuses } from '../src/caseStatuses.js'

// I produksjon leveres filene fra Vite-bygget.
const dist = resolve('dist')
const supportAuthor = 'support@network'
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
    if (request.headers['content-type'] !== 'application/json') {
        fail(415, 'Forventet JSON.')
    }

    // Teller byte mens dataene kommer inn.
    const chunks = []
    let bytes = 0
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
    const address = request.socket.remoteAddress?.replace(/^::ffff:/, '') ?? ''
    if (dev) return process.env.GRONNBANK_DEV_ADMIN === '1' && address === '127.0.0.1'
    const match = /^192\.168\.20\.(\d+)$/.exec(address)
    if (!match) return false

    const lastOctet = Number(match[1])
    return lastOctet >= 4 && lastOctet <= 14
}

// Nettleserens tilfeldige nøkkel brukes til å finne dens egne saker.
function browserOwner(request, response, dev) {
    const cookie = request.headers.cookie ?? ''
    const existing = /(?:^|;\s*)gronnbank_owner=(browser-[a-f0-9]{64})(?:;|$)/.exec(cookie)?.[1]
    if (existing || !response) return existing ?? null

    const owner = 'browser-' + randomBytes(32).toString('hex')
    const secure = dev ? '' : '; Secure'
    response.setHeader('Set-Cookie', `gronnbank_owner=${owner}; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000${secure}`)
    return owner
}

// Slår opp en sak etter ID og svarer med 404 hvis den mangler.
function getCase(id) {
    const item = db.prepare('SELECT id, title, description, status FROM cases WHERE id = ?').get(id)
    if (!item) fail(404, 'Saken finnes ikke.')
    return item
}

// Bruk visningsnavn for nettlesereiere slik at eiernøkkelen blir på serveren.
const messageFields = `id, CASE
    WHEN author LIKE 'browser-%' THEN 'Sakseier'
    WHEN author = '${supportAuthor}' THEN 'Brukerstøtte'
    ELSE author
END AS author, body, created_at`

function listCases(response, owner, isAdmin) {
    // Avgrenser både saker og tilhørende meldinger før responsen sendes.
    if (!isAdmin && !owner) return send(response, 200, [])

    const items = isAdmin
        ? db.prepare('SELECT id, title, description, status FROM cases ORDER BY id DESC').all()
        : db.prepare('SELECT id, title, description, status FROM cases WHERE owner = ? ORDER BY id DESC').all(owner)
    // Meldinger legges på hver synlig sak i innsettingsrekkefølge.
    const messages = db.prepare(`SELECT ${messageFields} FROM messages WHERE case_id = ? ORDER BY id`)
    return send(response, 200, items.map(item => ({ ...item, messages: messages.all(item.id) })))
}

// Bruker nettleserens nøkkel som eier. Den eksisterende tabellen sikrer referansene.
function createCase(response, body, owner) {
    const title = requiredText(body.title, 120)
    const description = requiredText(body.description, 5000)

    db.prepare("INSERT OR IGNORE INTO accounts (username, password, role) VALUES (?, '', 'user')")
        .run(owner)
    const { lastInsertRowid } = db.prepare('INSERT INTO cases (owner, title, description) VALUES (?, ?, ?)')
        .run(owner, title, description)
    // Leser tilbake saks-ID og standardstatus fra databasen.
    return send(response, 201, { ...getCase(lastInsertRowid), messages: [] })
}

// Sakseierens konto finnes allerede. Oppretter brukerstøttens avsenderkonto ved behov.
function addMessage(response, id, body, author) {
    const message = requiredText(body.message, 5000)
    if (author === supportAuthor) {
        db.prepare("INSERT OR IGNORE INTO accounts (username, password, role) VALUES (?, '', 'admin')")
            .run(author)
    }
    const { lastInsertRowid } = db.prepare('INSERT INTO messages (case_id, author, body) VALUES (?, ?, ?)')
        .run(id, author, message)
    return send(response, 201, db.prepare(`SELECT ${messageFields} FROM messages WHERE id = ?`).get(lastInsertRowid))
}

// Beholder verdiene for felter som mangler i forespørselen.
function updateCase(response, item, body) {
    const title = body.title === undefined ? item.title : requiredText(body.title, 120)
    const description = body.description === undefined ? item.description : requiredText(body.description, 5000)
    const status = body.status === undefined ? item.status : body.status
    if (!caseStatuses.includes(status)) fail(400, 'Ugyldig saksstatus.')
    db.prepare('UPDATE cases SET title = ?, description = ?, status = ? WHERE id = ?')
        .run(title, description, status, item.id)
    return send(response, 200, getCase(item.id))
}

// Velger handling ut fra HTTP-metoden og adressen.
async function handleApi(request, response, path, dev) {
    const method = request.method
    // Skrivende endepunkter krever JSON, også ved sletting.
    const body = ['POST', 'PATCH', 'DELETE'].includes(method) ? await readBody(request) : {}


    // Administratorrettigheter følger kilden til TCP-forbindelsen.
    const isAdmin = adminNetwork(request, dev)

    if (method === 'GET' && path === '/api/access') {
        return send(response, 200, { isAdmin })
    }

    if (path === '/api/cases' && method === 'GET') {
        return listCases(response, browserOwner(request), isAdmin)
    }

    if (path === '/api/cases' && method === 'POST') {
        const owner = isAdmin ? supportAuthor : browserOwner(request, response, dev)
        return createCase(response, body, owner)
    }

    // Leser saks-ID og eventuell meldingssti fra URL-en.
    const match = /^\/api\/cases\/(\d+)(\/messages)?$/.exec(path)
    if (!match) fail(404, 'Endepunktet finnes ikke.')

    const [, caseId, messagePath] = match
    const sendingMessage = method === 'POST' && Boolean(messagePath)
    // Sakseiere kan sende meldinger. Øvrige handlinger krever administratortilgang.
    if (!isAdmin && !sendingMessage) fail(403, 'Handlingen krever administratortilgang.')

    const id = Number(caseId)
    if (!Number.isSafeInteger(id)) fail(404, 'Saken finnes ikke.')

    if (!isAdmin) {
        // Bruk samme svar for andres saker og saker som ikke finnes.
        const owner = browserOwner(request)
        if (!owner || !db.prepare('SELECT 1 FROM cases WHERE id = ? AND owner = ?').get(id, owner)) {
            fail(404, 'Saken finnes ikke.')
        }
        return addMessage(response, id, body, owner)
    }

    const item = getCase(id)
    if (sendingMessage) {
        return addMessage(response, id, body, supportAuthor)
    }
    if (method === 'PATCH' && !messagePath) {
        return updateCase(response, item, body)
    }
    if (method === 'DELETE' && !messagePath) {
        db.prepare('DELETE FROM cases WHERE id = ?').run(id)
        return send(response, 200, null)
    }

    fail(405, 'Metoden støttes ikke.')
}

// Tar imot forespørsler til både API-et og nettsiden.
export async function handle(request, response, dev = false) {
    try {
        response.setHeader('X-Content-Type-Options', 'nosniff')
        const path = new URL(request.url, 'http://localhost').pathname
        if (path.startsWith('/api/')) return await handleApi(request, response, path, dev)
        if (dev || !['GET', 'HEAD'].includes(request.method)) fail(404, 'Siden finnes ikke.')

        // Tillater bare støttede filer som ligger i byggmappen.
        const file = resolve(dist, '.' + (path === '/' ? '/index.html' : decodeURIComponent(path)))
        if (!file.startsWith(dist + sep) || !contentTypes[extname(file)]) fail(404, 'Siden finnes ikke.')

        // Leser filen og svarer med 404 hvis den ikke finnes.
        let data
        try {
            data = readFileSync(file)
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
