// Laster stilarket som gir toppteksten bakgrunn, typografi og innvendig avstand.
import '../css/Header.css'

// Definerer den statiske toppkomponenten, som ikke trenger data fra API-et.
function Header() {

    // Returnerer JSX som skal vises øverst i App.
    return (
        // Bruker det semantiske header-elementet med klassen som styrer utseendet.
        <header className="header">

            {/* Viser banknavnet som dokumentets hovedoverskrift. */}
            <h1>GrønnBank</h1>

            {/* Viser systemnavnet som en beskrivende undertittel under hovedoverskriften. */}
            <p>Internt brukerstøttesystem</p>

        {/* Lukker toppteksten etter innholdet. */}
        </header>
    // Avslutter det parentesinnpakkede uttrykket.
    )
// Avslutter funksjonen Header.
}

// Standardeksporterer Header slik at App kan vise den i samme posisjon for alle roller.
export default Header
