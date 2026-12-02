// Dette er nettleserens klient for saks-API-et. Serverens separate repository håndterer SQLite.
// Sender forespørsler til API-et og leser JSON-svaret.
async function request(path, method = 'GET', body) {
    // Forespørselen går til samme opphav, slik at nettleseren kan sende eierens informasjonskapsel.
    const response = await fetch('/api' + path, {
        method,
        headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body)
    })

    // Leser svaret og viser eventuelle serverfeil i appen.
    if (!response.headers.get('Content-Type')?.includes('application/json')) {
        throw new Error('Fikk ikke svar fra saksserveren. Prøv å laste siden på nytt.')
    }

    // Tolk JSON først. Ved HTTP-feil inneholder JSON-svaret feilmeldingen som appen kan vise.
    const data = await response.json()
    if (!response.ok) {
        throw Object.assign(new Error(data.message), { status: response.status })
    }
    return data
}

// Samler API-kallene som appen bruker til tilgang og saksbehandling.
export default {
    // Appen henter rollen når siden åpnes.
    getAccess: () => request('/access'),

    // Saker og meldinger.
    getCases: () => request('/cases'),
    create: (fields) => request('/cases', 'POST', fields),
    // PATCH sender feltene som skal endres. Det samme kallet brukes for redigering og statusbytte.
    update: (id, fields) => request(`/cases/${id}`, 'PATCH', fields),
    // Sletting sender et tomt objekt fordi API-et krever JSON også for DELETE.
    remove: (id) => request(`/cases/${id}`, 'DELETE', {}),
    // Meldingen sendes til den aktuelle saken. API-et avgjør hvilken avsender som skal lagres.
    sendMessage: (id, message) => request(`/cases/${id}/messages`, 'POST', { message })
}
