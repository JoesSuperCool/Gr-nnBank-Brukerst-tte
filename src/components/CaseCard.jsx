// Henter de samme statusene som API-et godtar for å bygge valglisten.
import { caseStatuses } from '../caseStatuses.js'
// Henter de delte prioritetene i rekkefølgen som vises i velgeren.
import { casePriorities } from '../casePriorities.js'
// Laster inn CSS for kortet og raden med administratorhandlinger.
import '../css/CaseCard.css'

// Pakker ut saken, valgfrie administratorhandlinger, meldingsfunksjonen og opptattstatusen fra props.
function CaseCard({ item, adminActions, onSendMessage, busy }) {
    // Setter sammen en unik felt-ID fra saks-ID-en, slik at hvert korts etikett treffer riktig tekstområde.
    const messageFieldId = `message-${item.id}`
    // Velger etikett etter om kortet har fått administratorhandlinger, siden meldingen da går til sakseieren.
    const messageLabel = adminActions ? 'Melding til sakseier' : 'Melding til brukerstøtte'

    // Håndterer endringer i statusvelgeren med Reacts hendelsesobjekt.
    function handleChangeStatus(event) {
        // Sender denne sakens ID og verdien som ble valgt til administratorfunksjonen fra App.
        adminActions.onChangeStatus(item.id, event.target.value)
    // Avslutter funksjonen handleChangeStatus.
    }

    // Samler bekreftelse og videresending av slettehandlingen i en klikkfunksjon.
    function handleRemove() {
        // confirm viser en dialog. Blokken kjøres bare når brukeren bekrefter.
        if (window.confirm('Slette saken og alle tilhørende meldinger?')) {
            // Sender sakens ID til App, som kaller API-et og fjerner raden fra visningen ved vellykket sletting.
            adminActions.onRemove(item.id)
        // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
        }
    // Avslutter funksjonen handleRemove.
    }

    // Er async fordi skjemaet venter på svar fra App før det eventuelt nullstiller feltet.
    async function handleSendMessage(event) {
        // Stanser nettleserens vanlige skjemainnsending, slik at API-kallet kan skje på samme side.
        event.preventDefault()
        // currentTarget er skjemaet som hendelsesfunksjonen er festet til.
        const form = event.currentTarget
        // FormData henter feltverdien med name message fra dette kortets skjema.
        const message = new FormData(form).get('message')

        // Sender saks-ID og tekst til App og venter på et boolsk resultat.
        const sent = await onSendMessage(item.id, message)
        // Nullstiller feltet bare når handlingen rapporterer at serveren lagret meldingen.
        if (sent) {
            // reset gjenoppretter tekstfeltets opprinnelige tomme verdi.
            form.reset()
        // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
        }
    // Avslutter funksjonen handleSendMessage.
    }

    // Returnerer JSX som viser sak, meldinger og tilgjengelige handlinger.
    return (
        // article samler én selvstendig sak og får utseendet fra case-card-klassen.
        <article className="case-card">
            {/* Viser den unike ID-en som også brukes i oppslag og API-stier. */}
            <p>Saks-ID: {item.id}</p>
            {/* Bruker innsendt tittel som kortets overskrift. */}
            <h3>{item.title}</h3>
            {/* Viser lagret innsendernavn. ?? gir Ikke oppgitt for eldre saker med en nullverdi. */}
            <p>Innsender: <strong>{item.requesterName ?? 'Ikke oppgitt'}</strong></p>
            {/* Viser beskrivelsen med case-text, som bevarer linjeskift og lar lange ord brytes. */}
            <p className="case-text">{item.description}</p>
            {/* Viser gjeldende lagret status og fremhever verdien med strong. */}
            <p>Status: <strong>{item.status}</strong></p>

            {/* Oppretter meldingsdelen bare når meldingslisten har minst ett element. */}
            {item.messages.length > 0 && (
                // section grupperer meldingene som hører til dette kortet.
                <section>
                    {/* Overskriften identifiserer den påfølgende meldingslisten. */}
                    <h4>Meldinger i saken</h4>
                    {/* map kjører én gang per lagrede melding og bygger én JSX-blokk for hver. */}
                    {item.messages.map(message => {
                        // Gjør SQLite-tidsstempelet ISO-lignende ved å erstatte mellomrommet med T og angi UTC med Z.
                        const utcTimestamp = message.created_at.replace(' ', 'T') + 'Z'
                        // Tolker UTC-strengen som et Date-objekt og formaterer den lokalt med norsk bokmål.
                        const localTime = new Date(utcTimestamp).toLocaleString('nb-NO')

                        // Returnerer elementet for denne ene meldingen til map.
                        return (
                            // Bruker meldings-ID som React-nøkkel for å gjenkjenne meldingen ved neste oppdatering.
                            <div key={message.id}>
                                {/* Fremhever avsenderens visningsnavn og viser deretter det lokalformaterte tidspunktet. */}
                                <p><strong>{message.author}</strong> · {localTime}</p>
                                {/* Viser meldingsteksten med samme håndtering av linjeskift som saksbeskrivelsen. */}
                                <p className="case-text">{message.body}</p>
                            {/* Lukker beholderen etter innholdet. */}
                            </div>
                        // Avslutter det parentesinnpakkede uttrykket.
                        )
                    /* Avslutter map og setter resultatet inn blant JSX-barna. */
                    })}
                {/* Lukker seksjonen etter innholdet. */}
                </section>
            /* Avslutter det betingede uttrykket som styrer om denne delen vises. */
            )}

            {/* Viser administratorhandlinger når App sendte et handlingsobjekt. */}
            {adminActions && (
                // Grupperer kontrollene som CSS kan fordele på én eller flere rader.
                <div className="case-actions">
                    {/* Deaktiverer handlingen mens busy er sann. Ved klikk får onEdit hele saksobjektet som skjemaet fylles med. */}
                    <button type="button" disabled={busy} onClick={() => adminActions.onEdit(item)}>
                        {/* Navngir knappen som åpner redigeringsskjemaet for denne saken. */}
                        Rediger sak
                    {/* Lukker knappen etter innholdet. */}
                    </button>
                    {/* Kobler etikett og statusvelger ved å plassere select inne i label. */}
                    <label>
                        {/* Viser feltets navn og beholder et mellomrom rett før velgeren. */}
                        Status{' '}
                        {/* Viser sakens lagrede status og sender brukerens valg til handleChangeStatus når velgeren er aktiv. */}
                        <select disabled={busy} value={item.status} onChange={handleChangeStatus}>
                            {/* Lager ett valg per status. React bruker statusen som key, og nettleseren bruker teksten som verdi. */}
                            {caseStatuses.map(status => <option key={status}>{status}</option>)}
                        {/* Lukker valglisten etter innholdet. */}
                        </select>
                    {/* Lukker etiketten etter innholdet. */}
                    </label>
                    {/* Kobler etikett og prioritetsvelger ved å legge velgeren i label. */}
                    <label>
                        {/* Viser feltets navn, fulgt av et eksplisitt mellomrom før velgeren. */}
                        Prioritet{' '}
                        {/*
                         * Prioritetsvelgeren viser lagret prioritet og sender nye valg til App.
                         * disabled kobler deaktivering til busy-tilstanden som App setter under API-kall.
                         * value viser prioriteten som er lagret i dette saksobjektet.
                         * onChange sender kortets saks-ID og verdien fra valgt option til funksjonen for prioritetsendring.
                         */}
                        <select
                            disabled={busy}
                            value={item.priority}
                            onChange={event => adminActions.onChangePriority(item.id, event.target.value)}
                        >
                            {/* Lager ett option-element med egen nøkkel og synlig tekst for hver tillatte prioritet. */}
                            {casePriorities.map(priority => <option key={priority}>{priority}</option>)}
                        {/* Lukker valglisten etter innholdet. */}
                        </select>
                    {/* Lukker etiketten etter innholdet. */}
                    </label>
                    {/* Deaktiverer sletteknappen under API-arbeid. Klikk starter handleRemove og dens bekreftelsesdialog. */}
                    <button type="button" disabled={busy} onClick={handleRemove}>
                        {/* Navngir slettehandlingen som påvirker saken og tilhørende meldinger. */}
                        Slett sak
                    {/* Lukker knappen etter innholdet. */}
                    </button>
                {/* Lukker beholderen etter innholdet. */}
                </div>
            /* Avslutter det betingede uttrykket som styrer om denne delen vises. */
            )}
            {/* Kobler meldingsskjemaets innsending til handleSendMessage og formens layout til CSS-klassen. */}
            <form className="case-message-form" onSubmit={handleSendMessage}>
                {/* htmlFor kobler etiketten til kortets unike felt-ID, og messageLabel gir teksten for riktig rolle. */}
                <label htmlFor={messageFieldId}>{messageLabel}</label>
                {/* Feltet kalles message i FormData, er påkrevd, har maks 5000 tegn og låses mens handlingen pågår. */}
                <textarea id={messageFieldId} name="message" maxLength={5000} required disabled={busy} />
                {/* Knappens standardtype sender skjemaet. Den er deaktivert mens busy er sann. */}
                <button disabled={busy}>Send melding</button>
            {/* Lukker skjemaet etter innholdet. */}
            </form>
        {/* Lukker sakskortet etter innholdet. */}
        </article>
    // Avslutter det parentesinnpakkede uttrykket.
    )
// Avslutter funksjonen CaseCard.
}

// Standardeksporterer kortet slik at CaseList kan importere og vise ett per sak.
export default CaseCard
