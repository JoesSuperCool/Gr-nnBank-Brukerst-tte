import { caseStatuses } from '../caseStatuses.js'
import '../css/CaseFilter.css'

// Komponenten får dagens valg fra App og legger Alle foran de gyldige statusene. Et klikk gir App
// en ny filterverdi, og deretter gjengis knappene med den oppdaterte verdien.
function CaseFilter({ filter, setFilter }) {
    // Alle er et valg for visningen. De andre valgene er statuser som saker kan ha.
    const filterOptions = ['Alle', ...caseStatuses]

    // App eier filterverdien. Når setFilter kjøres, kommer det nye valget inn igjen som prop ved neste visning.
    return (
        <div className="case-filter">
            {/*
             * map lager én knapp per filterverdi. isActive kobler samme sammenligning til både
             * CSS-klassen og aria-pressed, så det synlige valget samsvarer med det skjermleseren
             * får.
             */}
            {filterOptions.map(status => {
                // Samme verdi styrer både fargen på knappen og aria-pressed for skjermlesere.
                const isActive = filter === status
                const label = status === 'Alle' ? 'Alle saker' : status

                return (
                    <button
                        key={status}
                        type="button"
                        aria-pressed={isActive}
                        className={isActive ? 'active' : ''}
                        onClick={() => setFilter(status)}
                    >
                        {label}
                    </button>
                )
            })}
        </div>
    )
}

export default CaseFilter
