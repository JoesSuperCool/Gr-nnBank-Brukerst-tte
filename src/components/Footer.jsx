import '../css/Footer.css'

// Viser bankens navn og systemnavnet nederst på siden.
// Bunnteksten vises også mens saksoversikten lastes.
function Footer() {

    return (
        <footer className="footer">

            {/* Viser organisasjon og systemnavn som to egne tekstlinjer. */}
            <p>GrønnBank AS</p>

            <p>Internt brukerstøttesystem</p>

        </footer>
    )
}

export default Footer
