import '../css/CaseForm.css'

// Skjemaet bruker samme felter ved oppretting og redigering. editingCase gir startverdier, mens
// onSave og onCancel lar App bestemme hva som skjer etter innsending eller avbrudd.
function CaseForm({ editingCase, busy, onSave, onCancel }) {
    // App sender den valgte saken ved redigering. Ved oppretting får skjemaet ingen sak å fylle inn.
    const isEditing = Boolean(editingCase)
    // Eldre saker uten innsendernavn kan fortsatt redigeres.
    const requiresRequesterName = !isEditing || Boolean(editingCase.requesterName)

    // Skjemaet leser verdiene som står i feltene når brukeren trykker på lagringsknappen. Det
    // samler dem i et objekt og venter på at onSave har rapportert resultatet.
    async function handleSubmit(event) {
        // Stopp nettleserens vanlige innsending. App lagrer saken via API-et på samme side.
        event.preventDefault()
        const form = event.currentTarget
        // FormData leser de nåværende verdiene med de samme navnene som står på feltene.
        const fields = new FormData(form)
        const requesterName = fields.get('requesterName').trim()
        const values = {
            title: fields.get('title'),
            description: fields.get('description')
        }

        // Et innskrevet navn sendes med. Et valgfritt felt som er tomt på en eldre sak utelates,
        // slik at serveren kan beholde den eksisterende verdien.
        if (requesterName || requiresRequesterName) {
            values.requesterName = requesterName
        }

        const saved = await onSave(values)
        // onSave gir true etter at serveren har lagret saken. Feltverdiene beholdes ved false og
        // kan brukes i neste forsøk.
        if (saved) {
            form.reset()
        }
    }

    return (
        <form className="case-form" onSubmit={handleSubmit}>
            <h2>{isEditing ? 'Rediger sak' : 'Opprett ny sak'}</h2>

            <label htmlFor="requesterName">Innsenders navn</label>
            <input
                id="requesterName"
                name="requesterName"
                autoComplete={isEditing ? 'off' : 'name'}
                defaultValue={editingCase?.requesterName ?? ''}
                maxLength={120}
                required={requiresRequesterName}
            />

            {/* defaultValue fyller inn den lagrede tittelen ved oppstart. Deretter styrer brukeren feltet direkte. */}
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

            <button disabled={busy}>
                {isEditing ? 'Lagre endringer' : 'Opprett sak'}
            </button>

            {/* Avbryt ber App skifte tilbake til oppretting uten å sende skjemaverdiene til API-et. */}
            {isEditing && (
                <button type="button" onClick={onCancel} disabled={busy}>
                    Avbryt
                </button>
            )}
        </form>
    )
}

export default CaseForm
