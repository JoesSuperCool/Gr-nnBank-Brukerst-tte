// Importerer kortkomponenten som viser én sak om gangen.
// CaseCard blir det lokale navnet på standardeksporten fra ./CaseCard.jsx. Stien begynner med punktum og
// tolkes relativt til denne filen.
import CaseCard from './CaseCard.jsx'
// Laster CSS som plasserer kortene under hverandre.
// Dette er en import for sideeffekten av å laste ../css/CaseList.css. Vite tar inn reglene i byggingen og
// nettleseren bruker dem når HTML-elementene matcher velgerne i filen.
import '../css/CaseList.css'

// Pakker ut den synlige listen, valgfrie administratorhandlinger, meldingsfunksjonen og felles opptattstatus.
// cases er listen etter behandling i App. De øvrige egenskapene sendes videre til hvert kort, slik at
// listen kan konsentrere seg om å gjengi kort eller vise tomtilstanden. React bruker ID-en til å holde styr
// på hvilke kort som faktisk er de samme.
function CaseList({ cases, adminActions, onSendMessage, busy }) {
    // Returnerer JSX for sakslisten og tomtilstanden.
    // Parentesen holder flerlinjeuttrykket sammen med return. Hele uttrykket gir funksjonens resultat selv om
    // JSX begynner på neste linje.
    return (
        // Bruker et section-element for å samle kortene. CSS-klassen styler plassering og avstand.
        // Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
        // React-komponent som mottar verdiene og eventuelle barn.
        <section className="case-list">
            {/*
             * Viser tomtilstanden når arrayen ikke inneholder saker etter filtrering.
             * I JSX åpner klammeparentesen et JavaScript-uttrykk. && evaluerer uttrykkene fra venstre. Høyresiden
             * evalueres først hvis uttrykket til venstre er sannhetsaktig. === krever samme verdi og type, så motoren
             * konverterer ingen av sidene før sammenligningen.
             */}
            {cases.length === 0 && <p>Ingen saker å vise.</p>}
            {/*
             * map går gjennom alle synlige saker og bygger ett element per saksobjekt.
             * I JSX åpner klammeparentesen et JavaScript-uttrykk. Pilen skiller parameterne fra funksjonskroppen.
             * Funksjonen kan lese variablene i det omsluttende omfanget der den er definert.
             */}
            {cases.map(caseItem => (
                /*
                 * Oppretter et CaseCard med saksdata og de felles funksjonene fra App.
                 * Dette er starttaggen. Linjene fram til > eller /> er attributter i JSX. Klammeparenteser setter inn en
                 * JavaScript-verdi, mens tekst i anførselstegn gis direkte som streng.
                 * key gir React sakens ID som stabil identitet når listen endres.
                 * key leses av React for å koble JSX-elementet til en eksisterende instans. Den sendes ikke som en vanlig
                 * prop til funksjonen.
                 * item er saksobjektet som kortet leser tittel, status og meldinger fra.
                 * Hele saksobjektet blir en prop. Kortet kan lese relaterte felter med punktum uten å få en separat prop
                 * for hvert felt.
                 * adminActions forteller kortet hvilke administratorhandlinger det kan vise og kalle.
                 * Verdien samler App sine callbacker. Mottakeren kan teste om objektet finnes for å vite hvilke kontroller
                 * som skal gjengis.
                 * onSendMessage sender funksjonen videre slik at kortet kan levere saks-ID og meldingstekst.
                 * Callbacken går videre gjennom CaseList til kortet. Kortet gir den saks-ID og meldingstekst når skjemaet
                 * sendes.
                 * busy lar kortet deaktivere skjema og knapper under en felles API-handling.
                 * Verdien går fra App ned i komponenttreet. Barn bruker den til å knytte deaktivering av kontroller til
                 * samme pågående handling.
                 * Slutten av starttaggen skiller attributtene fra eventuelle barn i elementet.
                 */
                <CaseCard
                    key={caseItem.id}
                    item={caseItem}
                    adminActions={adminActions}
                    onSendMessage={onSendMessage}
                    busy={busy}
                />
            /*
             * Avslutter map og setter de ferdige kortene inn i seksjonen.
             * Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
             * lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
             */
            ))}
        {/*
         * Lukker seksjonen etter innholdet.
         * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
         * som kommer etter tilhører det ytre nivået.
         */}
        </section>
    // Avslutter det parentesinnpakkede uttrykket.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    )
// Avslutter funksjonen CaseList.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Standardeksporterer CaseList, som App fyller med resultatet av filtrering og sortering.
// export gjør verdien tilgjengelig for andre moduler gjennom ES-modulsystemet. Importøren får den samme
// deklarerte verdien ved å bruke standardimport eller samsvarende navngitt import.
export default CaseList
