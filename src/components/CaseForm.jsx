// Laster CSS som styrer skjemaboksen, avstanden mellom feltene og utseendet til knappene.
import '../css/CaseForm.css'

// Viser skjemaet for ? opprette eller redigere en sak.
function CaseForm({ editingCase, busy, onSave, onCancel }) {
    // Boolean gir true når et saksobjekt er valgt og false når skjemaet brukes til oppretting.
    const isEditing = Boolean(editingCase)
    // Navnet er påkrevd for nye saker og ved redigering av saker som har et lagret innsendernavn.
    const requiresRequesterName = !isEditing || Boolean(editingCase.requesterName)

    // Tar imot skjemahendelsen og lar funksjonen vente på lagringsresultatet med await.
    async function handleSubmit(event) {
        // Hindrer at nettleseren sender skjemaet som en vanlig navigering når brukeren trykker Lagre.
        event.preventDefault()
        // Henter selve form-elementet fra currentTarget før funksjonen begynner å vente.
        const form = event.currentTarget
        // FormData samler feltene under navnene som er satt med name i JSX.
        const fields = new FormData(form)
        // Henter navnefeltet og fjerner blanktegn foran og bak teksten.
        const requesterName = fields.get('requesterName').trim()
        // Begynner objektet som App sender til API-et ved lagring.
        const values = {
            // Legger inn feltverdien med name title under nøkkelen som API-et forventer.
            title: fields.get('title'),
            // Legger inn verdien fra tekstområdet under description.
            description: fields.get('description')
        }

        // Legger navnet ved når noen har skrevet det inn eller skjemaet krever det.
        if (requesterName || requiresRequesterName) {
            // Setter requesterName på samme objekt som allerede inneholder tittel og beskrivelse.
            values.requesterName = requesterName
        }

        // Venter på App sin lagringsfunksjon, som returnerer true ved vellykket oppretting eller oppdatering.
        const saved = await onSave(values)
        // Kontrollerer svaret før skjemaet kan tømme eller gjenopprette feltene.
        if (saved) {
            // Gjenoppretter skjemaets startverdier.
            form.reset()
        }
    }

    // Returnerer JSX for skjemaet som brukes i begge modi.
    return (
        // Bruker case-form til utseende og handleSubmit til å ta imot innsendingen.
        <form className="case-form" onSubmit={handleSubmit}>
            {/* Viser overskrift ut fra om skjemaet har fått en redigeringssak. */}
            <h2>{isEditing ? 'Rediger sak' : 'Opprett ny sak'}</h2>

            {/* Knytter etiketten for navn til feltet med ID requesterName. */}
            <label htmlFor="requesterName">Innsenders navn</label>
            {/* Tekstfeltet samler innsenderens navn ved oppretting eller redigering. */}
            <input
                id="requesterName"
                name="requesterName"
                autoComplete={isEditing ? 'off' : 'name'}
                defaultValue={editingCase?.requesterName ?? ''}
                maxLength={120}
                required={requiresRequesterName}
            />

            {/* Knytter tittelfeltets etikett til kontrollen med samme ID. */}
            <label htmlFor="title">Tittel</label>
            {/* En vanlig input samler den korte tittelen på saken. */}
            <input
                id="title"
                name="title"
                defaultValue={editingCase?.title}
                maxLength={120}
                required
            />

            {/* Knytter etiketten til tekstområdet for beskrivelse. */}
            <label htmlFor="description">Beskrivelse</label>
            {/* textarea gir plass til en beskrivelse som går over flere linjer. */}
            <textarea
                id="description"
                name="description"
                defaultValue={editingCase?.description}
                maxLength={5000}
                required
            />

            {/* Knappen sender skjemaet med standardtypen submit og er deaktivert mens API-kallet pågår. */}
            <button disabled={busy}>
                {/* Velger teksten som forklarer om klikket oppretter en ny sak eller lagrer endringer. */}
                {isEditing ? 'Lagre endringer' : 'Opprett sak'}
            </button>

            {/* Viser avbrytknappen bare hvis det finnes en sak som er i redigeringsmodus. */}
            {isEditing && (
                // type button unngår innsending.
                <button type="button" onClick={onCancel} disabled={busy}>
                    {/* Teksten identifiserer handlingen som lukker redigeringsmodusen. */}
                    Avbryt
                </button>
            )}
        </form>
    )
}

// Standardeksporterer CaseForm slik at App kan gjenbruke skjemaet i begge modi.
export default CaseForm
