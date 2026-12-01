import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Kjører samme API i Vite ved utvikling og lokal forhåndsvisning.
function localApi() {
    function register(server) {
        server.middlewares.use(async (request, response, next) => {
            if (!request.url?.startsWith('/api/')) {
                next()
                return
            }

            try {
                // Importen åpner databasen ved første API-kall.
                const { handle } = await import('./server/index.js')
                await handle(request, response, true)
            } catch (error) {
                next(error)
            }
        })
    }

    return {
        name: 'gronnbank-local-api',
        configureServer: register,
        configurePreviewServer: register
    }
}

export default defineConfig({
    plugins: [react(), localApi()],
    server: { host: '127.0.0.1' },
    preview: { host: '127.0.0.1' }
})
