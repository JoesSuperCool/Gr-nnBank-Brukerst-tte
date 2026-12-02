import '../css/Footer.css'

// Footer viser organisasjonen og systemnavnet i to avsnitt. App plasserer den utenfor den
// rolleavhengige delen, så den vises også mens sakslisten lastes.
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
