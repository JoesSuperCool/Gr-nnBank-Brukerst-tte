// Laster CSS for farge, justering og avstand i bunnteksten.
import '../css/Footer.css'

// Definerer en komponent uten props fordi innholdet er likt på alle visninger.
function Footer() {

    // Returnerer JSX for sidens bunntekst.
    return (
        // Bruker det semantiske footer-elementet og kobler det til footer-klassen i stilarket.
        <footer className="footer">

            {/* Viser organisasjonsnavnet som et eget avsnitt. */}
            <p>GrønnBank AS</p>

            {/* Identifiserer brukerstøttesystemet i bunntekstens andre avsnitt. */}
            <p>Internt brukerstøttesystem</p>

        {/* Lukker bunnteksten etter innholdet. */}
        </footer>
    // Avslutter det parentesinnpakkede uttrykket.
    )
// Avslutter funksjonen Footer.
}

// Standardeksporterer Footer slik at App kan vise den etter hovedinnholdet.
export default Footer
