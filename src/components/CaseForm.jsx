import '../css/CaseForm.css'

// Bruker samme skjema til å opprette og redigere saker.
function CaseForm({ editingCase, busy, onSave, onCancel }) {
    // Leser feltene og tømmer skjemaet når serveren har lagret saken.
    async function handleSubmit(event) {
        event.preventDefault()
        const form = event.currentTarget
        // Feltenes name-attributter svarer til nøklene API-et forventer.
        const values = Object.fromEntries(new FormData(form))
        if (await onSave(values)) form.reset()
    }

    return (
        <form className="case-form" onSubmit={handleSubmit}>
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

            {editingCase && (
                <button type="button" onClick={onCancel} disabled={busy}>
                    Avbryt
                </button>
            )}
        </form>
    )
}

export default CaseForm
