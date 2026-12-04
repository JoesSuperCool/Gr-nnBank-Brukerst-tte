// Importerer de delte statusverdiene som filtrering, visning og API-validering bygger på.
// Klammeparentesene ber om navngitte eksporter fra ../caseStatuses.js. Navnene i klammeparentesene bindes
// lokalt, og modulen kan gjenbruke dem direkte uten å skrive sin egen implementasjon.
import { caseStatuses } from '../caseStatuses.js'
// Importerer CSS for knappene og markeringen av aktivt filter.
// Dette er en import for sideeffekten av å laste ../css/CaseFilter.css. Vite tar inn reglene i byggingen og
// nettleseren bruker dem når HTML-elementene matcher velgerne i filen.
import '../css/CaseFilter.css'

// Pakker ut filterverdien fra App og funksjonen som kan endre den.
// filter gir gjeldende statusvalg, og setFilter er funksjonen som oppdaterer verdien i App. Listen over
// valgene kommer fra den delte statuslisten pluss Alle. Returverdien er JSX med én knapp per valg.
function CaseFilter({ filter, setFilter }) {
    // Lager en liste med Alle først og deretter hver saksstatus fra den delte listen.
    // JavaScript evaluerer høyresiden før den binder resultatet til filterOptions. const sikrer at dette lokale
    // navnet peker på samme resultat resten av omfanget. Tre prikker sprer eksisterende data inn i en ny liste
    // eller et nytt objekt. Kopien er grunn, så underliggende objekter beholdes som referanser.
    const filterOptions = ['Alle', ...caseStatuses]

    // Returnerer beholderen som samler statusfilterets knapper.
    // Parentesen holder flerlinjeuttrykket sammen med return. Hele uttrykket gir funksjonens resultat selv om
    // JSX begynner på neste linje.
    return (
        // Gir beholderen CSS-klassen som fordeler knappene med jevn avstand og lar dem brytes over flere rader.
        // Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
        // React-komponent som mottar verdiene og eventuelle barn.
        <div className="case-filter">
            {/*
             * map bygger én knapp per filterverdi i rekkefølgen den står i listen.
             * I JSX åpner klammeparentesen et JavaScript-uttrykk. Pilen skiller parameterne fra funksjonskroppen.
             * Funksjonen kan lese variablene i det omsluttende omfanget der den er definert.
             */}
            {filterOptions.map(status => {
                // Sammenligner knappens status med valgt filter. Resultatet brukes for stil og tilgjengelighet.
                // JavaScript evaluerer høyresiden før den binder resultatet til isActive. const sikrer at dette lokale
                // navnet peker på samme resultat resten av omfanget. === krever samme verdi og type, så motoren konverterer
                // ingen av sidene før sammenligningen.
                const isActive = filter === status
                // Viser Alle saker for samlefilteret og selve statusnavnet for de andre knappene.
                // Spørsmålstegnet og kolon danner et ternært uttrykk. Testen står før ?, verdien ved sant står mellom ? og
                // :, og reservegrenen står etter kolon. JavaScript evaluerer bare grenen som testen velger.
                const label = status === 'Alle' ? 'Alle saker' : status

                // Returnerer én knapp fra denne kjøringen av map.
                // Parentesen holder flerlinjeuttrykket sammen med return. Hele uttrykket gir funksjonens resultat selv om
                // JSX begynner på neste linje.
                return (
                    /*
                     * Bygger en knapp som kan velge denne statusen og angi om den er aktiv.
                     * Dette er starttaggen. Linjene fram til > eller /> er attributter i JSX. Klammeparenteser setter inn en
                     * JavaScript-verdi, mens tekst i anførselstegn gis direkte som streng.
                     * key bruker statusverdien som stabil identitet i Reacts liste.
                     * key leses av React for å koble JSX-elementet til en eksisterende instans. Den sendes ikke som en vanlig
                     * prop til funksjonen.
                     * type button sørger for at klikket oppfører seg som en knapp uten skjemainnsending.
                     * button skiller vanlige klikk fra nettleserens standardinnsending i en form.
                     * aria-pressed formidler aktiv eller inaktiv knapp til hjelpemidler.
                     * Denne ARIA-egenskapen formidler om knappen representerer aktivt valg. Klassen nedenfor gir den synlige
                     * markeringen.
                     * Legger til CSS-klassen active bare på den valgte knappen.
                     * React oversetter className til HTML-attributtet class. CSS bruker klassen som inngang til knappens valgte
                     * stil.
                     * onClick venter på klikk før den sender statusen tilbake til App.
                     * Her gis React en callback, slik at tilstandsendringen skjer ved klikk. Verdier fra gjengivelsen er
                     * tilgjengelige i callbacken.
                     * Slutten av starttaggen skiller attributtene fra eventuelle barn i elementet.
                     */
                    <button
                        key={status}
                        type="button"
                        aria-pressed={isActive}
                        className={isActive ? 'active' : ''}
                        onClick={() => setFilter(status)}
                    >
                        {/*
                         * Setter etiketten som knappens synlige tekst.
                         * Klammeparentesene gjør label til en verdivariabel i JSX. React viser resultatet som knappens tekst, slik
                         * at én knappemal fungerer for flere valg.
                         */}
                        {label}
                    {/*
                     * Lukker knappen etter innholdet.
                     * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
                     * som kommer etter tilhører det ytre nivået.
                     */}
                    </button>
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
         * Lukker beholderen etter innholdet.
         * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
         * som kommer etter tilhører det ytre nivået.
         */}
        </div>
    // Avslutter det parentesinnpakkede uttrykket.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    )
// Avslutter funksjonen CaseFilter.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Standardeksporterer filterkomponenten for import i App.
// export gjør verdien tilgjengelig for andre moduler gjennom ES-modulsystemet. Importøren får den samme
// deklarerte verdien ved å bruke standardimport eller samsvarende navngitt import.
export default CaseFilter
