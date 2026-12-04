// Laster CSS som styrer skjemaboksen, avstanden mellom feltene og utseendet til knappene.
import '../css/CaseForm.css'

// Pakker ut en eventuell redigeringssak, opptattstatus og funksjonene App har gitt for lagring og avbrudd.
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
            // Legger inn verdien fra tekstområdet under description. Serveren validerer feltet før lagring.
            description: fields.get('description')
        // Avslutter blokken eller objektet som ble åpnet på dette nivået.
        }

        // Legger navnet ved når noen har skrevet det inn eller skjemaet krever det.
        if (requesterName || requiresRequesterName) {
            // Setter requesterName på samme objekt som allerede inneholder tittel og beskrivelse.
            values.requesterName = requesterName
        // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
        }

        // Venter på App sin lagringsfunksjon, som returnerer true ved vellykket oppretting eller oppdatering.
        const saved = await onSave(values)
        // Kontrollerer svaret før skjemaet kan tømme eller gjenopprette feltene.
        if (saved) {
            // Gjenoppretter skjemaets startverdier. Ved ny sak er det tomme felter.
            form.reset()
        // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
        }
    // Avslutter funksjonen handleSubmit.
    }

    // Returnerer JSX for skjemaet som brukes i begge modi.
    return (
        // Bruker case-form til utseende og handleSubmit til å ta imot innsendingen.
        <form className="case-form" onSubmit={handleSubmit}>
            {/* Viser overskrift ut fra om skjemaet har fått en redigeringssak. */}
            <h2>{isEditing ? 'Rediger sak' : 'Opprett ny sak'}</h2>

            {/* Knytter etiketten for navn til feltet med ID requesterName. */}
            <label htmlFor="requesterName">Innsenders navn</label>
            {/*
             * Tekstfeltet samler innsenderens navn ved oppretting eller redigering.
             * id gir label en konkret kontroll å peke på.
             * name bestemmer nøkkelen FormData bruker til å hente navnet.
             * Ber nettleseren foreslå personnavn ved oppretting og slå av autofullføring ved redigering.
             * Bruker lagret navn hvis det finnes. Valgfri kjeding og ?? gir tom streng når sak eller navn mangler.
             * Begrenser navnet til 120 tegn i nettleseren, samme grense som API-et sjekker.
             * Lar nettleseren kreve navnet bare i tilfellene beskrevet av requiresRequesterName.
             */}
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
            {/*
             * En vanlig input samler den korte tittelen på saken.
             * id samsvarer med htmlFor på etiketten.
             * name brukes av FormData og matcher nøkkelen i innsendingen.
             * Bruker lagret tittel som startverdi hvis editingCase finnes.
             * maxLength begrenser tittelen til 120 tegn i nettleseren.
             * required ber nettleseren stoppe innsending når tittelfeltet er tomt.
             */}
            <input
                id="title"
                name="title"
                defaultValue={editingCase?.title}
                maxLength={120}
                required
            />

            {/* Knytter etiketten til tekstområdet for beskrivelse. */}
            <label htmlFor="description">Beskrivelse</label>
            {/*
             * textarea gir plass til en beskrivelse som går over flere linjer.
             * id gir etiketten et mål og gjør at klikk på etiketten kan fokusere feltet.
             * name brukes som nøkkel når handleSubmit leser beskrivelsen med FormData.
             * Fyller feltet med lagret beskrivelse ved redigering. Ved oppretting finnes det ingen startverdi.
             * Setter 5000 som nettleserens tegnbegrensning, i samsvar med serverens feltgrense.
             * required gjør at kontrollen må ha en verdi for å kunne sende skjemaet.
             */}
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
            {/* Lukker knappen etter innholdet. */}
            </button>

            {/* Viser avbrytknappen bare hvis det finnes en sak som er i redigeringsmodus. */}
            {isEditing && (
                // type button unngår innsending. onClick kaller App sitt avbrudd og busy styrer om knappen kan trykkes.
                <button type="button" onClick={onCancel} disabled={busy}>
                    {/* Teksten identifiserer handlingen som lukker redigeringsmodusen. */}
                    Avbryt
                {/* Lukker knappen etter innholdet. */}
                </button>
            /* Avslutter det betingede uttrykket som styrer om denne delen vises. */
            )}
        {/* Lukker skjemaet etter innholdet. */}
        </form>
    // Avslutter det parentesinnpakkede uttrykket.
    )
// Avslutter funksjonen CaseForm.
}

// Standardeksporterer CaseForm slik at App kan gjenbruke skjemaet i begge modi.
export default CaseForm
