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
        // Fordeler filterknappene over flere rader ved behov.
        <div className="case-filter">
            {/* map bygger én knapp per filterverdi i rekkefølgen den står i listen. */}
            {filterOptions.map(status => {
                // Sammenligner knappens status med valgt filter.
                const isActive = filter === status
                // Viser Alle saker for samlefilteret og selve statusnavnet for de andre knappene.
                const label = status === 'Alle' ? 'Alle saker' : status

                // Returnerer én knapp fra denne kjøringen av map.
                return (
                    /* Bygger en knapp som kan velge denne statusen og angi om den er aktiv. */
                    <button
                        key={status}
                        type="button"
                        aria-pressed={isActive}
                        className={isActive ? 'active' : ''}
                        onClick={() => setFilter(status)}
                    >
                        {/* Setter etiketten som knappens synlige tekst. */}
                        {label}
                    </button>
                )
            })}
        </div>
    )
}

// Standardeksporterer filterkomponenten for import i App.
export default CaseFilter
