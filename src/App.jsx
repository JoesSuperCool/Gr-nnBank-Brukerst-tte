// useState lagrer verdier mellom renderinger.
import { useEffect, useState } from 'react'
// Laster inn stilene for hovedoppsettet, innholdet og tekstfeltene som komponentene deler.
import './App.css'
// Henter toppkomponenten som viser bank- og systemnavn.
import Header from './components/Header.jsx'
// Henter skjemaet som både oppretter nye saker og redigerer lagrede saker.
import CaseForm from './components/CaseForm.jsx'
// Henter komponenten som gjør den filtrerte sakslisten om til individuelle kort.
import CaseList from './components/CaseList.jsx'
// Henter knappene som lar brukeren velge hvilken status som vises.
import CaseFilter from './components/CaseFilter.jsx'
// Henter prioritetene i samme rekkefølge som sakene skal sorteres i ved valg av prioritet.
import { casePriorities } from './casePriorities.js'
// Henter bunnteksten som vises etter hovedinnholdet.
import Footer from './components/Footer.jsx'
// Henter nettleserens API-klient.
import caseRepository from './repositories/caseRepository.js'

// Definerer rotkomponenten som eier saksdata, tilgang og tilstanden komponentene deler.
function App() {
    // access er null under innlasting.
    const [access, setAccess] = useState(null)
    // cases starter som en tom array.
    const [cases, setCases] = useState([])
    // Setter Alle som første statusfilter.
    const [selectedFilter, setSelectedFilter] = useState('Alle')
    // Velger serverens nyeste-først-rekkefølge ved oppstart.
    const [sortOrder, setSortOrder] = useState('newest')
    // Starter uten redigert sak.
    const [editingCase, setEditingCase] = useState(null)
    // En tom streng betyr at det ikke finnes en feilmelding å vise.
    const [error, setError] = useState('')
    // Starter med knappene tilgjengelige.
    const [busy, setBusy] = useState(false)

    // Valgfri kjeding gir undefined mens access ennå er null, og leser isAdmin når objektet er lastet.
    const isAdmin = access?.isAdmin
    // filter lager en ny liste med sakene der funksjonen nedenfor returnerer true.
    const filteredCases = cases.filter(caseItem => {
        // Tester om brukeren har valgt å vise alle statuser.
        if (selectedFilter === 'Alle') {
            // Lar denne saken bli med uavhengig av status når filteret er Alle.
            return true
        }

        // For andre filterverdier tas saken bare med når dens lagrede status er lik valget.
        return caseItem.status === selectedFilter
    })

    // Endrer bare rekkefølgen for administratorer som har valgt å sortere etter prioritet.
    if (isAdmin && sortOrder === 'priority') {
        // Sorterer arrayen fra filter ved å sammenligne to saker av gangen.
        filteredCases.sort((firstCase, secondCase) => {
            // Finner posisjonen til første saks prioritet i listen som begynner med Høy.
            const firstRank = casePriorities.indexOf(firstCase.priority)
            // Finner andre saks posisjon med samme rangering.
            const secondRank = casePriorities.indexOf(secondCase.priority)
            // Negativ differanse gir første sak forrang.
            return firstRank - secondRank
        })
    }

    // Registrerer en effekt som henter rolle og saker etter at App er montert.
    useEffect(() => {
        // Lar oppryddingen sette flagget til false dersom denne effektkjøringen blir avbrutt.
        let active = true

        // Samler de to API-kallene i en async-funksjon som kan bruke await.
        async function loadAccessAndCases() {
            // Legger nettverkskall og oppdatering av tilstand i samme try-blokk.
            try {
                // Venter på svaret fra /api/access, som inneholder isAdmin.
                const currentAccess = await caseRepository.getAccess()
                // Henter sakslisten fra /api/cases etter at rollekallet er ferdig.
                const loadedCases = await caseRepository.getCases()

                // Oppdaterer tilstanden bare mens denne effektkjøringen fortsatt er aktiv.
                if (active) {
                    // Lagrer listen fra API-et slik at filter og skjemavisning kan bruke den.
                    setCases(loadedCases)
                    // Lagrer rollen.
                    setAccess(currentAccess)
                }
            // Fanger avviste API-kall og eventuelle andre feil fra innlastingen.
            } catch (error) {
                // Sjekker også aktiv-flagget før en feilmelding kan oppdatere tilstanden.
                if (active) {
                    // Sender feilmeldingens tekst til avsnittet med role alert.
                    setError(error.message)
                }
            }
        }

        // Starter innlastingen.
        void loadAccessAndCases()
        // Returnerer en oppryddingsfunksjon til React som kjøres når effekten ryddes bort.
        return () => {
            // Varsler ventende kode om at denne kjøringen ikke lenger skal skrive til tilstanden.
            active = false
        }
    // Den tomme avhengighetslisten lar effekten kjøre ved montering.
    }, [])

    // Tar en funksjon som utfører én API-handling og gir et løfte om true eller false tilbake.
    async function runAction(action) {
        // Setter busy før handlingen starter, slik at skjema og handlingsknapper kan deaktiveres.
        setBusy(true)
        // Fjerner forrige feilmelding når brukeren starter et nytt forsøk.
        setError('')
        // Kjører handlingen under felles feil- og oppryddingshåndtering.
        try {
            // Kaller funksjonen som ble sendt inn og venter på at dens API-kall og tilstandsendringer er ferdige.
            await action()
            // Signaliserer vellykket handling.
            return true
        // Fanger feil fra den ventede handlingen.
        } catch (error) {
            // Lagrer feilmeldingens tekst i tilstand slik at den vises i hovedinnholdet.
            setError(error.message)
            // Rapporterer mislykket handling til kalleren, slik at innskrevet skjematekst kan beholdes.
            return false
        // finally kjøres både ved vellykket resultat og ved feil, også når try eller catch returnerer.
        } finally {
            // Setter busy tilbake til false slik at brukeren kan handle eller prøve på nytt.
            setBusy(false)
        }
    }

    // Håndterer klikket på knappen for manuell oppdatering.
    function handleRefreshCases() {
        // Sender inn en async-funksjon til runAction for å få felles opptatt- og feilhåndtering.
        return runAction(async () => {
            // Ber API-et om hele sakslisten på nytt med gjeldende tilgang.
            const refreshedCases = await caseRepository.getCases()
            // Erstatter lokal saksoversikt med serverens siste liste.
            setCases(refreshedCases)
        })
    }

    // Tar imot verdiene CaseForm samlet fra feltene ved innsending.
    function handleSaveCase(fields) {
        // Bruker felles opptatt- og feilhåndtering for begge lagringsmåtene.
        return runAction(async () => {
            // En valgt redigeringssak betyr at eksisterende sak skal oppdateres.
            if (editingCase) {
                // Venter på PATCH og oppdatering av den lokale listen for den valgte saks-ID-en.
                await updateCase(editingCase.id, fields)
                // Fjerner valgt redigeringssak.
                setEditingCase(null)
                return
            }

            // Sender feltene med POST og venter på den lagrede saken med ID og standardverdier.
            const createdCase = await caseRepository.create(fields)
            // Funksjonsformen får nyeste liste.
            setCases(currentCases => [createdCase, ...currentCases])
            // Velger Alle slik at et tidligere statusvalg ikke skjuler den nye saken.
            setSelectedFilter('Alle')
        })
    }

    // Tar en saks-ID og bare feltene som handlingen ønsker å endre.
    async function updateCase(id, fields) {
        // Venter på PATCH-svaret fra API-et, som inneholder serverens lagrede saksfelter.
        const updatedCase = await caseRepository.update(id, fields)
        // Funksjonsformen leser nyeste liste.
        setCases(currentCases => currentCases.map(caseItem => {
            // Ved treff kopieres gammel sak først og serverfeltene sist.
            return caseItem.id === id ? { ...caseItem, ...updatedCase } : caseItem
        }))
    }

    // Mottar saks-ID og den valgte statusen fra CaseCard.
    function handleChangeStatus(id, status) {
        // Sender kun statusfeltet til updateCase.
        return runAction(() => updateCase(id, { status }))
    }

    // Mottar saks-ID og den valgte prioriteten fra CaseCard.
    function handleChangePriority(id, priority) {
        // Sender bare priority i PATCH-oppdateringen, slik at serveren kan beholde de øvrige feltene.
        return runAction(() => updateCase(id, { priority }))
    }

    // Mottar saks-ID-en til en sak brukeren har bekreftet at skal slettes.
    function handleRemoveCase(id) {
        // Kjører slettingen med samme opptatt- og feilhåndtering som lagring.
        return runAction(async () => {
            // Venter på at API-et faktisk har slettet saken før den fjernes fra React-listen.
            await caseRepository.remove(id)
            // filter lager en ny liste med alle saker hvis ID ikke matcher den slettede.
            setCases(currentCases => currentCases.filter(caseItem => caseItem.id !== id))

            // Sjekker om redigeringsskjemaet viser den slettede saken.
            if (editingCase?.id === id) {
                setEditingCase(null)
            }
        })
    }

    // Mottar saks-ID og tekst fra meldingsskjemaet i CaseCard.
    function handleSendMessage(id, message) {
        // Bruker runAction slik at skjemaet får true eller false tilbake etter nettverkskallet.
        return runAction(async () => {
            // Sender meldingen til sakens endepunkt og venter på lagret tekst, avsender, ID og tidspunkt.
            const sentMessage = await caseRepository.sendMessage(id, message)
            // Går gjennom den nyeste listen med map og lager et nytt saksobjekt kun ved riktig ID.
            setCases(currentCases => currentCases.map(caseItem => {
                // Tester om denne saken tilhører en annen ID enn meldingen ble sendt til.
                if (caseItem.id !== id) {
                    // Beholder det opprinnelige objektet når saken ikke mottok meldingen.
                    return caseItem
                }

                // Kopierer den eksisterende meldingslisten og legger det nye svaret sist.
                const messages = [...caseItem.messages, sentMessage]
                // Kopierer saksfeltene og erstatter messages med arrayen som også inneholder den nye meldingen.
                return { ...caseItem, messages }
            }))
        })
    }

    // Velger et objekt med administratorhandlinger når isAdmin er sann, ellers null.
    const adminActions = isAdmin ? {
        // Gir CaseCard funksjonen som lagrer en valgt sak i App og åpner den i CaseForm.
        onEdit: setEditingCase,
        // Kobler statusvelgeren i kortet til handlingen som oppdaterer status via PATCH.
        onChangeStatus: handleChangeStatus,
        // Kobler prioritetsvelgeren til handlingen som oppdaterer prioritet via PATCH.
        onChangePriority: handleChangePriority,
        // Kobler sletteknappen til funksjonen som sletter på serveren og oppdaterer listen.
        onRemove: handleRemoveCase
    } : null

    // Returnerer JSX for topptekst, hovedinnhold og bunntekst.
    return (
        // Den ytterste beholderen bruker app-klassen, som fordeler sidens innhold vertikalt.
        <div className="app">
            {/* Viser felles topptekst for alle roller. */}
            <Header />
            {/* main markerer sidens hovedinnhold. */}
            <main className="main">
                {/* Kortslutter når error er tom. */}
                {error && <p role="alert">{error}</p>}

                {/* Viser lasteteksten mens access mangler og det ennå ikke er satt en feil. */}
                {!access && !error && <p>Laster …</p>}

                {/* Viser forsøk-på-nytt-knappen hvis første innlasting feilet før rollen ble satt. */}
                {!access && error && (
                    // Knappen utfører en vanlig omlasting, slik at App monteres og innlastingseffekten går på nytt.
                    <button type="button" onClick={() => window.location.reload()}>
                        {/* Teksten angir handlingen brukeren kan utføre etter en innlastingsfeil. */}
                        Prøv igjen
                    </button>
                )}

                {/* Viser saksområdet først når tilgangsobjektet finnes. */}
                {access && (
                    // Fragmentet grupperer flere JSX-elementer uten å legge til et ekstra HTML-element.
                    <>
                        {/* CaseForm får nøkkel, valgt sak, opptattstatus og funksjoner for lagring og avbrudd. */}
                        <CaseForm
                            key={editingCase?.id ?? 'new'}
                            editingCase={editingCase}
                            busy={busy}
                            onSave={handleSaveCase}
                            onCancel={() => setEditingCase(null)}
                        />
                        {/* Det ternære uttrykket velger overskrift etter rollen som API-et returnerte. */}
                        <h2>{isAdmin ? 'Saksoversikt' : 'Mine saker'}</h2>
                        {/* Oppdater-knappen har ingen skjemahandling, er deaktivert under API-arbeid og bruker handleRefreshCases. */}
                        <button type="button" disabled={busy} onClick={handleRefreshCases}>
                            {/* Knappeteksten forklarer at saksoversikten hentes på nytt. */}
                            Oppdater saksoversikt
                        </button>
                        {/* Sender både valgt status og funksjonen som endrer den til CaseFilter. */}
                        <CaseFilter filter={selectedFilter} setFilter={setSelectedFilter} />
                        {/* Kortslutter når isAdmin er falsk, slik at bare administratorvisningen får sorteringsvalget. */}
                        {isAdmin && (
                            // Omslutter select med en label, slik at tekstetikett og kontroll kobles sammen.
                            <label>
                                {/* Angir etikettens tekst. */}
                                Sorter saker{' '}
                                {/* value viser sortOrder fra tilstanden. */}
                                <select value={sortOrder} onChange={event => setSortOrder(event.target.value)}>
                                    {/* newest velger rekkefølgen fra API-et, som kommer med nyeste saks-ID først. */}
                                    <option value="newest">Nyeste først</option>
                                    {/* priority aktiverer sorteringen med den delte prioritetsrekkefølgen. */}
                                    <option value="priority">Høyeste prioritet først</option>
                                </select>
                            </label>
                        )}
                        {/* CaseList får bare de filtrerte sakene samt funksjonene hvert kort trenger. */}
                        <CaseList
                            cases={filteredCases}
                            adminActions={adminActions}
                            onSendMessage={handleSendMessage}
                            busy={busy}
                        />
                    </>
                )}
            </main>
            {/* Viser den felles bunnteksten utenfor det rolleavhengige hovedinnholdet. */}
            <Footer />
        </div>
    )
}

// Standardeksporterer App slik at main.jsx kan montere komponenten.
export default App
