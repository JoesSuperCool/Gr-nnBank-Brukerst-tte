import { useEffect, useState } from 'react'
import './App.css'
import Header from './components/Header.jsx'
import CaseForm from './components/CaseForm.jsx'
import CaseList from './components/CaseList.jsx'
import CaseFilter from './components/CaseFilter.jsx'
import { casePriorities } from './casePriorities.js'
import Footer from './components/Footer.jsx'
import caseRepository from './repositories/caseRepository.js'

// Komponenten samler data som flere deler av siden trenger, blant annet sakslisten, rollen og
// saken som redigeres. Når en hendelse endrer state, kjører React komponenten på nytt og sender
// oppdaterte verdier videre til skjema, filter og liste.
function App() {
    // null betyr at tilgangen fortsatt er ukjent. Et svar med isAdmin satt til false betyr vanlig bruker.
    const [access, setAccess] = useState(null)
    const [cases, setCases] = useState([])
    const [selectedFilter, setSelectedFilter] = useState('Alle')
    const [sortOrder, setSortOrder] = useState('newest')
    // Når editingCase er null, bruker skjemaet opprettingsmodus. Ellers fylles det med den valgte saken.
    const [editingCase, setEditingCase] = useState(null)
    const [error, setError] = useState('')
    const [busy, setBusy] = useState(false)

    const isAdmin = access?.isAdmin
    // filter går gjennom sakslisten og bygger en ny liste med elementene som får true fra testen.
    // Sakslisten i state kan derfor brukes på nytt når en annen status velges.
    const filteredCases = cases.filter(caseItem => {
        // Alle er et visningsvalg som skal ta med både åpne og avsluttede saker. Tidlig retur med
        // true gjør at hvert element passer testen uten å sammenligne status.
        if (selectedFilter === 'Alle') {
            return true
        }

        return caseItem.status === selectedFilter
    })

    // filter gir en ny liste. Sorteringen lar state være i opprinnelig rekkefølge,
    // og saker med lik prioritet beholder rekkefølgen fra serveren.
    if (isAdmin && sortOrder === 'priority') {
        filteredCases.sort((firstCase, secondCase) => {
            const firstRank = casePriorities.indexOf(firstCase.priority)
            const secondRank = casePriorities.indexOf(secondCase.priority)
            return firstRank - secondRank
        })
    }

    // Effekten laster data fra API-et etter at React har montert siden. Den tomme
    // avhengighetslisten gjør at endring av filter eller skjemafelt ikke starter innlastingen på
    // nytt.
    useEffect(() => {
        // Siden starter innlastingen ved montering. En senere oppdatering av listen går gjennom handleRefreshCases.
        // Ignorer svar som kommer etter at effekten er ryddet opp.
        let active = true

        // getAccess avgjør hvilken rolle grensesnittet viser, og getCases henter sakene serveren
        // gir tilgang til. Begge svar legges i state etter at de er tilgjengelige.
        async function loadAccessAndCases() {
            try {
                const currentAccess = await caseRepository.getAccess()
                const loadedCases = await caseRepository.getCases()

                // active tilhører akkurat denne kjøringen av effekten. Oppryddingen setter den til
                // false, slik at et forsinket svar fra en tidligere kjøring ikke erstatter
                // dataene.
                if (active) {
                    setCases(loadedCases)
                    setAccess(currentAccess)
                }
            } catch (error) {
                // Feil fra innlastingen vises bare mens denne effekten gjelder. Etter opprydding
                // ignoreres feilen på samme måte som et forsinket svar.
                if (active) {
                    setError(error.message)
                }
            }
        }

        void loadAccessAndCases()
        // React kaller denne funksjonen når effekten ryddes opp. Flagget hindrer senere
        // state-oppdateringer fra forespørselen som allerede er sendt.
        return () => {
            active = false
        }
    }, [])

    // action er funksjonen som utfører selve API-kallet og oppdaterer listen. runAction håndterer
    // ventetilstand og feil på samme måte for alle handlingene og gir skjemaet true eller false
    // tilbake.
    async function runAction(action) {
        // Skjemaene bruker returverdien til å avgjøre om feltene skal tømmes.
        // busy deaktiverer knappene under forespørselen. finally låser dem opp også ved feil.
        // Feilteksten fra forrige forsøk ryddes bort mens den nye handlingen pågår.
        setBusy(true)
        setError('')
        try {
            await action()
            return true
        // Feilmeldingen legges i state og vises øverst på siden. false gir skjemaet beskjed om å
        // beholde det brukeren har skrevet.
        } catch (error) {
            setError(error.message)
            return false
        // finally kjøres både etter retur fra try og etter en feil. Knappene blir dermed
        // tilgjengelige igjen uansett utfall.
        } finally {
            setBusy(false)
        }
    }

    // Oppdateringsknappen leser listen på nytt fra serveren. Hele listen erstattes fordi andre
    // brukere kan ha endret saker eller lagt til meldinger siden sist.
    function handleRefreshCases() {
        return runAction(async () => {
            const refreshedCases = await caseRepository.getCases()
            setCases(refreshedCases)
        })
    }

    // fields er verdiene CaseForm leste fra de navngitte skjemafeltene. Ved redigering bruker App
    // ID-en fra editingCase, mens en ny sak får ID fra serveren.
    function handleSaveCase(fields) {
        return runAction(async () => {
            // En eksisterende sak oppdateres før skjemaet lukkes. return avslutter handlingen her,
            // slik at opprettingskallet bare kjøres ved et nytt skjema.
            if (editingCase) {
                await updateCase(editingCase.id, fields)
                // Skjemaet går tilbake til opprettingsmodus etter at endringen er lagret.
                setEditingCase(null)
                return
            }

            // Legg den nye saken øverst og velg Alle, slik at den blir synlig med en gang.
            const createdCase = await caseRepository.create(fields)
            setCases(currentCases => [createdCase, ...currentCases])
            setSelectedFilter('Alle')
        })
    }

    // Repositoryet sender bare feltene som skal endres. Den funksjonelle setCases-oppdateringen
    // tar utgangspunkt i gjeldende liste og bruker ID til å slå sammen serverens svar med riktig
    // sak.
    async function updateCase(id, fields) {
        // Redigering og statusbytte bruker samme funksjon, så begge oppdaterer kortet på samme måte.
        const updatedCase = await caseRepository.update(id, fields)
        // API-et returnerer saksfeltene. Sammenslåingen beholder meldingene.
        setCases(currentCases => currentCases.map(caseItem => {
            return caseItem.id === id ? { ...caseItem, ...updatedCase } : caseItem
        }))
    }

    // Statusvelgeren leverer ID og ny status. Objektet med status sendes gjennom updateCase, som
    // deler lagringsflyten med vanlig redigering.
    function handleChangeStatus(id, status) {
        return runAction(() => updateCase(id, { status }))
    }

    // Send bare prioriteten som endres. Når serveren svarer, oppdaterer
    // updateCase saken, og listen sorteres på nytt hvis prioritet er valgt.
    function handleChangePriority(id, priority) {
        return runAction(() => updateCase(id, { priority }))
    }

    // App venter på svar fra serveren før filter fjerner saken med den aktuelle ID-en. Resten av
    // listen beholdes i samme rekkefølge.
    function handleRemoveCase(id) {
        return runAction(async () => {
            await caseRepository.remove(id)
            setCases(currentCases => currentCases.filter(caseItem => caseItem.id !== id))

            // Optional chaining gir undefined når ingen sak redigeres. Dersom den slettede saken
            // er den som er åpen, lukker App skjemaet slik at ID-en ikke brukes ved ny innsending.
            if (editingCase?.id === id) {
                setEditingCase(null)
            }
        })
    }

    // Repositoryet lagrer teksten på saken og returnerer meldingen med feltene kortet trenger. App
    // legger den sist i meldingslisten til riktig sak etter vellykket lagring.
    function handleSendMessage(id, message) {
        return runAction(async () => {
            const sentMessage = await caseRepository.sendMessage(id, message)
            setCases(currentCases => currentCases.map(caseItem => {
                // map må returnere et element for hver sak. For andre ID-er returneres det samme
                // saksobjektet, mens den valgte saken får en ny meldingsliste.
                if (caseItem.id !== id) {
                    return caseItem
                }

                const messages = [...caseItem.messages, sentMessage]
                return { ...caseItem, messages }
            }))
        })
    }

    // Kortene bruker adminActions for å avgjøre om de skal vise saksknappene.
    // Serveren sjekker tilgangen på nytt når en av knappene utløser et API-kall.
    const adminActions = isAdmin ? {
        onEdit: setEditingCase,
        onChangeStatus: handleChangeStatus,
        onChangePriority: handleChangePriority,
        onRemove: handleRemoveCase
    } : null

    return (
        <div className="app">
            <Header />
            <main className="main">
                {/* role="alert" lar skjermleseren varsle brukeren når en forespørsel feiler. */}
                {error && <p role="alert">{error}</p>}

                {/*
                 * Før tilgangssvaret foreligger, viser siden ventetekst så lenge det ikke har
                 * oppstått en feil. En feil gir brukeren mulighet til å starte innlastingen på nytt.
                 */}
                {!access && !error && <p>Laster …</p>}

                {!access && error && (
                    // En ny sideinnlasting starter tilgangssjekken og henter sakslisten på nytt.
                    <button type="button" onClick={() => window.location.reload()}>
                        Prøv igjen
                    </button>
                )}

                {/*
                 * Skjemaet og sakslisten vises først når rollen er kjent. Dette gjør at App
                 * kan sende riktige handlinger til kortene fra første visning.
                 */}
                {access && (
                    <>
                        {/* Ny nøkkel nullstiller feltene når brukeren bytter sak eller går tilbake til oppretting. */}
                        <CaseForm
                            key={editingCase?.id ?? 'new'}
                            editingCase={editingCase}
                            busy={busy}
                            onSave={handleSaveCase}
                            onCancel={() => setEditingCase(null)}
                        />
                        <h2>{isAdmin ? 'Saksoversikt' : 'Mine saker'}</h2>
                        <button type="button" disabled={busy} onClick={handleRefreshCases}>
                            Oppdater saksoversikt
                        </button>
                        <CaseFilter filter={selectedFilter} setFilter={setSelectedFilter} />
                        {/* Sorteringen gjelder sakene som passer det valgte statusfilteret. */}
                        {isAdmin && (
                            <label>
                                Sorter saker{' '}
                                <select value={sortOrder} onChange={event => setSortOrder(event.target.value)}>
                                    <option value="newest">Nyeste først</option>
                                    <option value="priority">Høyeste prioritet først</option>
                                </select>
                            </label>
                        )}
                        <CaseList
                            cases={filteredCases}
                            adminActions={adminActions}
                            onSendMessage={handleSendMessage}
                            busy={busy}
                        />
                    </>
                )}
            </main>
            <Footer />
        </div>
    )
}

export default App
