import { caseStatuses } from '../caseStatuses.js'
import { casePriorities } from '../casePriorities.js'
import '../css/CaseCard.css'

// Kortet viser én sak og sender hendelser videre til App med saks-ID. adminActions gir tilgang til
// ekstra knapper i grensesnittet, mens meldingsskjemaet brukes av begge roller.
function CaseCard({ item, adminActions, onSendMessage, busy }) {
    // Saks-ID-en gir hvert meldingsfelt en unik ID som etiketten kan vise til.
    const messageFieldId = `message-${item.id}`
    const messageLabel = adminActions ? 'Melding til sakseier' : 'Melding til brukerstøtte'

    // event.target.value er statusen som står valgt i rullegardinlisten. ID-en følger med til App,
    // slik at det riktige kortet oppdateres når serveren svarer.
    function handleChangeStatus(event) {
        adminActions.onChangeStatus(item.id, event.target.value)
    }

    // Sletting starter med en bekreftelse fra nettleseren. App får først ID-en når brukeren har
    // bekreftet valget.
    function handleRemove() {
        // confirm returnerer true når brukeren godtar. Ved avbrudd avsluttes hendelsen uten å
        // sende sletteforespørselen.
        if (window.confirm('Slette saken og alle tilhørende meldinger?')) {
            adminActions.onRemove(item.id)
        }
    }

    // preventDefault holder brukeren på siden, og FormData leser teksten fra feltet med navn
    // message. onSendMessage leverer resultatet fra App etter at forespørselen er ferdig.
    async function handleSendMessage(event) {
        event.preventDefault()
        // Lagre referansen til skjemaet før await, slik at riktig felt kan tømmes etter svaret.
        const form = event.currentTarget
        const message = new FormData(form).get('message')

        const sent = await onSendMessage(item.id, message)
        // reset tømmer tekstfeltet etter en vellykket innsending. Ved feil blir teksten stående,
        // slik at brukeren kan prøve igjen.
        if (sent) {
            form.reset()
        }
    }

    return (
        <article className="case-card">
            <p>Saks-ID: {item.id}</p>
            <h3>{item.title}</h3>
            {/* Saker fra før navnefeltet ble innført vises med en egen tekst for manglende navn. */}
            <p>Innsender: <strong>{item.requesterName ?? 'Ikke oppgitt'}</strong></p>
            <p className="case-text">{item.description}</p>
            <p>Status: <strong>{item.status}</strong></p>

            {/* En sak uten meldinger viser fortsatt sendeskjemaet, men trenger ingen tom samtaleseksjon. */}
            {item.messages.length > 0 && (
                <section>
                    <h4>Meldinger i saken</h4>
                    {/*
                     * Hver melding får en React-nøkkel fra databasen. Under visningen konverteres
                     * det lagrede UTC-tidspunktet til lokal tid i nettleseren.
                     */}
                    {item.messages.map(message => {
                        // SQLite lagrer tidspunktet i UTC. Nettleseren viser lokal tid.
                        // T skiller dato fra klokkeslett, og Z forteller nettleseren at kildetiden er UTC.
                        const utcTimestamp = message.created_at.replace(' ', 'T') + 'Z'
                        const localTime = new Date(utcTimestamp).toLocaleString('nb-NO')

                        return (
                            <div key={message.id}>
                                <p><strong>{message.author}</strong> · {localTime}</p>
                                <p className="case-text">{message.body}</p>
                            </div>
                        )
                    })}
                </section>
            )}

            {/* App sender bare adminActions når tilgangssvaret gir brukerstøtterollen. */}
            {adminActions && (
                <div className="case-actions">
                    <button type="button" disabled={busy} onClick={() => adminActions.onEdit(item)}>
                        Rediger sak
                    </button>
                    <label>
                        Status{' '}
                        <select disabled={busy} value={item.status} onChange={handleChangeStatus}>
                            {caseStatuses.map(status => <option key={status}>{status}</option>)}
                        </select>
                    </label>
                    {/* Velgeren viser lagret prioritet og sender ID og nytt valg til App. */}
                    <label>
                        Prioritet{' '}
                        <select
                            disabled={busy}
                            value={item.priority}
                            onChange={event => adminActions.onChangePriority(item.id, event.target.value)}
                        >
                            {casePriorities.map(priority => <option key={priority}>{priority}</option>)}
                        </select>
                    </label>
                    <button type="button" disabled={busy} onClick={handleRemove}>
                        Slett sak
                    </button>
                </div>
            )}
            {/* Innsendingen er lik for begge roller. Etiketten forteller hvem meldingen er ment for. */}
            <form className="case-message-form" onSubmit={handleSendMessage}>
                <label htmlFor={messageFieldId}>{messageLabel}</label>
                <textarea id={messageFieldId} name="message" maxLength={5000} required disabled={busy} />
                <button disabled={busy}>Send melding</button>
            </form>
        </article>
    )
}

export default CaseCard
