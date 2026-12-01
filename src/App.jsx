import { useEffect, useState } from 'react'
import './App.css'
import Header from './components/Header.jsx'
import CaseForm from './components/CaseForm.jsx'
import CaseList from './components/CaseList.jsx'
import CaseFilter from './components/CaseFilter.jsx'
import Footer from './components/Footer.jsx'
import caseRepository from './repositories/caseRepository.js'

// Holder oversikt over tilgang, saker og aktivt skjema.
function App() {
    const [access, setAccess] = useState(null)
    const [cases, setCases] = useState([])
    const [filter, setFilter] = useState('Alle')
    const [editingCase, setEditingCase] = useState(null)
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

                if (active) {
                    setCases(items)
                    setAccess(access)
                }
            } catch (error) {
                if (active) setError(error.message)
            }
        }

        void loadCases()
        return () => { active = false }
    }, [])

    // Viser API-feil og låser skjemaene mens en handling pågår.
    async function runAction(action) {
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

    // Oppretter en ny sak eller lagrer endringer i den valgte saken.
    function handleSaveCase(fields) {
        if (!editingCase) {
            return runAction(async () => {
                const createdCase = await caseRepository.create(fields)
                setCases(items => [createdCase, ...items])
                // Gjør den nye saken synlig uansett hvilket filter som var valgt.
                setFilter('Alle')
            })
        }

        return runAction(async () => {
            await updateCase(editingCase.id, fields)
            setEditingCase(null)
        })
    }

    // Beholder meldingene når API-et returnerer oppdaterte saksfelter.
    async function updateCase(id, fields) {
        const updatedCase = await caseRepository.update(id, fields)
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
    const adminActions = isAdmin ? {
        onEdit: setEditingCase,
        onChangeStatus: handleChangeStatus,
        onRemove: handleRemoveCase
    } : null

    return (
        <div className="app">
            <Header />
            <main className="main">
                {error && <p role="alert">{error}</p>}

                {!access && !error && <p>Laster …</p>}

                {!access && error && (
                    <button type="button" onClick={() => window.location.reload()}>
                        Prøv igjen
                    </button>
                )}

                {access && (
                    <>
                        {/* Nøkkelen henter riktige standardverdier ved å opprette skjemaet på nytt. */}
                        <CaseForm
                            key={editingCase?.id ?? 'new'}
                            editingCase={editingCase}
                            busy={busy}
                            onSave={handleSaveCase}
                            onCancel={() => setEditingCase(null)}
                        />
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
