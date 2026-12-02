import '../css/CaseForm.css'

// Bruker samme skjema til å opprette og redigere saker.
function CaseForm({ editingCase, busy, onSave, onCancel }) {
    // Beholder feltene hvis lagringen mislykkes, slik at brukeren kan prøve igjen.
    async function handleSubmit(event) {
        // Hindrer vanlig skjemanavigasjon og leser feltene fra skjemaet som ble sendt inn.
        event.preventDefault()
        const form = event.currentTarget
        const fields = new FormData(form)
        const saved = await onSave({
            title: fields.get('title'),
            description: fields.get('description')
        })

        // Tømmer feltene når App bekrefter at serveren har lagret saken.
        if (saved) {
            form.reset()
        }
    }

    return (
        <form className="case-form" onSubmit={handleSubmit}>
            {/* Overskriften og lagringsknappen følger samme opprettings- eller redigeringsmodus. */}
            <h2>{editingCase ? 'Rediger sak' : 'Opprett ny sak'}</h2>

            {/* Viser de lagrede verdiene når en sak redigeres. */}
            <label htmlFor="title">Tittel</label>
            <input
                id="title"
                name="title"
                defaultValue={editingCase?.title}
                maxLength={120}
                required
            />

            {/* Feltetikettene kobles til feltene med ID. Required og maxLength gir nettleseren regler for innsending. */}
            <label htmlFor="description">Beskrivelse</label>
            <textarea
                id="description"
                name="description"
                defaultValue={editingCase?.description}
                maxLength={5000}
                required
            />

            {/* Låser knappene mens serveren behandler forespørselen. */}
            <button disabled={busy}>
                {editingCase ? 'Lagre endringer' : 'Opprett sak'}
            </button>

            {/* Avbryt vises i redigeringsmodus og lar App gå tilbake til oppretting. */}
            {editingCase && (
                <button type="button" onClick={onCancel} disabled={busy}>
                    Avbryt
                </button>
            )}
        </form>
    )
}

export default CaseForm
