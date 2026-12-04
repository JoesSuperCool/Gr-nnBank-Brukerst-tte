// Laster stilarket som gir toppteksten bakgrunn, typografi og innvendig avstand.
// Dette er en import for sideeffekten av å laste ../css/Header.css. Vite tar inn reglene i byggingen og
// nettleseren bruker dem når HTML-elementene matcher velgerne i filen.
import '../css/Header.css'

// Definerer den statiske toppkomponenten, som ikke trenger data fra API-et.
// Dette er en vanlig funksjon som React kaller når JSX-en inneholder Header. Den har ingen parametere og
// returnerer det samme toppinnholdet på tvers av roller, uavhengig av om API-data har kommet inn.
function Header() {

    // Returnerer JSX som skal vises øverst i App.
    // Parentesen holder flerlinjeuttrykket sammen med return. Hele uttrykket gir funksjonens resultat selv om
    // JSX begynner på neste linje.
    return (
        // Bruker det semantiske header-elementet med klassen som styrer utseendet.
        // Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
        // React-komponent som mottar verdiene og eventuelle barn.
        <header className="header">

            {/*
             * Viser banknavnet som dokumentets hovedoverskrift.
             * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
             * React-komponent som mottar verdiene og eventuelle barn.
             */}
            <h1>GrønnBank</h1>

            {/*
             * Viser systemnavnet som en beskrivende undertittel under hovedoverskriften.
             * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
             * React-komponent som mottar verdiene og eventuelle barn.
             */}
            <p>Internt brukerstøttesystem</p>

        {/*
         * Lukker toppteksten etter innholdet.
         * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
         * som kommer etter tilhører det ytre nivået.
         */}
        </header>
    // Avslutter det parentesinnpakkede uttrykket.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    )
// Avslutter funksjonen Header.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Standardeksporterer Header slik at App kan vise den i samme posisjon for alle roller.
// export gjør verdien tilgjengelig for andre moduler gjennom ES-modulsystemet. Importøren får den samme
// deklarerte verdien ved å bruke standardimport eller samsvarende navngitt import.
export default Header
