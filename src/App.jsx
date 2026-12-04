// useState lagrer verdier mellom renderinger. useEffect brukes til første innlasting fra API-et etter at komponenten er vist.
// Klammeparentesene ber om navngitte eksporter fra react. Navnene i klammeparentesene bindes lokalt, og
// modulen kan gjenbruke dem direkte uten å skrive sin egen implementasjon.
import { useEffect, useState } from 'react'
// Laster inn stilene for hovedoppsettet, innholdet og tekstfeltene som komponentene deler.
// Dette er en import for sideeffekten av å laste ./App.css. Vite tar inn reglene i byggingen og nettleseren
// bruker dem når HTML-elementene matcher velgerne i filen.
import './App.css'
// Henter toppkomponenten som viser bank- og systemnavn.
// Header blir det lokale navnet på standardeksporten fra ./components/Header.jsx. Stien begynner med
// punktum og tolkes relativt til denne filen.
import Header from './components/Header.jsx'
// Henter skjemaet som både oppretter nye saker og redigerer lagrede saker.
// CaseForm blir det lokale navnet på standardeksporten fra ./components/CaseForm.jsx. Stien begynner med
// punktum og tolkes relativt til denne filen.
import CaseForm from './components/CaseForm.jsx'
// Henter komponenten som gjør den filtrerte sakslisten om til individuelle kort.
// CaseList blir det lokale navnet på standardeksporten fra ./components/CaseList.jsx. Stien begynner med
// punktum og tolkes relativt til denne filen.
import CaseList from './components/CaseList.jsx'
// Henter knappene som lar brukeren velge hvilken status som vises.
// CaseFilter blir det lokale navnet på standardeksporten fra ./components/CaseFilter.jsx. Stien begynner
// med punktum og tolkes relativt til denne filen.
import CaseFilter from './components/CaseFilter.jsx'
// Henter prioritetene i samme rekkefølge som sakene skal sorteres i ved valg av prioritet.
// Klammeparentesene ber om navngitte eksporter fra ./casePriorities.js. Navnene i klammeparentesene bindes
// lokalt, og modulen kan gjenbruke dem direkte uten å skrive sin egen implementasjon.
import { casePriorities } from './casePriorities.js'
// Henter bunnteksten som vises etter hovedinnholdet.
// Footer blir det lokale navnet på standardeksporten fra ./components/Footer.jsx. Stien begynner med
// punktum og tolkes relativt til denne filen.
import Footer from './components/Footer.jsx'
// Henter nettleserens API-klient. Den omsetter handlingene i App til HTTP-kall.
// caseRepository blir det lokale navnet på standardeksporten fra ./repositories/caseRepository.js. Stien
// begynner med punktum og tolkes relativt til denne filen.
import caseRepository from './repositories/caseRepository.js'

// Definerer rotkomponenten som eier saksdata, tilgang og tilstanden komponentene deler.
// React kaller App ved første visning og etter tilstandsendringer. Parentesene er tomme fordi komponenten
// leser sin egen tilstand fremfor props. Den returnerer JSX som React sammenligner med forrige visning, og
// fordeler data og hendelser videre til underkomponentene.
function App() {
    // access er null under innlasting. setAccess lagrer objektet med isAdmin når API-kallene lykkes.
    // Klammeparentesene pakker ut to posisjoner fra useState. access er øyeblikksbildet React gir denne
    // renderingen, og setAccess ber React om en ny rendering med endret verdi. Argumentet null brukes som
    // startverdi ved montering.
    const [access, setAccess] = useState(null)
    // cases starter som en tom array. setCases erstatter eller oppdaterer listen etter lesing og skriving.
    // Klammeparentesene pakker ut to posisjoner fra useState. cases er øyeblikksbildet React gir denne
    // renderingen, og setCases ber React om en ny rendering med endret verdi. Argumentet [] brukes som
    // startverdi ved montering.
    const [cases, setCases] = useState([])
    // Setter Alle som første statusfilter. CaseFilter får setSelectedFilter til å endre valget.
    // Klammeparentesene pakker ut to posisjoner fra useState. selectedFilter er øyeblikksbildet React gir denne
    // renderingen, og setSelectedFilter ber React om en ny rendering med endret verdi. Argumentet 'Alle' brukes
    // som startverdi ved montering.
    const [selectedFilter, setSelectedFilter] = useState('Alle')
    // Velger serverens nyeste-først-rekkefølge ved oppstart. Sorteringsvelgeren kan endre verdien.
    // Klammeparentesene pakker ut to posisjoner fra useState. sortOrder er øyeblikksbildet React gir denne
    // renderingen, og setSortOrder ber React om en ny rendering med endret verdi. Argumentet 'newest' brukes
    // som startverdi ved montering.
    const [sortOrder, setSortOrder] = useState('newest')
    // Starter uten redigert sak. Et klikk på Rediger sak setter verdien til objektet fra CaseCard.
    // Klammeparentesene pakker ut to posisjoner fra useState. editingCase er øyeblikksbildet React gir denne
    // renderingen, og setEditingCase ber React om en ny rendering med endret verdi. Argumentet null brukes som
    // startverdi ved montering.
    const [editingCase, setEditingCase] = useState(null)
    // En tom streng betyr at det ikke finnes en feilmelding å vise. setError setter teksten ved feil.
    // Klammeparentesene pakker ut to posisjoner fra useState. error er øyeblikksbildet React gir denne
    // renderingen, og setError ber React om en ny rendering med endret verdi. Argumentet '' brukes som
    // startverdi ved montering.
    const [error, setError] = useState('')
    // Starter med knappene tilgjengelige. runAction setter busy mens et handlingskall venter på serveren.
    // Klammeparentesene pakker ut to posisjoner fra useState. busy er øyeblikksbildet React gir denne
    // renderingen, og setBusy ber React om en ny rendering med endret verdi. Argumentet false brukes som
    // startverdi ved montering.
    const [busy, setBusy] = useState(false)

    // Valgfri kjeding gir undefined mens access ennå er null, og leser isAdmin når objektet er lastet.
    // JavaScript evaluerer høyresiden før den binder resultatet til isAdmin. const sikrer at dette lokale
    // navnet peker på samme resultat resten av omfanget. Operatoren ?. stopper oppslaget hvis venstresiden er
    // null eller undefined. Dermed kan koden håndtere at den forventede verdien ennå ikke finnes.
    const isAdmin = access?.isAdmin
    // filter lager en ny liste med sakene der funksjonen nedenfor returnerer true.
    // Parentesene i cases.filter avgrenser argumentene. Resultatet lagres som filteredCases med const, slik at
    // de neste stegene kan bruke samme verdi uten å tildele bindingen på nytt. Pilen skiller parameterne fra
    // funksjonskroppen. Funksjonen kan lese variablene i det omsluttende omfanget der den er definert.
    const filteredCases = cases.filter(caseItem => {
        // Tester om brukeren har valgt å vise alle statuser.
        // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
        // resultat fører til at den tilknyttede handlingen kjøres. === krever samme verdi og type, så motoren
        // konverterer ingen av sidene før sammenligningen.
        if (selectedFilter === 'Alle') {
            // Lar denne saken bli med uavhengig av status når filteret er Alle.
            // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
            // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback.
            return true
        // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
        // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
        // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
        }

        // For andre filterverdier tas saken bare med når dens lagrede status er lik valget.
        // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
        // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback. === krever samme verdi
        // og type, så motoren konverterer ingen av sidene før sammenligningen.
        return caseItem.status === selectedFilter
    // Lukker funksjonsblokken eller objektet og fullfører kallet.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    })

    // Endrer bare rekkefølgen for administratorer som har valgt å sortere etter prioritet.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres. && evaluerer uttrykkene fra venstre. Høyresiden
    // evalueres først hvis uttrykket til venstre er sannhetsaktig. === krever samme verdi og type, så motoren
    // konverterer ingen av sidene før sammenligningen.
    if (isAdmin && sortOrder === 'priority') {
        // Sorterer arrayen fra filter ved å sammenligne to saker av gangen.
        // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
        // at virkningen skjer på riktig sted i den omkringliggende blokken. Pilen skiller parameterne fra
        // funksjonskroppen. Funksjonen kan lese variablene i det omsluttende omfanget der den er definert.
        filteredCases.sort((firstCase, secondCase) => {
            // Finner posisjonen til første saks prioritet i listen som begynner med Høy.
            // Parentesene i casePriorities.indexOf avgrenser argumentene. Resultatet lagres som firstRank med const,
            // slik at de neste stegene kan bruke samme verdi uten å tildele bindingen på nytt.
            const firstRank = casePriorities.indexOf(firstCase.priority)
            // Finner andre saks posisjon med samme rangering.
            // Parentesene i casePriorities.indexOf avgrenser argumentene. Resultatet lagres som secondRank med const,
            // slik at de neste stegene kan bruke samme verdi uten å tildele bindingen på nytt.
            const secondRank = casePriorities.indexOf(secondCase.priority)
            // Negativ differanse gir første sak forrang. Ved null beholdes den relative rekkefølgen fra listen.
            // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
            // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback.
            return firstRank - secondRank
        // Lukker funksjonsblokken eller objektet og fullfører kallet.
        // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
        // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
        })
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Registrerer en effekt som henter rolle og saker etter at App er montert.
    // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
    // at virkningen skjer på riktig sted i den omkringliggende blokken. Pilen skiller parameterne fra
    // funksjonskroppen. Funksjonen kan lese variablene i det omsluttende omfanget der den er definert.
    useEffect(() => {
        // Lar oppryddingen sette flagget til false dersom denne effektkjøringen blir avbrutt.
        // let lar koden tildele active en ny verdi senere i den samme blokken. Det passer her fordi verdien blir
        // kjent eller kan endres underveis.
        let active = true

        // Samler de to API-kallene i en async-funksjon som kan bruke await.
        // Funksjonen er lokal for én effektkjøring og har derfor tilgang til akkurat den kjøringens active-flagg.
        // async gjør at kalleren får et løfte med undefined når arbeidet er ferdig. try/catch omsetter
        // nettverksfeil til en feilmelding, og oppryddingen hindrer at et sent svar oppdaterer en gammel effekt.
        async function loadAccessAndCases() {
            // Legger nettverkskall og oppdatering av tilstand i samme try-blokk.
            // Den åpne klammeparentesen starter området som tilhører den påfølgende catch eller finally. Feil vil
            // derfor følge denne lokale feilhåndteringen.
            try {
                // Venter på svaret fra /api/access, som inneholder isAdmin.
                // JavaScript evaluerer høyresiden før den binder resultatet til currentAccess. const sikrer at dette lokale
                // navnet peker på samme resultat resten av omfanget. await gir kontroll tilbake mens løftet venter.
                // Deretter fortsetter funksjonen med resultatet eller kaster feilen inn i den nærmeste relevante
                // catch-blokken.
                const currentAccess = await caseRepository.getAccess()
                // Henter sakslisten fra /api/cases etter at rollekallet er ferdig.
                // JavaScript evaluerer høyresiden før den binder resultatet til loadedCases. const sikrer at dette lokale
                // navnet peker på samme resultat resten av omfanget. await gir kontroll tilbake mens løftet venter.
                // Deretter fortsetter funksjonen med resultatet eller kaster feilen inn i den nærmeste relevante
                // catch-blokken.
                const loadedCases = await caseRepository.getCases()

                // Oppdaterer tilstanden bare mens denne effektkjøringen fortsatt er aktiv.
                // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
                // resultat fører til at den tilknyttede handlingen kjøres.
                if (active) {
                    // Lagrer listen fra API-et slik at filter og skjemavisning kan bruke den.
                    // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
                    // at virkningen skjer på riktig sted i den omkringliggende blokken.
                    setCases(loadedCases)
                    // Lagrer rollen. Når access er satt kan hovedvisningen vise skjema, filtre og saker.
                    // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
                    // at virkningen skjer på riktig sted i den omkringliggende blokken.
                    setAccess(currentAccess)
                // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
                // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
                // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
                }
            // Fanger avviste API-kall og eventuelle andre feil fra innlastingen.
            // catch overtar kontrollen når det kastes en feil i den tilhørende try-blokken. Et eventuelt parameternavn
            // binder feilen kun inne i denne grenen.
            } catch (error) {
                // Sjekker også aktiv-flagget før en feilmelding kan oppdatere tilstanden.
                // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
                // resultat fører til at den tilknyttede handlingen kjøres.
                if (active) {
                    // Sender feilmeldingens tekst til avsnittet med role alert.
                    // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
                    // at virkningen skjer på riktig sted i den omkringliggende blokken.
                    setError(error.message)
                // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
                // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
                // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
                }
            // Avslutter håndteringen av feilen.
            // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
            // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
            }
        // Avslutter funksjonen loadAccessAndCases.
        // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
        // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
        }

        // Starter innlastingen. void gjør det uttrykkelig at effekten ikke returnerer løftet.
        // void evaluerer funksjonskallet og gir deretter undefined som uttrykksverdi. Dermed starter vi arbeidet
        // uten å bruke Promise-objektet som returverdi fra effekten.
        void loadAccessAndCases()
        // Returnerer en oppryddingsfunksjon til React som kjøres når effekten ryddes bort.
        // Parentesen holder flerlinjeuttrykket sammen med return. Hele uttrykket gir funksjonens resultat selv om
        // JSX begynner på neste linje. Pilen skiller parameterne fra funksjonskroppen. Funksjonen kan lese
        // variablene i det omsluttende omfanget der den er definert.
        return () => {
            // Varsler ventende kode om at denne kjøringen ikke lenger skal skrive til tilstanden.
            // Tildelingen skriver til den let-deklarerte variabelen for denne effektkjøringen. De ventende callbackene
            // deler denne bindingen, så et sent resultat vil lese false når det kommer tilbake.
            active = false
        // Avslutter blokken eller objektet som ble åpnet på dette nivået.
        // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
        // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
        }
    // Den tomme avhengighetslisten lar effekten kjøre ved montering. React kan også kjøre en ekstra oppsett- og oppryddingsrunde i utvikling.
    // Klammeparentesen lukker den foregående delen. Eventuelle tegn som følger den, avslutter det omsluttende
    // kallet eller skiller denne delen fra den neste.
    }, [])

    // Tar en funksjon som utfører én API-handling og gir et løfte om true eller false tilbake.
    // action er en funksjon som kalles etter at busy er satt og tidligere feil er ryddet bort. Å sende
    // funksjonen inn utsetter oppstarten til dette punktet. Returløftet gir true ved fullført arbeid og false
    // ved feil, slik at skjemaene kan vite om de skal nullstille feltene.
    async function runAction(action) {
        // Setter busy før handlingen starter, slik at skjema og handlingsknapper kan deaktiveres.
        // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
        // at virkningen skjer på riktig sted i den omkringliggende blokken.
        setBusy(true)
        // Fjerner forrige feilmelding når brukeren starter et nytt forsøk.
        // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
        // at virkningen skjer på riktig sted i den omkringliggende blokken.
        setError('')
        // Kjører handlingen under felles feil- og oppryddingshåndtering.
        // Den åpne klammeparentesen starter området som tilhører den påfølgende catch eller finally. Feil vil
        // derfor følge denne lokale feilhåndteringen.
        try {
            // Kaller funksjonen som ble sendt inn og venter på at dens API-kall og tilstandsendringer er ferdige.
            // await gir kontroll tilbake mens løftet venter. Deretter fortsetter funksjonen med resultatet eller kaster
            // feilen inn i den nærmeste relevante catch-blokken.
            await action()
            // Signaliserer vellykket handling. Skjemaene bruker dette til å nullstille feltene.
            // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
            // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback.
            return true
        // Fanger feil fra den ventede handlingen.
        // catch overtar kontrollen når det kastes en feil i den tilhørende try-blokken. Et eventuelt parameternavn
        // binder feilen kun inne i denne grenen.
        } catch (error) {
            // Lagrer feilmeldingens tekst i tilstand slik at den vises i hovedinnholdet.
            // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
            // at virkningen skjer på riktig sted i den omkringliggende blokken.
            setError(error.message)
            // Rapporterer mislykket handling til kalleren, slik at innskrevet skjematekst kan beholdes.
            // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
            // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback.
            return false
        // finally kjøres både ved vellykket resultat og ved feil, også når try eller catch returnerer.
        // Denne blokken kjøres etter try og eventuell catch før utførelsen fortsetter til kalleren. Derfor passer
        // tilbakestilling av felles tilstand her.
        } finally {
            // Setter busy tilbake til false slik at brukeren kan handle eller prøve på nytt.
            // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
            // at virkningen skjer på riktig sted i den omkringliggende blokken.
            setBusy(false)
        // Avslutter oppryddingen etter handlingen.
        // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
        // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
        }
    // Avslutter funksjonen runAction.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Håndterer klikket på knappen for manuell oppdatering.
    // Klikkhendelsen trenger ingen data, så parameterlisten er tom. Funksjonen gir tilbake løftet fra runAction
    // og bytter hele sakslisten etter et vellykket lesekall. Det valgte filteret brukes fortsatt på den nye
    // listen.
    function handleRefreshCases() {
        // Sender inn en async-funksjon til runAction for å få felles opptatt- og feilhåndtering.
        // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
        // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback. Pilen skiller
        // parameterne fra funksjonskroppen. Funksjonen kan lese variablene i det omsluttende omfanget der den er
        // definert.
        return runAction(async () => {
            // Ber API-et om hele sakslisten på nytt med gjeldende tilgang.
            // JavaScript evaluerer høyresiden før den binder resultatet til refreshedCases. const sikrer at dette
            // lokale navnet peker på samme resultat resten av omfanget. await gir kontroll tilbake mens løftet venter.
            // Deretter fortsetter funksjonen med resultatet eller kaster feilen inn i den nærmeste relevante
            // catch-blokken.
            const refreshedCases = await caseRepository.getCases()
            // Erstatter lokal saksoversikt med serverens siste liste.
            // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
            // at virkningen skjer på riktig sted i den omkringliggende blokken.
            setCases(refreshedCases)
        // Lukker funksjonsblokken eller objektet og fullfører kallet.
        // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
        // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
        })
    // Avslutter funksjonen handleRefreshCases.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Tar imot verdiene CaseForm samlet fra feltene ved innsending.
    // fields er objektet fra CaseForm med tittel, beskrivelse og eventuelt navn. Valgt editingCase bestemmer om
    // klienten gjør PATCH for en kjent ID eller POST til samlingen. Funksjonen returnerer resultatet fra
    // runAction slik at skjemaet kan reagere på vellykket lagring.
    function handleSaveCase(fields) {
        // Bruker felles opptatt- og feilhåndtering for begge lagringsmåtene.
        // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
        // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback. Pilen skiller
        // parameterne fra funksjonskroppen. Funksjonen kan lese variablene i det omsluttende omfanget der den er
        // definert.
        return runAction(async () => {
            // En valgt redigeringssak betyr at eksisterende sak skal oppdateres.
            // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
            // resultat fører til at den tilknyttede handlingen kjøres.
            if (editingCase) {
                // Venter på PATCH og oppdatering av den lokale listen for den valgte saks-ID-en.
                // await gir kontroll tilbake mens løftet venter. Deretter fortsetter funksjonen med resultatet eller kaster
                // feilen inn i den nærmeste relevante catch-blokken.
                await updateCase(editingCase.id, fields)
                // Fjerner valgt redigeringssak. Skjemaets key går tilbake til new og React monterer opprettingsskjemaet.
                // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
                // at virkningen skjer på riktig sted i den omkringliggende blokken.
                setEditingCase(null)
                // Avslutter handlingen etter redigering, før opprettingskoden.
                // En return uten uttrykk gir undefined og går tilbake til kalleren med én gang. Det hindrer at resten av
                // funksjonen også kjøres etter dette valget.
                return
            // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
            // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
            // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
            }

            // Sender feltene med POST og venter på den lagrede saken med ID og standardverdier.
            // JavaScript evaluerer høyresiden før den binder resultatet til createdCase. const sikrer at dette lokale
            // navnet peker på samme resultat resten av omfanget. await gir kontroll tilbake mens løftet venter.
            // Deretter fortsetter funksjonen med resultatet eller kaster feilen inn i den nærmeste relevante
            // catch-blokken.
            const createdCase = await caseRepository.create(fields)
            // Funksjonsformen får nyeste liste. Spredningen plasserer den opprettede saken før de eksisterende.
            // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
            // at virkningen skjer på riktig sted i den omkringliggende blokken. Tre prikker sprer eksisterende data inn
            // i en ny liste eller et nytt objekt. Kopien er grunn, så underliggende objekter beholdes som referanser.
            // Pilen skiller parameterne fra funksjonskroppen. Funksjonen kan lese variablene i det omsluttende omfanget
            // der den er definert.
            setCases(currentCases => [createdCase, ...currentCases])
            // Velger Alle slik at et tidligere statusvalg ikke skjuler den nye saken.
            // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
            // at virkningen skjer på riktig sted i den omkringliggende blokken.
            setSelectedFilter('Alle')
        // Lukker funksjonsblokken eller objektet og fullfører kallet.
        // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
        // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
        })
    // Avslutter funksjonen handleSaveCase.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Tar en saks-ID og bare feltene som handlingen ønsker å endre.
    // id identifiserer saken, og fields er bare de egenskapene handlingen ønsker å endre. Funksjonen venter på
    // serverens resultat før den planlegger å flette det inn i cases. Feil sendes videre gjennom det avviste
    // løftet til runAction.
    async function updateCase(id, fields) {
        // Venter på PATCH-svaret fra API-et, som inneholder serverens lagrede saksfelter.
        // JavaScript evaluerer høyresiden før den binder resultatet til updatedCase. const sikrer at dette lokale
        // navnet peker på samme resultat resten av omfanget. await gir kontroll tilbake mens løftet venter.
        // Deretter fortsetter funksjonen med resultatet eller kaster feilen inn i den nærmeste relevante
        // catch-blokken.
        const updatedCase = await caseRepository.update(id, fields)
        // Funksjonsformen leser nyeste liste. map kan bytte objektet for én sak og beholde de andre.
        // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
        // at virkningen skjer på riktig sted i den omkringliggende blokken. Pilen skiller parameterne fra
        // funksjonskroppen. Funksjonen kan lese variablene i det omsluttende omfanget der den er definert.
        setCases(currentCases => currentCases.map(caseItem => {
            // Ved treff kopieres gammel sak først og serverfeltene sist. Dermed overstyres endrede felter mens meldingslisten bevares.
            // Spørsmålstegnet og kolon danner et ternært uttrykk. Testen står før ?, verdien ved sant står mellom ? og
            // :, og reservegrenen står etter kolon. JavaScript evaluerer bare grenen som testen velger.
            return caseItem.id === id ? { ...caseItem, ...updatedCase } : caseItem
        // Lukker funksjonsblokken eller objektet og fullfører kallet.
        // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
        // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
        }))
    // Avslutter funksjonen updateCase.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Mottar saks-ID og den valgte statusen fra CaseCard.
    // id og status kommer fra kortets statusvelger. Funksjonen pakker status inn under nøkkelen API-et
    // forventer og returnerer løftet fra den felles handlingsfunksjonen.
    function handleChangeStatus(id, status) {
        // Sender kun statusfeltet til updateCase. runAction sørger for felles opptatt- og feilhåndtering.
        // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
        // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback. Pilen skiller
        // parameterne fra funksjonskroppen. Funksjonen kan lese variablene i det omsluttende omfanget der den er
        // definert.
        return runAction(() => updateCase(id, { status }))
    // Avslutter funksjonen handleChangeStatus.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Mottar saks-ID og den valgte prioriteten fra CaseCard.
    // id kommer fra det viste kortet og priority fra select-verdien. Kortformen { priority } lager objektet som
    // sendes som PATCH, slik at de andre saksfeltene kan beholdes av serveren.
    function handleChangePriority(id, priority) {
        // Sender bare priority i PATCH-oppdateringen, slik at serveren kan beholde de øvrige feltene.
        // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
        // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback. Pilen skiller
        // parameterne fra funksjonskroppen. Funksjonen kan lese variablene i det omsluttende omfanget der den er
        // definert.
        return runAction(() => updateCase(id, { priority }))
    // Avslutter funksjonen handleChangePriority.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Mottar saks-ID-en til en sak brukeren har bekreftet at skal slettes.
    // id kommer fra kortet etter brukerens bekreftelse. Først sendes DELETE, deretter fjernes objektet med
    // samme ID fra React-listen. Funksjonen returnerer resultatet fra runAction og avslutter eventuell
    // redigering av saken.
    function handleRemoveCase(id) {
        // Kjører slettingen med samme opptatt- og feilhåndtering som lagring.
        // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
        // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback. Pilen skiller
        // parameterne fra funksjonskroppen. Funksjonen kan lese variablene i det omsluttende omfanget der den er
        // definert.
        return runAction(async () => {
            // Venter på at API-et faktisk har slettet saken før den fjernes fra React-listen.
            // await gir kontroll tilbake mens løftet venter. Deretter fortsetter funksjonen med resultatet eller kaster
            // feilen inn i den nærmeste relevante catch-blokken.
            await caseRepository.remove(id)
            // filter lager en ny liste med alle saker hvis ID ikke matcher den slettede.
            // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
            // at virkningen skjer på riktig sted i den omkringliggende blokken. !== er den strenge ulikhetssjekken.
            // Ulik type alene er nok til å få true. Pilen skiller parameterne fra funksjonskroppen. Funksjonen kan lese
            // variablene i det omsluttende omfanget der den er definert.
            setCases(currentCases => currentCases.filter(caseItem => caseItem.id !== id))

            // Sjekker om redigeringsskjemaet viser den slettede saken. ?. gir undefined når ingen sak er valgt.
            // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
            // resultat fører til at den tilknyttede handlingen kjøres. Operatoren ?. stopper oppslaget hvis
            // venstresiden er null eller undefined. Dermed kan koden håndtere at den forventede verdien ennå ikke
            // finnes. === krever samme verdi og type, så motoren konverterer ingen av sidene før sammenligningen.
            if (editingCase?.id === id) {
                // Avslutter redigeringen slik at skjemaet går tilbake til oppretting.
                // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
                // at virkningen skjer på riktig sted i den omkringliggende blokken.
                setEditingCase(null)
            // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
            // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
            // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
            }
        // Lukker funksjonsblokken eller objektet og fullfører kallet.
        // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
        // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
        })
    // Avslutter funksjonen handleRemoveCase.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Mottar saks-ID og tekst fra meldingsskjemaet i CaseCard.
    // id velger URL-en og message blir del av JSON-innholdet. Etter POST legges serverens fullstendige
    // meldingsobjekt til riktig sak, slik at klienten bruker serverens tidspunkt og avsender. Det boolske
    // resultatet sendes tilbake til kortet.
    function handleSendMessage(id, message) {
        // Bruker runAction slik at skjemaet får true eller false tilbake etter nettverkskallet.
        // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
        // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback. Pilen skiller
        // parameterne fra funksjonskroppen. Funksjonen kan lese variablene i det omsluttende omfanget der den er
        // definert.
        return runAction(async () => {
            // Sender meldingen til sakens endepunkt og venter på lagret tekst, avsender, ID og tidspunkt.
            // JavaScript evaluerer høyresiden før den binder resultatet til sentMessage. const sikrer at dette lokale
            // navnet peker på samme resultat resten av omfanget. await gir kontroll tilbake mens løftet venter.
            // Deretter fortsetter funksjonen med resultatet eller kaster feilen inn i den nærmeste relevante
            // catch-blokken.
            const sentMessage = await caseRepository.sendMessage(id, message)
            // Går gjennom den nyeste listen med map og lager et nytt saksobjekt kun ved riktig ID.
            // Parentesene avgrenser funksjonskallet og verdiene det får. Funksjonen kjører når denne linjen nås, slik
            // at virkningen skjer på riktig sted i den omkringliggende blokken. Pilen skiller parameterne fra
            // funksjonskroppen. Funksjonen kan lese variablene i det omsluttende omfanget der den er definert.
            setCases(currentCases => currentCases.map(caseItem => {
                // Tester om denne saken tilhører en annen ID enn meldingen ble sendt til.
                // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
                // resultat fører til at den tilknyttede handlingen kjøres. !== er den strenge ulikhetssjekken. Ulik type
                // alene er nok til å få true.
                if (caseItem.id !== id) {
                    // Beholder det opprinnelige objektet når saken ikke mottok meldingen.
                    // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
                    // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback.
                    return caseItem
                // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
                // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
                // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
                }

                // Kopierer den eksisterende meldingslisten og legger det nye svaret sist.
                // JavaScript evaluerer høyresiden før den binder resultatet til messages. const sikrer at dette lokale
                // navnet peker på samme resultat resten av omfanget. Tre prikker sprer eksisterende data inn i en ny liste
                // eller et nytt objekt. Kopien er grunn, så underliggende objekter beholdes som referanser.
                const messages = [...caseItem.messages, sentMessage]
                // Kopierer saksfeltene og erstatter messages med arrayen som også inneholder den nye meldingen.
                // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
                // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback. Tre prikker sprer
                // eksisterende data inn i en ny liste eller et nytt objekt. Kopien er grunn, så underliggende objekter
                // beholdes som referanser.
                return { ...caseItem, messages }
            // Lukker funksjonsblokken eller objektet og fullfører kallet.
            // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
            // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
            }))
        // Lukker funksjonsblokken eller objektet og fullfører kallet.
        // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
        // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
        })
    // Avslutter funksjonen handleSendMessage.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Velger et objekt med administratorhandlinger når isAdmin er sann, ellers null.
    // JavaScript evaluerer høyresiden før den binder resultatet til adminActions. const sikrer at dette lokale
    // navnet peker på samme resultat resten av omfanget.
    const adminActions = isAdmin ? {
        // Gir CaseCard funksjonen som lagrer en valgt sak i App og åpner den i CaseForm.
        // Kolonet kobler navnet på venstre side til verdien på høyre side. Når objektet brukes videre, leses dette
        // feltet ved det samme navnet.
        onEdit: setEditingCase,
        // Kobler statusvelgeren i kortet til handlingen som oppdaterer status via PATCH.
        // Kolonet kobler navnet på venstre side til verdien på høyre side. Når objektet brukes videre, leses dette
        // feltet ved det samme navnet.
        onChangeStatus: handleChangeStatus,
        // Kobler prioritetsvelgeren til handlingen som oppdaterer prioritet via PATCH.
        // Kolonet kobler navnet på venstre side til verdien på høyre side. Når objektet brukes videre, leses dette
        // feltet ved det samme navnet.
        onChangePriority: handleChangePriority,
        // Kobler sletteknappen til funksjonen som sletter på serveren og oppdaterer listen.
        // Kolonet kobler navnet på venstre side til verdien på høyre side. Når objektet brukes videre, leses dette
        // feltet ved det samme navnet.
        onRemove: handleRemoveCase
    // Avslutter handlingsobjektet. Vanlige brukere får null, slik at CaseCard skjuler administratorkontrollene.
    // Klammeparentesen lukker den foregående delen. Eventuelle tegn som følger den, avslutter det omsluttende
    // kallet eller skiller denne delen fra den neste.
    } : null

    // Returnerer JSX for topptekst, hovedinnhold og bunntekst.
    // Parentesen holder flerlinjeuttrykket sammen med return. Hele uttrykket gir funksjonens resultat selv om
    // JSX begynner på neste linje.
    return (
        // Den ytterste beholderen bruker app-klassen, som fordeler sidens innhold vertikalt.
        // Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
        // React-komponent som mottar verdiene og eventuelle barn.
        <div className="app">
            {/*
             * Viser felles topptekst for alle roller.
             * Skråstreken før > lukker taggen i samme uttrykk. Egenskaper kan derfor sendes inn selv om taggen ikke
             * omslutter noen barn.
             */}
            <Header />
            {/*
             * main markerer sidens hovedinnhold. Klassen styrer bredde, marg og vertikal plass.
             * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
             * React-komponent som mottar verdiene og eventuelle barn.
             */}
            <main className="main">
                {/*
                 * Kortslutter når error er tom. Ved tekst viser role alert feilen for brukere og hjelpemidler.
                 * I JSX åpner klammeparentesen et JavaScript-uttrykk. && evaluerer uttrykkene fra venstre. Høyresiden
                 * evalueres først hvis uttrykket til venstre er sannhetsaktig.
                 */}
                {error && <p role="alert">{error}</p>}

                {/*
                 * Viser lasteteksten mens access mangler og det ennå ikke er satt en feil.
                 * I JSX åpner klammeparentesen et JavaScript-uttrykk. && evaluerer uttrykkene fra venstre. Høyresiden
                 * evalueres først hvis uttrykket til venstre er sannhetsaktig.
                 */}
                {!access && !error && <p>Laster …</p>}

                {/*
                 * Viser forsøk-på-nytt-knappen hvis første innlasting feilet før rollen ble satt.
                 * I JSX åpner klammeparentesen et JavaScript-uttrykk. && evaluerer uttrykkene fra venstre. Høyresiden
                 * evalueres først hvis uttrykket til venstre er sannhetsaktig.
                 */}
                {!access && error && (
                    // Knappen utfører en vanlig omlasting, slik at App monteres og innlastingseffekten går på nytt.
                    // Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
                    // React-komponent som mottar verdiene og eventuelle barn. Pilen skiller parameterne fra funksjonskroppen.
                    // Funksjonen kan lese variablene i det omsluttende omfanget der den er definert.
                    <button type="button" onClick={() => window.location.reload()}>
                        {/*
                         * Teksten angir handlingen brukeren kan utføre etter en innlastingsfeil.
                         * Teksten står som barn av button og blir både synlig tekst og normalt det tilgjengelige navnet.
                         * Handlingens callback hører til onClick på starttaggen.
                         */}
                        Prøv igjen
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
                 * Viser saksområdet først når tilgangsobjektet finnes.
                 * I JSX åpner klammeparentesen et JavaScript-uttrykk. && evaluerer uttrykkene fra venstre. Høyresiden
                 * evalueres først hvis uttrykket til venstre er sannhetsaktig.
                 */}
                {access && (
                    // Fragmentet grupperer flere JSX-elementer uten å legge til et ekstra HTML-element.
                    // Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
                    // React-komponent som mottar verdiene og eventuelle barn.
                    <>
                        {/*
                         * CaseForm får nøkkel, valgt sak, opptattstatus og funksjoner for lagring og avbrudd.
                         * Dette er starttaggen. Linjene fram til > eller /> er attributter i JSX. Klammeparenteser setter inn en
                         * JavaScript-verdi, mens tekst i anførselstegn gis direkte som streng.
                         * key er redigert saks ID eller new. Nøkkelbytte får React til å opprette skjemaet på nytt med nye startverdier.
                         * key leses av React for å koble JSX-elementet til en eksisterende instans. Den sendes ikke som en vanlig
                         * prop til funksjonen.
                         * editingCase sender saksobjektet som gir skjemaet innhold ved redigering.
                         * Dette er koblingen mellom valgt saksobjekt i App og feltverdiene i skjemaet. Når verdien mangler, viser
                         * skjemaet opprettingsmodus.
                         * busy gir skjemaet samme opptattstatus som knappene i resten av App.
                         * Verdien går fra App ned i komponenttreet. Barn bruker den til å knytte deaktivering av kontroller til
                         * samme pågående handling.
                         * onSave lar skjemaet levere FormData-verdiene til handleSaveCase og vente på resultatet.
                         * CaseForm kaller funksjonen med objektet fra skjemafeltene. Returverdien avgjør om skjemaets verdier kan
                         * nullstilles.
                         * onCancel nullstiller editingCase slik at brukerens neste innsending oppretter en ny sak.
                         * Dette er en callback som kan kalles uten argumenter. Den endrer hvilken sak App anser som valgt for
                         * redigering.
                         * Slutten av starttaggen skiller attributtene fra eventuelle barn i elementet.
                         */}
                        <CaseForm
                            key={editingCase?.id ?? 'new'}
                            editingCase={editingCase}
                            busy={busy}
                            onSave={handleSaveCase}
                            onCancel={() => setEditingCase(null)}
                        />
                        {/*
                         * Det ternære uttrykket velger overskrift etter rollen som API-et returnerte.
                         * Spørsmålstegnet og kolon danner et ternært uttrykk. Testen står før ?, verdien ved sant står mellom ? og
                         * :, og reservegrenen står etter kolon. JavaScript evaluerer bare grenen som testen velger.
                         */}
                        <h2>{isAdmin ? 'Saksoversikt' : 'Mine saker'}</h2>
                        {/*
                         * Oppdater-knappen har ingen skjemahandling, er deaktivert under API-arbeid og bruker handleRefreshCases
                         * ved klikk.
                         * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
                         * React-komponent som mottar verdiene og eventuelle barn.
                         */}
                        <button type="button" disabled={busy} onClick={handleRefreshCases}>
                            {/*
                             * Knappeteksten forklarer at saksoversikten hentes på nytt.
                             * Teksten står som barn av button og blir både synlig tekst og normalt det tilgjengelige navnet.
                             * Handlingens callback hører til onClick på starttaggen.
                             */}
                            Oppdater saksoversikt
                        {/*
                         * Lukker knappen etter innholdet.
                         * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
                         * som kommer etter tilhører det ytre nivået.
                         */}
                        </button>
                        {/*
                         * Sender både valgt status og funksjonen som endrer den til CaseFilter.
                         * Skråstreken før > lukker taggen i samme uttrykk. Egenskaper kan derfor sendes inn selv om taggen ikke
                         * omslutter noen barn.
                         */}
                        <CaseFilter filter={selectedFilter} setFilter={setSelectedFilter} />
                        {/*
                         * Kortslutter når isAdmin er falsk, slik at bare administratorvisningen får sorteringsvalget.
                         * I JSX åpner klammeparentesen et JavaScript-uttrykk. && evaluerer uttrykkene fra venstre. Høyresiden
                         * evalueres først hvis uttrykket til venstre er sannhetsaktig.
                         */}
                        {isAdmin && (
                            // Omslutter select med en label, slik at tekstetikett og kontroll kobles sammen.
                            // Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
                            // React-komponent som mottar verdiene og eventuelle barn.
                            <label>
                                {/*
                                 * Angir etikettens tekst. JSX-uttrykket med en streng bevarer et mellomrom før feltet.
                                 * Den siterte strengen inne i klammeparentesene inneholder nøyaktig ett mellomrom. React beholder det selv
                                 * om linjeskiftet og innrykket mellom JSX-barna ryddes bort.
                                 */}
                                Sorter saker{' '}
                                {/*
                                 * value viser sortOrder fra tilstanden. onChange lagrer verdien av valgt option og utløser ny rendering.
                                 * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
                                 * React-komponent som mottar verdiene og eventuelle barn. Pilen skiller parameterne fra funksjonskroppen.
                                 * Funksjonen kan lese variablene i det omsluttende omfanget der den er definert.
                                 */}
                                <select value={sortOrder} onChange={event => setSortOrder(event.target.value)}>
                                    {/*
                                     * newest velger rekkefølgen fra API-et, som kommer med nyeste saks-ID først.
                                     * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
                                     * React-komponent som mottar verdiene og eventuelle barn.
                                     */}
                                    <option value="newest">Nyeste først</option>
                                    {/*
                                     * priority aktiverer sorteringen med den delte prioritetsrekkefølgen.
                                     * Taggen bygger et element. Navnet før egenskapene avgjør hvilket HTML-element eller hvilken
                                     * React-komponent som mottar verdiene og eventuelle barn.
                                     */}
                                    <option value="priority">Høyeste prioritet først</option>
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
                        /*
                         * Avslutter det betingede uttrykket som styrer om denne delen vises.
                         * Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
                         * lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
                         */
                        )}
                        {/*
                         * CaseList får bare de filtrerte sakene samt funksjonene hvert kort trenger.
                         * Dette er starttaggen. Linjene fram til > eller /> er attributter i JSX. Klammeparenteser setter inn en
                         * JavaScript-verdi, mens tekst i anførselstegn gis direkte som streng.
                         * cases er resultatet av statusfilteret og den eventuelle prioritetssorteringen.
                         * Klammeparentesene sender arrayen som en JavaScript-verdi. Dermed kan mottaker bruke length og map
                         * direkte.
                         * adminActions er handlingsobjektet for administratorer eller null for andre.
                         * Verdien samler App sine callbacker. Mottakeren kan teste om objektet finnes for å vite hvilke kontroller
                         * som skal gjengis.
                         * onSendMessage gjør at alle kort kan sende meldinger via samme funksjon i App.
                         * Callbacken går videre gjennom CaseList til kortet. Kortet gir den saks-ID og meldingstekst når skjemaet
                         * sendes.
                         * busy gjør at kortene kan deaktivere handlinger mens et kall venter på svar.
                         * Verdien går fra App ned i komponenttreet. Barn bruker den til å knytte deaktivering av kontroller til
                         * samme pågående handling.
                         * Slutten av starttaggen skiller attributtene fra eventuelle barn i elementet.
                         */}
                        <CaseList
                            cases={filteredCases}
                            adminActions={adminActions}
                            onSendMessage={handleSendMessage}
                            busy={busy}
                        />
                    {/*
                     * Lukker fragmentet etter innholdet.
                     * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
                     * som kommer etter tilhører det ytre nivået.
                     */}
                    </>
                /*
                 * Avslutter det betingede uttrykket som styrer om denne delen vises.
                 * Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
                 * lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
                 */
                )}
            {/*
             * Lukker hovedinnholdet etter innholdet.
             * Skråstreken markerer en sluttagg. Barn som står før den hører til det samsvarende, åpne elementet. Det
             * som kommer etter tilhører det ytre nivået.
             */}
            </main>
            {/*
             * Viser den felles bunnteksten utenfor det rolleavhengige hovedinnholdet.
             * Skråstreken før > lukker taggen i samme uttrykk. Egenskaper kan derfor sendes inn selv om taggen ikke
             * omslutter noen barn.
             */}
            <Footer />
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
// Avslutter funksjonen App.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Standardeksporterer App slik at main.jsx kan montere komponenten.
// export gjør verdien tilgjengelig for andre moduler gjennom ES-modulsystemet. Importøren får den samme
// deklarerte verdien ved å bruke standardimport eller samsvarende navngitt import.
export default App
