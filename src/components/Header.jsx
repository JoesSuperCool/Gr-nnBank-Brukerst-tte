import '../css/Header.css'

// Viser navn og tittel øverst på siden.
function Header() {

    return (
        <header className="header">

            {/* Banknavnet er dokumentets hovedoverskrift. */}
            <h1>GrønnBank</h1>

            <p>Internt brukerstøttesystem</p>

        </header>
    )
}

export default Header
