// React-pluginen lar Vite bygge JSX og oppdatere komponenter under utvikling.
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Kjører samme API i Vite ved utvikling og lokal forhåndsvisning.
function localApi() {
    // Registrerer samme mellomvare i utviklingsserveren og ved lokal forhåndsvisning.
    function register(server) {
        server.middlewares.use(async (request, response, next) => {
            // La Vite håndtere forespørsler utenfor API-et, for eksempel stilark og JavaScript.
            if (!request.url?.startsWith('/api/')) {
                next()
                return
            }

            try {
                // Importen åpner databasen ved første API-kall.
                const { handle } = await import('./server/index.js')
                await handle(request, response, true)
            // Sender feil fra lasting eller kjøring av API-et videre til Vites feilhåndtering.
            } catch (error) {
                next(error)
            }
        })
    }

    // Gir pluginen et navn og kobler mellomvaren til begge Vite-modusene.
    return {
        name: 'gronnbank-local-api',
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
