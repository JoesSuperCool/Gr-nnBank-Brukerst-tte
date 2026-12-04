// Henter de samme statusene som API-et godtar for å bygge valglisten.
// Klammeparentesene ber om navngitte eksporter fra ../caseStatuses.js. Navnene i klammeparentesene bindes
// lokalt, og modulen kan gjenbruke dem direkte uten å skrive sin egen implementasjon.
import { caseStatuses } from '../caseStatuses.js'
// Henter de delte prioritetene i rekkefølgen som vises i velgeren.
// Klammeparentesene ber om navngitte eksporter fra ../casePriorities.js. Navnene i klammeparentesene bindes
// lokalt, og modulen kan gjenbruke dem direkte uten å skrive sin egen implementasjon.
import { casePriorities } from '../casePriorities.js'
// Laster inn CSS for kortet og raden med administratorhandlinger.
// Dette er en import for sideeffekten av å laste ../css/CaseCard.css. Vite tar inn reglene i byggingen og
// nettleseren bruker dem når HTML-elementene matcher velgerne i filen.
import '../css/CaseCard.css'

// Pakker ut saken, valgfrie administratorhandlinger, meldingsfunksjonen og opptattstatusen fra props.
// React sender ett props-objekt. Destrukturering gir lokale navn for saken, eventuelle
// administratorhandlinger, meldingsfunksjonen og busy. JSX-en bruker disse verdiene til å vise én sak og
// koble brukerens handlinger til App.
function CaseCard({ item, adminActions, onSendMessage, busy }) {
    // Setter sammen en unik felt-ID fra saks-ID-en, slik at hvert korts etikett treffer riktig tekstområde.
    // JavaScript evaluerer høyresiden før den binder resultatet til messageFieldId. const sikrer at dette
    // lokale navnet peker på samme resultat resten av omfanget.
    const messageFieldId = `message-${item.id}`
    // Velger etikett etter om kortet har fått administratorhandlinger, siden meldingen da går til sakseieren.
    // Spørsmålstegnet og kolon danner et ternært uttrykk. Testen står før ?, verdien ved sant står mellom ? og
    // :, og reservegrenen står etter kolon. JavaScript evaluerer bare grenen som testen velger.
    const messageLabel = adminActions ? 'Melding til sakseier' : 'Melding til brukerstøtte'

    // Håndterer endringer i statusvelgeren med Reacts hendelsesobjekt.
    // React sender en hendelse fra select. Funksjonen leser den valgte verdien idet hendelsen behandles og
    // kombinerer den med ID-en fra item. App utfører nettverksarbeidet gjennom funksjonen i adminActions.
    function handleChangeStatus(event) {
        // Sender denne sakens ID og verdien som ble valgt til administratorfunksjonen fra App.
        // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
        // at virkningen skjer på riktig sted i den omkringliggende blokken.
        adminActions.onChangeStatus(item.id, event.target.value)
    // Avslutter funksjonen handleChangeStatus.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Samler bekreftelse og videresending av slettehandlingen i en klikkfunksjon.
    // Har tilgang til item og adminActions fra CaseCard selv om parameterlisten er tom. Bare bekreftelsen
    // avgjør om slettingen startes. Nettleserens confirm venter på brukerens valg og gir et boolsk svar.
    function handleRemove() {
        // confirm viser en dialog. Blokken kjøres bare når brukeren bekrefter.
        // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
        // resultat fører til at den tilknyttede handlingen kjøres.
        if (window.confirm('Slette saken og alle tilhørende meldinger?')) {
            // Sender sakens ID til App, som kaller API-et og fjerner raden fra visningen ved vellykket sletting.
            // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
            // at virkningen skjer på riktig sted i den omkringliggende blokken.
            adminActions.onRemove(item.id)
        // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
        // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
        // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
        }
    // Avslutter funksjonen handleRemove.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Er async fordi skjemaet venter på svar fra App før det eventuelt nullstiller feltet.
    // event gir tilgang til skjemaet og lar funksjonen avbryte vanlig HTML-innsending. async gjør at den kan
    // vente på App sin lagringsstatus før feltet nullstilles. Ved false beholdes teksten til neste forsøk.
    async function handleSendMessage(event) {
        // Stanser nettleserens vanlige skjemainnsending, slik at API-kallet kan skje på samme side.
        // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
        // at virkningen skjer på riktig sted i den omkringliggende blokken.
        event.preventDefault()
        // currentTarget er skjemaet som hendelsesfunksjonen er festet til.
        // JavaScript evaluerer høyresiden før den binder resultatet til form. const sikrer at dette lokale navnet
        // peker på samme resultat resten av omfanget.
        const form = event.currentTarget
        // FormData henter feltverdien med name message fra dette kortets skjema.
        // Parentesene i FormData avgrenser argumentene. Resultatet lagres som message med const, slik at de neste
        // stegene kan bruke samme verdi uten å tildele bindingen på nytt. Punktum velger get-metoden på objektet
        // til venstre, og parentesene avgrenser argumentene som sendes til metoden.
        const message = new FormData(form).get('message')

        // Sender saks-ID og tekst til App og venter på et boolsk resultat.
        // JavaScript evaluerer høyresiden før den binder resultatet til sent. const sikrer at dette lokale navnet
        // peker på samme resultat resten av omfanget. await gir kontroll tilbake mens løftet venter. Deretter
        // fortsetter funksjonen med resultatet eller kaster feilen inn i den nærmeste relevante catch-blokken.
        const sent = await onSendMessage(item.id, message)
        // Nullstiller feltet bare når handlingen rapporterer at serveren lagret meldingen.
        // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
        // resultat fører til at den tilknyttede handlingen kjøres.
        if (sent) {
            // reset gjenoppretter tekstfeltets opprinnelige tomme verdi.
            // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
            // at virkningen skjer på riktig sted i den omkringliggende blokken.
            form.reset()
        // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
        // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
        // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
        }
    // Avslutter funksjonen handleSendMessage.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Returnerer JSX som viser sak, meldinger og tilgjengelige handlinger.
    // Parentesen holder flerlinjeuttrykket sammen med return. Hele uttrykket gir funksjonens resultat selv om
    // JSX begynner på neste linje.
    return (
        // article samler én selvstendig sak og får utseendet fra case-card-klassen.
        // Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
        // React-komponent som mottar verdiene og eventuelle barn.
        <article className="case-card">
            {/*
             * Viser den unike ID-en som også brukes i oppslag og API-stier.
             * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
             * React-komponent som mottar verdiene og eventuelle barn.
             */}
            <p>Saks-ID: {item.id}</p>
            {/*
             * Bruker innsendt tittel som kortets overskrift.
             * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
             * React-komponent som mottar verdiene og eventuelle barn.
             */}
            <h3>{item.title}</h3>
            {/*
             * Viser lagret innsendernavn. ?? gir Ikke oppgitt for eldre saker med en nullverdi.
             * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
             * React-komponent som mottar verdiene og eventuelle barn. Med ?? brukes høyresiden bare ved null eller
             * undefined. Verdier som false, 0 og tom streng kan derfor beholdes.
             */}
            <p>Innsender: <strong>{item.requesterName ?? 'Ikke oppgitt'}</strong></p>
            {/*
             * Viser beskrivelsen med case-text, som bevarer linjeskift og lar lange ord brytes.
             * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
             * React-komponent som mottar verdiene og eventuelle barn.
             */}
            <p className="case-text">{item.description}</p>
            {/*
             * Viser gjeldende lagret status og fremhever verdien med strong.
             * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
             * React-komponent som mottar verdiene og eventuelle barn.
             */}
            <p>Status: <strong>{item.status}</strong></p>

            {/*
             * Oppretter meldingsdelen bare når meldingslisten har minst ett element.
             * I JSX åpner klammeparentesen et JavaScript-uttrykk. && evaluerer uttrykkene fra venstre. Høyresiden
             * evalueres først hvis uttrykket til venstre er sannhetsaktig.
             */}
            {item.messages.length > 0 && (
                // section grupperer meldingene som hører til dette kortet.
                // Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
                // React-komponent som mottar verdiene og eventuelle barn.
                <section>
                    {/*
                     * Overskriften identifiserer den påfølgende meldingslisten.
                     * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
                     * React-komponent som mottar verdiene og eventuelle barn.
                     */}
                    <h4>Meldinger i saken</h4>
                    {/*
                     * map kjører én gang per lagrede melding og bygger én JSX-blokk for hver.
                     * I JSX åpner klammeparentesen et JavaScript-uttrykk. Pilen skiller parameterne fra funksjonskroppen.
                     * Funksjonen kan lese variablene i det omsluttende omfanget der den er definert.
                     */}
                    {item.messages.map(message => {
                        // Gjør SQLite-tidsstempelet ISO-lignende ved å erstatte mellomrommet med T og angi UTC med Z.
                        // Parentesene i message.created_at.replace avgrenser argumentene. Resultatet lagres som utcTimestamp med
                        // const, slik at de neste stegene kan bruke samme verdi uten å tildele bindingen på nytt.
                        const utcTimestamp = message.created_at.replace(' ', 'T') + 'Z'
                        // Tolker UTC-strengen som et Date-objekt og formaterer den lokalt med norsk bokmål.
                        // Parentesene i Date avgrenser argumentene. Resultatet lagres som localTime med const, slik at de neste
                        // stegene kan bruke samme verdi uten å tildele bindingen på nytt.
                        const localTime = new Date(utcTimestamp).toLocaleString('nb-NO')

                        // Returnerer elementet for denne ene meldingen til map.
                        // Parentesen holder flerlinjeuttrykket sammen med return. Hele uttrykket gir funksjonens resultat selv om
                        // JSX begynner på neste linje.
                        return (
                            // Bruker meldings-ID som React-nøkkel for å gjenkjenne meldingen ved neste oppdatering.
                            // Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
                            // React-komponent som mottar verdiene og eventuelle barn.
                            <div key={message.id}>
                                {/*
                                 * Fremhever avsenderens visningsnavn og viser deretter det lokalformaterte tidspunktet.
                                 * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
                                 * React-komponent som mottar verdiene og eventuelle barn.
                                 */}
                                <p><strong>{message.author}</strong> · {localTime}</p>
                                {/*
                                 * Viser meldingsteksten med samme håndtering av linjeskift som saksbeskrivelsen.
                                 * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
                                 * React-komponent som mottar verdiene og eventuelle barn.
                                 */}
                                <p className="case-text">{message.body}</p>
                            {/*
                             * Lukker beholderen etter innholdet.
                             * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
                             * som kommer etter tilhører det ytre nivået.
                             */}
                            </div>
                        // Avslutter det parentesinnpakkede uttrykket.
                        // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
                        // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
                        )
                    /*
                     * Avslutter map og setter resultatet inn blant JSX-barna.
                     * Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
                     * lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
                     */
                    })}
                {/*
                 * Lukker seksjonen etter innholdet.
                 * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
                 * som kommer etter tilhører det ytre nivået.
                 */}
                </section>
            /*
             * Avslutter det betingede uttrykket som styrer om denne delen vises.
             * Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
             * lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
             */
            )}

            {/*
             * Viser administratorhandlinger når App sendte et handlingsobjekt.
             * I JSX åpner klammeparentesen et JavaScript-uttrykk. && evaluerer uttrykkene fra venstre. Høyresiden
             * evalueres først hvis uttrykket til venstre er sannhetsaktig.
             */}
            {adminActions && (
                // Grupperer kontrollene som CSS kan fordele på én eller flere rader.
                // Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
                // React-komponent som mottar verdiene og eventuelle barn.
                <div className="case-actions">
                    {/*
                     * Deaktiverer handlingen mens busy er sann. Ved klikk får onEdit hele saksobjektet som skjemaet fylles med.
                     * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
                     * React-komponent som mottar verdiene og eventuelle barn. Pilen skiller parameterne fra funksjonskroppen.
                     * Funksjonen kan lese variablene i det omsluttende omfanget der den er definert.
                     */}
                    <button type="button" disabled={busy} onClick={() => adminActions.onEdit(item)}>
                        {/*
                         * Navngir knappen som åpner redigeringsskjemaet for denne saken.
                         * Teksten står som barn av button og blir både synlig tekst og normalt det tilgjengelige navnet.
                         * Handlingens callback hører til onClick på starttaggen.
                         */}
                        Rediger sak
                    {/*
                     * Lukker knappen etter innholdet.
                     * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
                     * som kommer etter tilhører det ytre nivået.
                     */}
                    </button>
                    {/*
                     * Kobler etikett og statusvelger ved å plassere select inne i label.
                     * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
                     * React-komponent som mottar verdiene og eventuelle barn.
                     */}
                    <label>
                        {/*
                         * Viser feltets navn og beholder et mellomrom rett før velgeren.
                         * Den siterte strengen inne i klammeparentesene inneholder nøyaktig ett mellomrom. React beholder det selv
                         * om linjeskiftet og innrykket mellom JSX-barna ryddes bort.
                         */}
                        Status{' '}
                        {/*
                         * Viser sakens lagrede status og sender brukerens valg til handleChangeStatus når velgeren er aktiv.
                         * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
                         * React-komponent som mottar verdiene og eventuelle barn.
                         */}
                        <select disabled={busy} value={item.status} onChange={handleChangeStatus}>
                            {/*
                             * Lager ett valg per status. React bruker statusen som key, og nettleseren bruker teksten som verdi.
                             * I JSX åpner klammeparentesen et JavaScript-uttrykk. Pilen skiller parameterne fra funksjonskroppen.
                             * Funksjonen kan lese variablene i det omsluttende omfanget der den er definert.
                             */}
                            {caseStatuses.map(status => <option key={status}>{status}</option>)}
                        {/*
                         * Lukker valglisten etter innholdet.
                         * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
                         * som kommer etter tilhører det ytre nivået.
                         */}
                        </select>
                    {/*
                     * Lukker etiketten etter innholdet.
                     * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
                     * som kommer etter tilhører det ytre nivået.
                     */}
                    </label>
                    {/*
                     * Kobler etikett og prioritetsvelger ved å legge velgeren i label.
                     * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
                     * React-komponent som mottar verdiene og eventuelle barn.
                     */}
                    <label>
                        {/*
                         * Viser feltets navn, fulgt av et eksplisitt mellomrom før velgeren.
                         * Den siterte strengen inne i klammeparentesene inneholder nøyaktig ett mellomrom. React beholder det selv
                         * om linjeskiftet og innrykket mellom JSX-barna ryddes bort.
                         */}
                        Prioritet{' '}
                        {/*
                         * Prioritetsvelgeren viser lagret prioritet og sender nye valg til App.
                         * Dette er starttaggen. Linjene fram til > eller /> er attributter i JSX. Klammeparenteser setter inn en
                         * JavaScript-verdi, mens tekst i anførselstegn gis direkte som streng.
                         * disabled kobler deaktivering til busy-tilstanden som App setter under API-kall.
                         * Når verdien er true hindrer nettleseren interaksjon med kontrollen. Når den blir false igjen, kan
                         * brukeren utføre handlingen.
                         * value viser prioriteten som er lagret i dette saksobjektet.
                         * Verdien følger den gjeldende tilstanden som React gjengir. Hendelsesfunksjonen brukes til å be om en
                         * oppdatering når brukeren velger noe annet.
                         * onChange sender kortets saks-ID og verdien fra valgt option til funksjonen for prioritetsendring.
                         * Egenskapen får selve funksjonen. React kaller den ved endring og gir tilgang til valget via hendelsens
                         * target.
                         * Slutten av starttaggen skiller attributtene fra eventuelle barn i elementet.
                         */}
                        <select
                            disabled={busy}
                            value={item.priority}
                            onChange={event => adminActions.onChangePriority(item.id, event.target.value)}
                        >
                            {/*
                             * Lager ett option-element med egen nøkkel og synlig tekst for hver tillatte prioritet.
                             * I JSX åpner klammeparentesen et JavaScript-uttrykk. Pilen skiller parameterne fra funksjonskroppen.
                             * Funksjonen kan lese variablene i det omsluttende omfanget der den er definert.
                             */}
                            {casePriorities.map(priority => <option key={priority}>{priority}</option>)}
                        {/*
                         * Lukker valglisten etter innholdet.
                         * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
                         * som kommer etter tilhører det ytre nivået.
                         */}
                        </select>
                    {/*
                     * Lukker etiketten etter innholdet.
                     * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
                     * som kommer etter tilhører det ytre nivået.
                     */}
                    </label>
                    {/*
                     * Deaktiverer sletteknappen under API-arbeid. Klikk starter handleRemove og dens bekreftelsesdialog.
                     * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
                     * React-komponent som mottar verdiene og eventuelle barn.
                     */}
                    <button type="button" disabled={busy} onClick={handleRemove}>
                        {/*
                         * Navngir slettehandlingen som påvirker saken og tilhørende meldinger.
                         * Teksten står som barn av button og blir både synlig tekst og normalt det tilgjengelige navnet.
                         * Handlingens callback hører til onClick på starttaggen.
                         */}
                        Slett sak
                    {/*
                     * Lukker knappen etter innholdet.
                     * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
                     * som kommer etter tilhører det ytre nivået.
                     */}
                    </button>
                {/*
                 * Lukker beholderen etter innholdet.
                 * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
                 * som kommer etter tilhører det ytre nivået.
                 */}
                </div>
            /*
             * Avslutter det betingede uttrykket som styrer om denne delen vises.
             * Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
             * lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
             */
            )}
            {/*
             * Kobler meldingsskjemaets innsending til handleSendMessage og formens layout til CSS-klassen.
             * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
             * React-komponent som mottar verdiene og eventuelle barn.
             */}
            <form className="case-message-form" onSubmit={handleSendMessage}>
                {/*
                 * htmlFor kobler etiketten til kortets unike felt-ID, og messageLabel gir teksten for riktig rolle.
                 * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
                 * React-komponent som mottar verdiene og eventuelle barn.
                 */}
                <label htmlFor={messageFieldId}>{messageLabel}</label>
                {/*
                 * Feltet kalles message i FormData, er påkrevd, har maks 5000 tegn og låses mens handlingen pågår.
                 * Skråstreken før > lukker taggen i samme uttrykk. Egenskaper kan derfor sendes inn selv om taggen ikke
                 * omslutter noen barn.
                 */}
                <textarea id={messageFieldId} name="message" maxLength={5000} required disabled={busy} />
                {/*
                 * Knappens standardtype sender skjemaet. Den er deaktivert mens busy er sann.
                 * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
                 * React-komponent som mottar verdiene og eventuelle barn.
                 */}
                <button disabled={busy}>Send melding</button>
            {/*
             * Lukker skjemaet etter innholdet.
             * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
             * som kommer etter tilhører det ytre nivået.
             */}
            </form>
        {/*
         * Lukker sakskortet etter innholdet.
         * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
         * som kommer etter tilhører det ytre nivået.
         */}
        </article>
    // Avslutter det parentesinnpakkede uttrykket.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    )
// Avslutter funksjonen CaseCard.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Standardeksporterer kortet slik at CaseList kan importere og vise ett per sak.
// export gjør verdien tilgjengelig for andre moduler gjennom ES-modulsystemet. Importøren får den samme
// deklarerte verdien ved å bruke standardimport eller samsvarende navngitt import.
export default CaseCard
