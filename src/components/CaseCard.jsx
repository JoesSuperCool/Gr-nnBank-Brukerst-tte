import { caseStatuses } from '../caseStatuses.js'
import '../css/CaseCard.css'

// Viser en sak med status, meldinger og eventuelle administratorknapper.
function CaseCard({ item, adminActions, busy }) {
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

        if (await adminActions.onSendMessage(item.id, message)) {
            form.reset()
        }
    }

    return (
        <article className="case-card">
            <p>
                Saks-ID: {item.id}

            </p>
            <h3>{item.title}</h3>
            <p className="case-text">{item.description}</p>
            <p>Status: <strong>{item.status}</strong></p>

            {item.messages.length > 0 && (
                <section>
                    <h4>Meldinger fra brukerstøtte</h4>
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

            {/* Viser saksbehandling for brukerstøtte. */}
            {adminActions && (
                <>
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
                        <button type="button" disabled={busy} onClick={handleRemove}>
                            Slett sak
                        </button>
                    </div>
                    <form className="case-message-form" onSubmit={handleSendMessage}>
                        <label htmlFor={messageFieldId}>Melding til sakseier</label>
                        <textarea id={messageFieldId} name="message" maxLength={5000} required />
                        <button disabled={busy}>Send melding</button>
                    </form>
                </>
            )}
        </article>
    )
}

export default CaseCard
