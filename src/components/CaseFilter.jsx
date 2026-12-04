// Importerer de delte statusverdiene som filtrering, visning og API-validering bygger på.
import { caseStatuses } from '../caseStatuses.js'
// Importerer CSS for knappene og markeringen av aktivt filter.
import '../css/CaseFilter.css'

// Pakker ut filterverdien fra App og funksjonen som kan endre den.
function CaseFilter({ filter, setFilter }) {
    // Lager en liste med Alle først og deretter hver saksstatus fra den delte listen.
    const filterOptions = ['Alle', ...caseStatuses]

    // Returnerer beholderen som samler statusfilterets knapper.
    return (
        // Gir beholderen CSS-klassen som fordeler knappene med jevn avstand og lar dem brytes over flere rader.
        <div className="case-filter">
            {/* map bygger én knapp per filterverdi i rekkefølgen den står i listen. */}
            {filterOptions.map(status => {
                // Sammenligner knappens status med valgt filter. Resultatet brukes for stil og tilgjengelighet.
                const isActive = filter === status
                // Viser Alle saker for samlefilteret og selve statusnavnet for de andre knappene.
                const label = status === 'Alle' ? 'Alle saker' : status

                // Returnerer én knapp fra denne kjøringen av map.
                return (
                    /*
                     * Bygger en knapp som kan velge denne statusen og angi om den er aktiv.
                     * key bruker statusverdien som stabil identitet i Reacts liste.
                     * type button sørger for at klikket oppfører seg som en knapp uten skjemainnsending.
                     * aria-pressed formidler aktiv eller inaktiv knapp til hjelpemidler.
                     * Legger til CSS-klassen active bare på den valgte knappen.
                     * onClick venter på klikk før den sender statusen tilbake til App.
                     */
                    <button
                        key={status}
                        type="button"
                        aria-pressed={isActive}
                        className={isActive ? 'active' : ''}
                        onClick={() => setFilter(status)}
                    >
                        {/* Setter etiketten som knappens synlige tekst. */}
                        {label}
                    {/* Lukker knappen etter innholdet. */}
                    </button>
                // Avslutter det parentesinnpakkede uttrykket.
                )
            /* Avslutter map og setter resultatet inn blant JSX-barna. */
            })}
        {/* Lukker beholderen etter innholdet. */}
        </div>
    // Avslutter det parentesinnpakkede uttrykket.
    )
// Avslutter funksjonen CaseFilter.
}

// Standardeksporterer filterkomponenten for import i App.
export default CaseFilter
