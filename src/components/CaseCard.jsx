import { caseStatuses } from '../caseStatuses.js'
import '../css/CaseCard.css'

// Viser samtalen og meldingsskjemaet for begge roller.
function CaseCard({ item, adminActions, onSendMessage, busy }) {
    // Saks-ID-en kobler etiketten til riktig felt når flere kort vises.
    const messageFieldId = `message-${item.id}`

    // Sender den valgte statusen til appen.
    function handleChangeStatus(event) {
        adminActions.onChangeStatus(item.id, event.target.value)
    }

    // Ber om bekreftelse før saken slettes.
    function handleRemove() {
        if (window.confirm('Slette saken og alle tilhørende meldinger?')) {
            adminActions.onRemove(item.id)
        }
    }

    // Sender meldingen og tømmer feltet først når lagringen lykkes.
    async function handleSendMessage(event) {
        event.preventDefault()
        const form = event.currentTarget
        const message = new FormData(form).get('message')

        if (await onSendMessage(item.id, message)) {
            form.reset()
        }
    }

    // Kortet viser de lagrede saksfeltene og bruker saks-ID-en til å identifisere meldingsfeltet.
    return (
        <article className="case-card">
            <p>
                Saks-ID: {item.id}

            </p>
            <h3>{item.title}</h3>
            {/* Saker fra før navnefeltet ble innført vises med en egen tekst for manglende navn. */}
            <p>Innsender: <strong>{item.requesterName ?? 'Ikke oppgitt'}</strong></p>
            <p className="case-text">{item.description}</p>
            <p>Status: <strong>{item.status}</strong></p>

            {/* Meldingsdelen vises når saken har meldinger. React bruker meldings-ID som nøkkel for hver oppføring. */}
            {item.messages.length > 0 && (
                <section>
                    <h4>Meldinger i saken</h4>
                    {item.messages.map(message => {
                        // SQLite lagrer tidspunktet i UTC. Nettleseren viser lokal tid.
                        const date = new Date(message.created_at.replace(' ', 'T') + 'Z')

                        return (
                            <div key={message.id}>
                                <p><strong>{message.author}</strong> · {date.toLocaleString('nb-NO')}</p>
                                <p className="case-text">{message.body}</p>
                            </div>
                        )
                    })}
                </section>
            )}

            {/* Redigering, statusendring og sletting er forbeholdt brukerstøtte. */}
            {adminActions && (
                <div className="case-actions">
                    <button type="button" disabled={busy} onClick={() => adminActions.onEdit(item)}>
                        Rediger sak
                    </button>
                    {/* Statusvelgeren viser siste lagrede status og sender valget videre til App. */}
                    <label>
                        Status{' '}
                        <select disabled={busy} value={item.status} onChange={handleChangeStatus}>
                            {caseStatuses.map(status => <option key={status}>{status}</option>)}
                        </select>
                    </label>
                    <button type="button" disabled={busy} onClick={handleRemove}>
                        Slett sak
                    </button>
                </div>
            )}
            {/* Begge roller bruker samme skjema. Etiketten viser mottakeren, og feltene deaktiveres mens en handling pågår. */}
            <form className="case-message-form" onSubmit={handleSendMessage}>
                <label htmlFor={messageFieldId}>
                    {adminActions ? 'Melding til sakseier' : 'Melding til brukerstøtte'}
                </label>
                <textarea id={messageFieldId} name="message" maxLength={5000} required disabled={busy} />
                <button disabled={busy}>Send melding</button>
            </form>
        </article>
    )
}

export default CaseCard
