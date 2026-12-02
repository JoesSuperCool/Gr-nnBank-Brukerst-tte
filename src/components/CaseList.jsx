import CaseCard from './CaseCard.jsx'
import '../css/CaseList.css'

// Listen får sakene etter at App har filtrert dem. Den sender hver sak og de nødvendige hendelsene
// videre til CaseCard, slik at kortene kan vise og behandle riktig sak.
function CaseList({ cases, adminActions, onSendMessage, busy }) {
    // Saks-ID-en brukes som React-nøkkel slik at samme kort kan gjenkjennes når listen endres.
    return (
        <section className="case-list">
            {/*
             * En tom liste gir en tekst som forklarer at visningen ikke inneholder noen saker. Det
             * kan skje både når ingen saker er registrert og når filteret skjuler de eksisterende
             * sakene.
             */}
            {cases.length === 0 && <p>Ingen saker å vise.</p>}
            {/*
             * map bygger ett kort for hver synlige sak. Saks-ID-en gir React en stabil
             * nøkkel når filtrering, oppretting eller sletting endrer plasseringen i listen.
             */}
            {cases.map(caseItem => (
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

export default CaseList
