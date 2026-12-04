// Laster CSS for farge, justering og avstand i bunnteksten.
// Dette er en import for sideeffekten av å laste ../css/Footer.css. Vite tar inn reglene i byggingen og
// nettleseren bruker dem når HTML-elementene matcher velgerne i filen.
import '../css/Footer.css'

// Definerer en komponent uten props fordi innholdet er likt på alle visninger.
// React kaller komponenten uten at den trenger egne data. Den returnerer et footer-element med to faste
// avsnitt. Plasseringen i dokumentet bestemmes av hvor App bruker komponenten.
function Footer() {

    // Returnerer JSX for sidens bunntekst.
    // Parentesen holder flerlinjeuttrykket sammen med return. Hele uttrykket gir funksjonens resultat selv om
    // JSX begynner på neste linje.
    return (
        // Bruker det semantiske footer-elementet og kobler det til footer-klassen i stilarket.
        // Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
        // React-komponent som mottar verdiene og eventuelle barn.
        <footer className="footer">

            {/*
             * Viser organisasjonsnavnet som et eget avsnitt.
             * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
             * React-komponent som mottar verdiene og eventuelle barn.
             */}
            <p>GrønnBank AS</p>

            {/*
             * Identifiserer brukerstøttesystemet i bunntekstens andre avsnitt.
             * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
             * React-komponent som mottar verdiene og eventuelle barn.
             */}
            <p>Internt brukerstøttesystem</p>

        {/*
         * Lukker bunnteksten etter innholdet.
         * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
         * som kommer etter tilhører det ytre nivået.
         */}
        </footer>
    // Avslutter det parentesinnpakkede uttrykket.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    )
// Avslutter funksjonen Footer.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Standardeksporterer Footer slik at App kan vise den etter hovedinnholdet.
// export gjør verdien tilgjengelig for andre moduler gjennom ES-modulsystemet. Importøren får den samme
// deklarerte verdien ved å bruke standardimport eller samsvarende navngitt import.
export default Footer
