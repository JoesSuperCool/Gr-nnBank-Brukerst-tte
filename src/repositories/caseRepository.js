// Dette er nettleserens klient for saks-API-et. Serverens separate repository håndterer SQLite.
// Denne funksjonen tar en API-sti, HTTP-metode og et valgfritt innhold. Den serialiserer innholdet
// som JSON og returnerer et tolket svar, slik at komponentene kan arbeide med JavaScript-verdier.
async function request(path, method = 'GET', body) {
    // En forespørsel uten innhold trenger ingen JSON-header. Skrivende kall sender begge deler.
    const hasBody = body !== undefined
    // Forespørselen går til samme opphav, slik at nettleseren kan sende eierens informasjonskapsel.
    const response = await fetch('/api' + path, {
        method,
        headers: hasBody ? { 'Content-Type': 'application/json' } : undefined,
        body: hasBody ? JSON.stringify(body) : undefined
    })

    // Leser svaret og viser eventuelle serverfeil i appen.
    // Hvis nettserveren svarer med HTML, gir vi en forklaring før vi forsøker å tolke svaret som JSON.
    const contentType = response.headers.get('Content-Type')
    // Nettserveren kan returnere et svar i et annet format enn API-et, for eksempel HTML.
    // Innholdstypen avgjør om det gir mening å lese svaret som JSON.
    if (!contentType?.includes('application/json')) {
        throw new Error('Fikk ikke svar fra saksserveren. Prøv å laste siden på nytt.')
    }

    // Tolk JSON først. Ved HTTP-feil inneholder JSON-svaret feilmeldingen som appen kan vise.
    const data = await response.json()
    // fetch leverer et Response-objekt også ved HTTP-feil. Ved å kaste en Error med serverens
    // melding kan App behandle avviste kall i samme catch-blokk som andre feil.
    if (!response.ok) {
        throw new Error(data.message)
    }
    return data
}

// Objektet navngir operasjonene App bruker. Hver korte funksjon velger sti og metode, mens request
// står for de felles stegene ved sending og svar.
export default {
    // Appen henter rollen når siden åpnes.
    getAccess: () => request('/access'),

    // Saker og meldinger.
    // GET returnerer sakene nettleseren har tilgang til, med meldinger for hver sak.
    getCases: () => request('/cases'),
    // Svaret på oppretting inneholder ID og standardstatus fra databasen.
    create: (fields) => request('/cases', 'POST', fields),
    // PATCH sender feltene som skal endres. Det samme kallet brukes for redigering og statusbytte.
    update: (id, fields) => request(`/cases/${id}`, 'PATCH', fields),
    // Sletting sender et tomt objekt fordi API-et krever JSON også for DELETE.
    remove: (id) => request(`/cases/${id}`, 'DELETE', {}),
    // Meldingen sendes til den aktuelle saken. API-et avgjør hvilken avsender som skal lagres.
    sendMessage: (id, message) => request(`/cases/${id}/messages`, 'POST', { message })
}
