import '../css/Header.css'

// Header viser sidens hovedoverskrift og navnet på systemet. Den har ingen props fordi teksten er
// den samme for alle roller og kan vises før API-et svarer.
function Header() {

    return (
        <header className="header">

            {/* Banknavnet er dokumentets hovedoverskrift. */}
            <h1>GrønnBank</h1>

            {/* Undertittelen forklarer hvilket system siden tilhører. */}
            <p>Internt brukerstøttesystem</p>

        </header>
    )
}

export default Header
