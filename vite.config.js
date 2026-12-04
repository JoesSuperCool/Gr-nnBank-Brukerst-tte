// Importerer React-pluginen som behandler JSX og støtter raske oppdateringer i nettleseren under utvikling.
import react from '@vitejs/plugin-react'
// Importerer defineConfig for å beskrive Vites konfigurasjonsobjekt.
import { defineConfig } from 'vite'

// Definerer pluginen som kobler API-et til Vite uten å kreve en egen lytter for lokale API-kall.
function localApi() {
    // Tar Vite-serveren og registrerer den samme mellomvaren for utvikling og forhåndsvisning.
    function register(server) {
        // Legger inn en async-mellomvare som mottar forespørsel, svar og neste steg i kjeden.
        server.middlewares.use(async (request, response, next) => {
            // Sjekker om URL-en begynner med /api/. Valgfri kjeding gir undefined hvis URL-en mangler.
            if (!request.url?.startsWith('/api/')) {
                // Lar neste Vite-mellomvare behandle stier som ikke tilhører API-et.
                next()
                // Avslutter denne mellomvaren etter next, slik at forespørselen ikke også behandles av API-koden.
                return
            // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
            }

            // Setter import og API-kjøring under felles feilhåndtering.
            try {
                // Importerer servermodulen ved et API-kall og henter dens navngitte handle-eksport.
                const { handle } = await import('./server/index.js')
                // Venter på at handle behandler forespørselen. true velger API-ets lokale utviklingsregler.
                await handle(request, response, true)
            // Fanger både mislykket import og avviste løfter fra handle.
            } catch (error) {
                // Gir Vite feilen gjennom next slik at Vites feilhåndtering overtar.
                next(error)
            // Avslutter håndteringen av feilen.
            }
        // Lukker funksjonsblokken eller objektet og fullfører kallet.
        })
    // Avslutter funksjonen register.
    }

    // Returnerer pluginobjektet med navn og registreringspunkter.
    return {
        // Setter navnet Vite bruker til å identifisere API-pluginen.
        name: 'gronnbank-local-api',
        // Ber utviklingsserveren kjøre register når den konfigureres.
        configureServer: register,
        // Ber forhåndsvisningsserveren registrere samme mellomvare for den bygde versjonen.
        configurePreviewServer: register
    // Avslutter blokken eller objektet som ble åpnet på dette nivået.
    }
// Avslutter funksjonen localApi.
}

// Eksporterer Vite-konfigurasjonen med plugins og vert for begge lokale servermodi.
export default defineConfig({
    // Kjører pluginfabrikkene for React og det lokale API-et og gir Vite resultatene i en liste.
    plugins: [react(), localApi()],
    // Binder utviklingsserveren til den lokale IPv4-loopbackadressen.
    server: { host: '127.0.0.1' },
    // Bruker samme lokale vert for Vites forhåndsvisning av bygget.
    preview: { host: '127.0.0.1' }
// Lukker funksjonsblokken eller objektet og fullfører kallet.
})
