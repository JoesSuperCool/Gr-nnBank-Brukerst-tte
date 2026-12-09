// Importerer kortkomponenten som viser én sak om gangen.
import CaseCard from './CaseCard.jsx'
// Laster CSS som plasserer kortene under hverandre.
import '../css/CaseList.css'

// Viser de synlige sakene og sender handlingene videre til kortene.
function CaseList({ cases, adminActions, onSendMessage, busy }) {
    // Returnerer JSX for sakslisten og tomtilstanden.
    return (
        // Bruker et section-element for å samle kortene.
        <section className="case-list">
            {/* Viser tomtilstanden når arrayen ikke inneholder saker etter filtrering. */}
            {cases.length === 0 && <p>Ingen saker å vise.</p>}
            {/* map går gjennom alle synlige saker og bygger ett element per saksobjekt. */}
            {cases.map(caseItem => (
                /* Oppretter et CaseCard med saksdata og de felles funksjonene fra App. */
                <CaseCard
                    key={caseItem.id}
                    item={caseItem}
                    adminActions={adminActions}
                    onSendMessage={onSendMessage}
                    busy={busy}
                />
            ))}
        </section>
    )
}

// Standardeksporterer CaseList, som App fyller med resultatet av filtrering og sortering.
export default CaseList
