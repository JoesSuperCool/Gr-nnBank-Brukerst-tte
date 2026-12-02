// React-pluginen lar Vite bygge JSX og oppdatere komponenter under utvikling.
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Pluginen kobler saks-API-et til Vite i utvikling og ved lokal forhåndsvisning. Det gjør at
// nettleseren kan bruke samme opphav for siden og API-forespørslene.
function localApi() {
    // register mottar Vite-serveren og legger til en funksjon i mellomvarekjeden. Den samme
    // registreringen brukes i begge Vite-modusene.
    function register(server) {
        // Mellomvaren får forespørselen, svarobjektet og next fra Vite. Den besvarer API-kall med
        // serverens handle-funksjon og gir resten videre i kjeden.
        server.middlewares.use(async (request, response, next) => {
            // Kontrollen ser om URL-en starter med API-prefikset. Andre forespørsler går til next,
            // slik at Vite fortsatt kan levere siden, stilarkene og modulene.
            if (!request.url?.startsWith('/api/')) {
                next()
                return
            }

            try {
                // Importen åpner databasen ved første API-kall.
                // true lar serveren bruke de lokale utviklingsreglene for API-et.
                const { handle } = await import('./server/index.js')
                await handle(request, response, true)
            // Importen eller API-kjøringen kan feile før forespørselen er ferdig. next(error) lar
            // Vite bruke den vanlige feilhåndteringen for mellomvare.
            } catch (error) {
                next(error)
            }
        })
    }

    // Gir pluginen et navn og kobler mellomvaren til begge Vite-modusene.
    return {
        name: 'gronnbank-local-api',
        // Begge Vite-modusene registrerer samme kode, slik at API-et fungerer med både kildekode og lokalt bygg.
        configureServer: register,
        configurePreviewServer: register
    }
}

// Begge lokale servere lytter bare på loopback-adressen.
export default defineConfig({
    plugins: [react(), localApi()],
    server: { host: '127.0.0.1' },
    preview: { host: '127.0.0.1' }
})
