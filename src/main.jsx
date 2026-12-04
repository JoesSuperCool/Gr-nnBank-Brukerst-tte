// Importerer React for tilgang til React.StrictMode i JSX nedenfor.
// React blir det lokale navnet på standardeksporten fra react. Pakken slås opp som en modul, og dens
// eksport brukes gjennom dette lokale navnet.
import React from 'react'
// Importerer ReactDOMs klientinngang, som monterer React i DOM-en.
// ReactDOM blir det lokale navnet på standardeksporten fra react-dom/client. Pakken slås opp som en modul,
// og dens eksport brukes gjennom dette lokale navnet.
import ReactDOM from 'react-dom/client'

// Importerer App som inneholder hele brukergrensesnittet.
// App blir det lokale navnet på standardeksporten fra ./App.jsx. Stien begynner med punktum og tolkes
// relativt til denne filen.
import App from './App.jsx'
// Laster globale CSS-regler som gjelder gjennom hele appen.
// Dette er en import for sideeffekten av å laste ./index.css. Vite tar inn reglene i byggingen og
// nettleseren bruker dem når HTML-elementene matcher velgerne i filen.
import './index.css'

// Henter HTML-elementet med id root, oppretter en React-rot der og kaller render med JSX fra de neste linjene.
// Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
// at virkningen skjer på riktig sted i den omkringliggende blokken.
ReactDOM.createRoot(document.getElementById('root')).render(
    // StrictMode slår på ekstra utviklingssjekker rundt App og dens komponenter.
    // Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
    // React-komponent som mottar verdiene og eventuelle barn.
    <React.StrictMode>
        {/*
         * Monterer App som rotkomponenten i elementet fra index.html.
         * Skråstreken før > lukker taggen i samme uttrykk. Egenskaper kan derfor sendes inn selv om taggen ikke
         * omslutter noen barn.
         */}
        <App />
    {/*
     * Lukker StrictMode-området etter innholdet.
     * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
     * som kommer etter tilhører det ytre nivået.
     */}
    </React.StrictMode>
// Avslutter det parentesinnpakkede uttrykket.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
)
