import { useEffect, useState } from 'react'
// Komponenten laster inn stilene for sideoppsettet. Underkomponentene får data og hendelser fra App gjennom props.
import './App.css'
import Header from './components/Header.jsx'
import CaseForm from './components/CaseForm.jsx'
import CaseList from './components/CaseList.jsx'
import CaseFilter from './components/CaseFilter.jsx'
import Footer from './components/Footer.jsx'
// Nettleserens repository sender HTTP-kall til API-et. Serverens repository håndterer SQLite.
import caseRepository from './repositories/caseRepository.js'

// Holder oversikt over tilgang, saker og aktivt skjema.
function App() {
    // Tilgangen starter som ukjent. Sakslisten fylles når API-et svarer.
    const [access, setAccess] = useState(null)
    const [cases, setCases] = useState([])
    // Filteret starter på alle saker. En tom redigeringsverdi betyr at skjemaet oppretter en sak.
    const [filter, setFilter] = useState('Alle')
    const [editingCase, setEditingCase] = useState(null)
    // Feilteksten vises i hovedinnholdet. Busy-verdien deaktiverer knapper mens en handling pågår.
    const [error, setError] = useState('')
    const [busy, setBusy] = useState(false)

    // Henter tilgang og saker når siden åpnes.
    useEffect(() => {
        // Ignorer svar som kommer etter at effekten er ryddet opp.
        let active = true

        async function loadCases() {
            try {
                const access = await caseRepository.getAccess()
                const items = await caseRepository.getCases()

                // Oppdater listen og tilgangen sammen, slik at oversikten vises med riktig rolle.
                if (active) {
                    setCases(items)
                    setAccess(access)
                }
            } catch (error) {
                if (active) setError(error.message)
            }
        }

        // Effekten starter innlastingen og registrerer opprydding. Den tomme avhengighetslisten knytter effekten til monteringen.
        void loadCases()
        return () => { active = false }
    }, [])

    // Viser API-feil og låser skjemaene mens en handling pågår.
    async function runAction(action) {
        // Rydd bort forrige feil før neste forsøk. Returverdien forteller skjemaet om feltene kan tømmes.
        setBusy(true)
        setError('')
        try {
            await action()
            return true
        } catch (error) {
            setError(error.message)
            return false
        } finally {
            setBusy(false)
        }
    }

    // Henter siste status og meldinger fra serveren.
    function handleRefreshCases() {
        return runAction(async () => {
            const items = await caseRepository.getCases()
            setCases(items)
        })
    }

    // Lukker redigeringen eller viser den nye saken etter vellykket lagring.
    function handleSaveCase(fields) {
        return runAction(async () => {
            if (editingCase) {
                await updateCase(editingCase.id, fields)
                setEditingCase(null)
                return
            }

            // Legg den nye saken øverst og velg Alle, slik at den blir synlig med en gang.
            const createdCase = await caseRepository.create(fields)
            setCases(items => [createdCase, ...items])
            setFilter('Alle')
        })
    }

    // Beholder meldingene når API-et returnerer oppdaterte saksfelter.
    async function updateCase(id, fields) {
        const updatedCase = await caseRepository.update(id, fields)
        // Bruk den nyeste listen og oppdater objektet med samme saks-ID.
        setCases(items => items.map(item => {
            if (item.id === id) {
                return { ...item, ...updatedCase }
            }
            return item
        }))
    }

    // Sender bare den nye statusen når feltet endres.
    function handleChangeStatus(id, status) {
        return runAction(() => updateCase(id, { status }))
    }

    // Fjerner den slettede saken fra listen og lukker skjemaet ved behov.
    function handleRemoveCase(id) {
        return runAction(async () => {
            await caseRepository.remove(id)
            setCases(items => items.filter(item => item.id !== id))
            if (editingCase?.id === id) {
                setEditingCase(null)
            }
        })
    }

    // Begge roller bruker samme innsending. Legger meldingen til etter at serveren har lagret den.
    function handleSendMessage(id, message) {
        return runAction(async () => {
            const sentMessage = await caseRepository.sendMessage(id, message)
            setCases(items => items.map(item => {
                if (item.id === id) {
                    return { ...item, messages: [...item.messages, sentMessage] }
                }
                return item
            }))
        })
    }

    // Bruker valgt filter og gir bare brukerstøtte tilgang til saksknappene.
    const isAdmin = access?.isAdmin
    const filteredCases = cases.filter(item => filter === 'Alle' || item.status === filter)
    // Brukerstøtte får funksjonene som trengs for saksknappene. API-et kontrollerer tilgangen ved hvert kall.
    const adminActions = isAdmin ? {
        onEdit: setEditingCase,
        onChangeStatus: handleChangeStatus,
        onRemove: handleRemoveCase
    } : null

    return (
        <div className="app">
            <Header />
            <main className="main">
                {/* Alert-rollen gjør feilen tilgjengelig for skjermlesere. */}
                {error && <p role="alert">{error}</p>}

                {/* Før tilgangen er kjent, viser siden ventetekst eller en knapp som starter innlastingen på nytt. */}
                {!access && !error && <p>Laster …</p>}

                {!access && error && (
                    <button type="button" onClick={() => window.location.reload()}>
                        Prøv igjen
                    </button>
                )}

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
                        {/* Oppdater henter en ny liste fra serveren. Filteret velger blant sakene som allerede er lastet inn. */}
                        <h2>{isAdmin ? 'Saksoversikt' : 'Mine saker'}</h2>
                        <button type="button" disabled={busy} onClick={handleRefreshCases}>Oppdater saksoversikt</button>
                        <CaseFilter filter={filter} setFilter={setFilter} />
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
