// Importerer kortkomponenten som viser én sak om gangen.
import CaseCard from './CaseCard.jsx'
// Laster CSS som plasserer kortene under hverandre.
import '../css/CaseList.css'

// Pakker ut den synlige listen, valgfrie administratorhandlinger, meldingsfunksjonen og felles opptattstatus.
function CaseList({ cases, adminActions, onSendMessage, busy }) {
    // Returnerer JSX for sakslisten og tomtilstanden.
    return (
        // Bruker et section-element for å samle kortene. CSS-klassen styler plassering og avstand.
        <section className="case-list">
            {/* Viser tomtilstanden når arrayen ikke inneholder saker etter filtrering. */}
            {cases.length === 0 && <p>Ingen saker å vise.</p>}
            {/* map går gjennom alle synlige saker og bygger ett element per saksobjekt. */}
            {cases.map(caseItem => (
                /*
                 * Oppretter et CaseCard med saksdata og de felles funksjonene fra App.
                 * key gir React sakens ID som stabil identitet når listen endres.
                 * item er saksobjektet som kortet leser tittel, status og meldinger fra.
                 * adminActions forteller kortet hvilke administratorhandlinger det kan vise og kalle.
                 * onSendMessage sender funksjonen videre slik at kortet kan levere saks-ID og meldingstekst.
                 * busy lar kortet deaktivere skjema og knapper under en felles API-handling.
                 */
                <CaseCard
                    key={caseItem.id}
                    item={caseItem}
                    adminActions={adminActions}
                    onSendMessage={onSendMessage}
                    busy={busy}
                />
            /* Avslutter map og setter de ferdige kortene inn i seksjonen. */
            ))}
        {/* Lukker seksjonen etter innholdet. */}
        </section>
    // Avslutter det parentesinnpakkede uttrykket.
    )
// Avslutter funksjonen CaseList.
}

// Standardeksporterer CaseList, som App fyller med resultatet av filtrering og sortering.
export default CaseList
