// Importerer React-pluginen som behandler JSX og støtter raske oppdateringer i nettleseren under utvikling.
// react blir det lokale navnet på standardeksporten fra @vitejs/plugin-react. Pakken slås opp som en modul,
// og dens eksport brukes gjennom dette lokale navnet.
import react from '@vitejs/plugin-react'
// Importerer defineConfig for å beskrive Vites konfigurasjonsobjekt.
// Klammeparentesene ber om navngitte eksporter fra vite. Navnene i klammeparentesene bindes lokalt, og
// modulen kan gjenbruke dem direkte uten å skrive sin egen implementasjon.
import { defineConfig } from 'vite'

// Definerer pluginen som kobler API-et til Vite uten å kreve en egen lytter for lokale API-kall.
// Vite mottar pluginobjektet når konfigurasjonen opprettes. Funksjonen samler navn og oppstartspunkter og
// har register lokalt, siden registreringen bare trengs i dette pluginet.
function localApi() {
    // Tar Vite-serveren og registrerer den samme mellomvaren for utvikling og forhåndsvisning.
    // server er Vites serverobjekt. Funksjonen endrer mellomvarekjeden ved å legge til en callback og trenger
    // ingen returverdi. Samme register brukes ved utvikling og forhåndsvisning, og next gir andre forespørsler
    // videre til Vite.
    function register(server) {
        // Legger inn en async-mellomvare som mottar forespørsel, svar og neste steg i kjeden.
        // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
        // at virkningen skjer på riktig sted i den omkringliggende blokken. Pilen skiller parameterne fra
        // funksjonskroppen. Funksjonen kan lese variablene i det omsluttende omfanget der den er definert.
        server.middlewares.use(async (request, response, next) => {
            // Sjekker om URL-en begynner med /api/. Valgfri kjeding gir undefined hvis URL-en mangler.
            // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
            // resultat fører til at den tilknyttede handlingen kjøres. Operatoren ?. stopper oppslaget hvis
            // venstresiden er null eller undefined. Dermed kan koden håndtere at den forventede verdien ennå ikke
            // finnes.
            if (!request.url?.startsWith('/api/')) {
                // Lar neste Vite-mellomvare behandle stier som ikke tilhører API-et.
                // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
                // at virkningen skjer på riktig sted i den omkringliggende blokken.
                next()
                // Avslutter denne mellomvaren etter next, slik at forespørselen ikke også behandles av API-koden.
                // En return uten uttrykk gir undefined og går tilbake til kalleren med én gang. Det hindrer at resten av
                // funksjonen også kjøres etter dette valget.
                return
            // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
            // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
            // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
            }

            // Setter import og API-kjøring under felles feilhåndtering.
            // Den åpne klammeparentesen starter området som tilhører den påfølgende catch eller finally. Feil vil
            // derfor følge denne lokale feilhåndteringen.
            try {
                // Importerer servermodulen ved et API-kall og henter dens navngitte handle-eksport.
                // Objektdestruktureringen leser handle ved egenskapsnavn fra verdien på høyre side. Det gir lokale navn som
                // kan brukes direkte på de neste linjene. await gir kontroll tilbake mens løftet venter. Deretter
                // fortsetter funksjonen med resultatet eller kaster feilen inn i den nærmeste relevante catch-blokken.
                const { handle } = await import('./server/index.js')
                // Venter på at handle behandler forespørselen. true velger API-ets lokale utviklingsregler.
                // await gir kontroll tilbake mens løftet venter. Deretter fortsetter funksjonen med resultatet eller kaster
                // feilen inn i den nærmeste relevante catch-blokken.
                await handle(request, response, true)
            // Fanger både mislykket import og avviste løfter fra handle.
            // catch overtar kontrollen når det kastes en feil i den tilhørende try-blokken. Et eventuelt parameternavn
            // binder feilen kun inne i denne grenen.
            } catch (error) {
                // Gir Vite feilen gjennom next slik at Vites feilhåndtering overtar.
                // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
                // at virkningen skjer på riktig sted i den omkringliggende blokken.
                next(error)
            // Avslutter håndteringen av feilen.
            // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
            // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
            }
        // Lukker funksjonsblokken eller objektet og fullfører kallet.
        // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
        // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
        })
    // Avslutter funksjonen register.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Returnerer pluginobjektet med navn og registreringspunkter.
    // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
    // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback.
    return {
        // Setter navnet Vite bruker til å identifisere API-pluginen.
        // Kolonet kobler navnet på venstre side til verdien på høyre side. Når objektet brukes videre, leses dette
        // feltet ved det samme navnet.
        name: 'gronnbank-local-api',
        // Ber utviklingsserveren kjøre register når den konfigureres.
        // Kolonet kobler navnet på venstre side til verdien på høyre side. Når objektet brukes videre, leses dette
        // feltet ved det samme navnet.
        configureServer: register,
        // Ber forhåndsvisningsserveren registrere samme mellomvare for den bygde versjonen.
        // Kolonet kobler navnet på venstre side til verdien på høyre side. Når objektet brukes videre, leses dette
        // feltet ved det samme navnet.
        configurePreviewServer: register
    // Avslutter blokken eller objektet som ble åpnet på dette nivået.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }
// Avslutter funksjonen localApi.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Eksporterer Vite-konfigurasjonen med plugins og vert for begge lokale servermodi.
// export gjør verdien tilgjengelig for andre moduler gjennom ES-modulsystemet. Importøren får den samme
// deklarerte verdien ved å bruke standardimport eller samsvarende navngitt import.
export default defineConfig({
    // Kjører pluginfabrikkene for React og det lokale API-et og gir Vite resultatene i en liste.
    // Kolonet kobler navnet på venstre side til verdien på høyre side. Når objektet brukes videre, leses dette
    // feltet ved det samme navnet.
    plugins: [react(), localApi()],
    // Binder utviklingsserveren til den lokale IPv4-loopbackadressen.
    // Kolonet kobler navnet på venstre side til verdien på høyre side. Når objektet brukes videre, leses dette
    // feltet ved det samme navnet.
    server: { host: '127.0.0.1' },
    // Bruker samme lokale vert for Vites forhåndsvisning av bygget.
    // Kolonet kobler navnet på venstre side til verdien på høyre side. Når objektet brukes videre, leses dette
    // feltet ved det samme navnet.
    preview: { host: '127.0.0.1' }
// Lukker funksjonsblokken eller objektet og fullfører kallet.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
})
