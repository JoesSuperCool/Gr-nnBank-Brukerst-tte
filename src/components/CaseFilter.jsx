import { caseStatuses } from '../caseStatuses.js'
import '../css/CaseFilter.css'

// Viser ett filter for hver status og markerer det aktive filteret.
function CaseFilter({ filter, setFilter }) {
    // Valg av knapp oppdaterer filteret i App gjennom setFilter-propen.
    return (
        <div className="case-filter">
            {/* Alle viser hele listen. aria-pressed formidler aktivt filter til skjermlesere. */}
            {['Alle', ...caseStatuses].map(status => (
                <button
                    key={status}
                    type="button"
                    aria-pressed={filter === status}
                    className={filter === status ? 'active' : ''}
                    onClick={() => setFilter(status)}
                >
                    {status === 'Alle' ? 'Alle saker' : status}
                </button>
            ))}
        </div>
    )
}

export default CaseFilter
