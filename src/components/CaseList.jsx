import CaseCard from './CaseCard.jsx'
import '../css/CaseList.css'

// Viser én saksboks per sak og en melding hvis listen er tom.
function CaseList({ cases, adminActions, onSendMessage, busy }) {
    return (
        <section className="case-list">
            {cases.length === 0 && <p>Ingen saker å vise.</p>}
            {/* Saks-ID-en holder kortet knyttet til riktig sak når listen endres. */}
            {cases.map(item => (
                <CaseCard
                    key={item.id}
                    item={item}
                    adminActions={adminActions}
                    onSendMessage={onSendMessage}
                    busy={busy}
                />
            ))}
        </section>
    )
}

export default CaseList
