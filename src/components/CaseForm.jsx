// Laster CSS som styrer skjemaboksen, avstanden mellom feltene og utseendet til knappene.
// Dette er en import for sideeffekten av å laste ../css/CaseForm.css. Vite tar inn reglene i byggingen og
// nettleseren bruker dem når HTML-elementene matcher velgerne i filen.
import '../css/CaseForm.css'

// Pakker ut en eventuell redigeringssak, opptattstatus og funksjonene App har gitt for lagring og avbrudd.
// Props destruktureres i parameterlisten. editingCase fyller inn startverdier ved redigering, busy
// kontrollerer knappene, og funksjonene onSave og onCancel lar App bestemme hvordan innsending og avbrudd
// håndteres.
function CaseForm({ editingCase, busy, onSave, onCancel }) {
    // Boolean gir true når et saksobjekt er valgt og false når skjemaet brukes til oppretting.
    // Parentesene i Boolean avgrenser argumentene. Resultatet lagres som isEditing med const, slik at de neste
    // stegene kan bruke samme verdi uten å tildele bindingen på nytt.
    const isEditing = Boolean(editingCase)
    // Navnet er påkrevd for nye saker og ved redigering av saker som har et lagret innsendernavn.
    // JavaScript evaluerer høyresiden før den binder resultatet til requiresRequesterName. const sikrer at
    // dette lokale navnet peker på samme resultat resten av omfanget. || går videre til høyresiden hvis
    // venstresiden er falskaktig. Dette gir enten et ekstra testvilkår eller en reserveverdi, avhengig av
    // uttrykkene.
    const requiresRequesterName = !isEditing || Boolean(editingCase.requesterName)

    // Tar imot skjemahendelsen og lar funksjonen vente på lagringsresultatet med await.
    // React kaller funksjonen med submit-hendelsen. FormData leses fra skjemaet før await, og funksjonen lager
    // objektet som App skal sende til API-et. Lagringsresultatet bestemmer om de innskrevne verdiene
    // nullstilles.
    async function handleSubmit(event) {
        // Hindrer at nettleseren sender skjemaet som en vanlig navigering når brukeren trykker Lagre.
        // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
        // at virkningen skjer på riktig sted i den omkringliggende blokken.
        event.preventDefault()
        // Henter selve form-elementet fra currentTarget før funksjonen begynner å vente.
        // JavaScript evaluerer høyresiden før den binder resultatet til form. const sikrer at dette lokale navnet
        // peker på samme resultat resten av omfanget.
        const form = event.currentTarget
        // FormData samler feltene under navnene som er satt med name i JSX.
        // Parentesene i FormData avgrenser argumentene. Resultatet lagres som fields med const, slik at de neste
        // stegene kan bruke samme verdi uten å tildele bindingen på nytt.
        const fields = new FormData(form)
        // Henter navnefeltet og fjerner blanktegn foran og bak teksten.
        // Parentesene i fields.get avgrenser argumentene. Resultatet lagres som requesterName med const, slik at de
        // neste stegene kan bruke samme verdi uten å tildele bindingen på nytt. trim lager en streng uten blanktegn
        // i endene og lar tegnene inne i teksten stå. Den opprinnelige strengen endres ikke. Punktum velger
        // get-metoden på objektet til venstre, og parentesene avgrenser argumentene som sendes til metoden.
        const requesterName = fields.get('requesterName').trim()
        // Begynner objektet som App sender til API-et ved lagring.
        // JavaScript evaluerer høyresiden før den binder resultatet til values. const sikrer at dette lokale navnet
        // peker på samme resultat resten av omfanget.
        const values = {
            // Legger inn feltverdien med name title under nøkkelen som API-et forventer.
            // Punktum velger get-metoden på objektet til venstre, og parentesene avgrenser argumentene som sendes til
            // metoden.
            title: fields.get('title'),
            // Legger inn verdien fra tekstområdet under description. Serveren validerer feltet før lagring.
            // Punktum velger get-metoden på objektet til venstre, og parentesene avgrenser argumentene som sendes til
            // metoden.
            description: fields.get('description')
        // Avslutter blokken eller objektet som ble åpnet på dette nivået.
        // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
        // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
        }

        // Legger navnet ved når noen har skrevet det inn eller skjemaet krever det.
        // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
        // resultat fører til at den tilknyttede handlingen kjøres. || går videre til høyresiden hvis venstresiden
        // er falskaktig. Dette gir enten et ekstra testvilkår eller en reserveverdi, avhengig av uttrykkene.
        if (requesterName || requiresRequesterName) {
            // Setter requesterName på samme objekt som allerede inneholder tittel og beskrivelse.
            // Punktum velger requesterName-egenskapen på skjemaobjektet. Tildelingen oppretter nøkkelen med den
            // trimmede teksten slik at JSON senere inneholder den når regelen i if tillater det.
            values.requesterName = requesterName
        // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
        // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
        // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
        }

        // Venter på App sin lagringsfunksjon, som returnerer true ved vellykket oppretting eller oppdatering.
        // JavaScript evaluerer høyresiden før den binder resultatet til saved. const sikrer at dette lokale navnet
        // peker på samme resultat resten av omfanget. await gir kontroll tilbake mens løftet venter. Deretter
        // fortsetter funksjonen med resultatet eller kaster feilen inn i den nærmeste relevante catch-blokken.
        const saved = await onSave(values)
        // Kontrollerer svaret før skjemaet kan tømme eller gjenopprette feltene.
        // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
        // resultat fører til at den tilknyttede handlingen kjøres.
        if (saved) {
            // Gjenoppretter skjemaets startverdier. Ved ny sak er det tomme felter.
            // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
            // at virkningen skjer på riktig sted i den omkringliggende blokken.
            form.reset()
        // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
        // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
        // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
        }
    // Avslutter funksjonen handleSubmit.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Returnerer JSX for skjemaet som brukes i begge modi.
    // Parentesen holder flerlinjeuttrykket sammen med return. Hele uttrykket gir funksjonens resultat selv om
    // JSX begynner på neste linje.
    return (
        // Bruker case-form til utseende og handleSubmit til å ta imot innsendingen.
        // Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
        // React-komponent som mottar verdiene og eventuelle barn.
        <form className="case-form" onSubmit={handleSubmit}>
            {/*
             * Viser overskrift ut fra om skjemaet har fått en redigeringssak.
             * Spørsmålstegnet og kolon danner et ternært uttrykk. Testen står før ?, verdien ved sant står mellom ? og
             * :, og reservegrenen står etter kolon. JavaScript evaluerer bare grenen som testen velger.
             */}
            <h2>{isEditing ? 'Rediger sak' : 'Opprett ny sak'}</h2>

            {/*
             * Knytter etiketten for navn til feltet med ID requesterName.
             * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
             * React-komponent som mottar verdiene og eventuelle barn.
             */}
            <label htmlFor="requesterName">Innsenders navn</label>
            {/*
             * Tekstfeltet samler innsenderens navn ved oppretting eller redigering.
             * Dette er starttaggen. Linjene fram til > eller /> er attributter i JSX. Klammeparenteser setter inn en
             * JavaScript-verdi, mens tekst i anførselstegn gis direkte som streng.
             * id gir label en konkret kontroll å peke på.
             * id identifiserer elementet i dokumentet. Den samme verdien i htmlFor gjør at etiketten viser til akkurat
             * denne kontrollen.
             * name bestemmer nøkkelen FormData bruker til å hente navnet.
             * name er nøkkelen som FormData bruker ved innsending. id har en egen oppgave i DOM-en.
             * Ber nettleseren foreslå personnavn ved oppretting og slå av autofullføring ved redigering.
             * Verdien er et hint til nettleserens utfylling. Det ternære uttrykket velger bare den aktuelle av de to
             * grenene.
             * Bruker lagret navn hvis det finnes. Valgfri kjeding og ?? gir tom streng når sak eller navn mangler.
             * defaultValue setter den opprinnelige verdien. Etter montering håndterer nettleseren det brukeren skriver,
             * og FormData leser gjeldende innhold.
             * Begrenser navnet til 120 tegn i nettleseren, samme grense som API-et sjekker.
             * Tallet sendes som en JavaScript-verdi med klammeparenteser. Nettleseren bruker det som grense for tekst
             * som skrives inn i feltet.
             * Lar nettleseren kreve navnet bare i tilfellene beskrevet av requiresRequesterName.
             * required slår på den innebygde skjemasjekken når attributtet er sant. API-et validerer verdien separat
             * ved mottak.
             * Slutten av starttaggen skiller attributtene fra eventuelle barn i elementet.
             */}
            <input
                id="requesterName"
                name="requesterName"
                autoComplete={isEditing ? 'off' : 'name'}
                defaultValue={editingCase?.requesterName ?? ''}
                maxLength={120}
                required={requiresRequesterName}
            />

            {/*
             * Knytter tittelfeltets etikett til kontrollen med samme ID.
             * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
             * React-komponent som mottar verdiene og eventuelle barn.
             */}
            <label htmlFor="title">Tittel</label>
            {/*
             * En vanlig input samler den korte tittelen på saken.
             * Dette er starttaggen. Linjene fram til > eller /> er attributter i JSX. Klammeparenteser setter inn en
             * JavaScript-verdi, mens tekst i anførselstegn gis direkte som streng.
             * id samsvarer med htmlFor på etiketten.
             * id identifiserer elementet i dokumentet. Den samme verdien i htmlFor gjør at etiketten viser til akkurat
             * denne kontrollen.
             * name brukes av FormData og matcher nøkkelen i innsendingen.
             * name er nøkkelen som FormData bruker ved innsending. id har en egen oppgave i DOM-en.
             * Bruker lagret tittel som startverdi hvis editingCase finnes.
             * defaultValue setter den opprinnelige verdien. Etter montering håndterer nettleseren det brukeren skriver,
             * og FormData leser gjeldende innhold.
             * maxLength begrenser tittelen til 120 tegn i nettleseren.
             * Tallet sendes som en JavaScript-verdi med klammeparenteser. Nettleseren bruker det som grense for tekst
             * som skrives inn i feltet.
             * required ber nettleseren stoppe innsending når tittelfeltet er tomt.
             * required slår på den innebygde skjemasjekken når attributtet er sant. API-et validerer verdien separat
             * ved mottak.
             * Slutten av starttaggen skiller attributtene fra eventuelle barn i elementet.
             */}
            <input
                id="title"
                name="title"
                defaultValue={editingCase?.title}
                maxLength={120}
                required
            />

            {/*
             * Knytter etiketten til tekstområdet for beskrivelse.
             * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
             * React-komponent som mottar verdiene og eventuelle barn.
             */}
            <label htmlFor="description">Beskrivelse</label>
            {/*
             * textarea gir plass til en beskrivelse som går over flere linjer.
             * Dette er starttaggen. Linjene fram til > eller /> er attributter i JSX. Klammeparenteser setter inn en
             * JavaScript-verdi, mens tekst i anførselstegn gis direkte som streng.
             * id gir etiketten et mål og gjør at klikk på etiketten kan fokusere feltet.
             * id identifiserer elementet i dokumentet. Den samme verdien i htmlFor gjør at etiketten viser til akkurat
             * denne kontrollen.
             * name brukes som nøkkel når handleSubmit leser beskrivelsen med FormData.
             * name er nøkkelen som FormData bruker ved innsending. id har en egen oppgave i DOM-en.
             * Fyller feltet med lagret beskrivelse ved redigering. Ved oppretting finnes det ingen startverdi.
             * defaultValue setter den opprinnelige verdien. Etter montering håndterer nettleseren det brukeren skriver,
             * og FormData leser gjeldende innhold.
             * Setter 5000 som nettleserens tegnbegrensning, i samsvar med serverens feltgrense.
             * Tallet sendes som en JavaScript-verdi med klammeparenteser. Nettleseren bruker det som grense for tekst
             * som skrives inn i feltet.
             * required gjør at kontrollen må ha en verdi for å kunne sende skjemaet.
             * required slår på den innebygde skjemasjekken når attributtet er sant. API-et validerer verdien separat
             * ved mottak.
             * Slutten av starttaggen skiller attributtene fra eventuelle barn i elementet.
             */}
            <textarea
                id="description"
                name="description"
                defaultValue={editingCase?.description}
                maxLength={5000}
                required
            />

            {/*
             * Knappen sender skjemaet med standardtypen submit og er deaktivert mens API-kallet pågår.
             * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
             * React-komponent som mottar verdiene og eventuelle barn.
             */}
            <button disabled={busy}>
                {/*
                 * Velger teksten som forklarer om klikket oppretter en ny sak eller lagrer endringer.
                 * Spørsmålstegnet og kolon danner et ternært uttrykk. Testen står før ?, verdien ved sant står mellom ? og
                 * :, og reservegrenen står etter kolon. JavaScript evaluerer bare grenen som testen velger.
                 */}
                {isEditing ? 'Lagre endringer' : 'Opprett sak'}
            {/*
             * Lukker knappen etter innholdet.
             * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
             * som kommer etter tilhører det ytre nivået.
             */}
            </button>

            {/*
             * Viser avbrytknappen bare hvis det finnes en sak som er i redigeringsmodus.
             * I JSX åpner klammeparentesen et JavaScript-uttrykk. && evaluerer uttrykkene fra venstre. Høyresiden
             * evalueres først hvis uttrykket til venstre er sannhetsaktig.
             */}
            {isEditing && (
                // type button unngår innsending. onClick kaller App sitt avbrudd og busy styrer om knappen kan trykkes.
                // Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
                // React-komponent som mottar verdiene og eventuelle barn.
                <button type="button" onClick={onCancel} disabled={busy}>
                    {/*
                     * Teksten identifiserer handlingen som lukker redigeringsmodusen.
                     * Teksten står som barn av button og blir både synlig tekst og normalt det tilgjengelige navnet.
                     * Handlingens callback hører til onClick på starttaggen.
                     */}
                    Avbryt
                {/*
                 * Lukker knappen etter innholdet.
                 * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
                 * som kommer etter tilhører det ytre nivået.
                 */}
                </button>
            /*
             * Avslutter det betingede uttrykket som styrer om denne delen vises.
             * Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
             * lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
             */
            )}
        {/*
         * Lukker skjemaet etter innholdet.
         * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
         * som kommer etter tilhører det ytre nivået.
         */}
        </form>
    // Avslutter det parentesinnpakkede uttrykket.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    )
// Avslutter funksjonen CaseForm.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Standardeksporterer CaseForm slik at App kan gjenbruke skjemaet i begge modi.
// export gjør verdien tilgjengelig for andre moduler gjennom ES-modulsystemet. Importøren får den samme
// deklarerte verdien ved å bruke standardimport eller samsvarende navngitt import.
export default CaseForm
