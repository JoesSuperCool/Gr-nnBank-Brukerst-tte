// Tar en sti relativt til /api, bruker GET som standard og kan motta en verdi som skal sendes i forespørselen.
async function request(path, method = 'GET', body) {
    // Sjekker eksplisitt mot undefined.
    const hasBody = body !== undefined
    // Setter /api foran stien og venter til fetch har mottatt et HTTP-svar fra samme nettsted.
    const response = await fetch('/api' + path, {
        // Bruker kortformen for å sette method-egenskapen lik variabelen med HTTP-metoden.
        method,
        // Setter JSON-headeren når forespørselen har innhold.
        headers: hasBody ? { 'Content-Type': 'application/json' } : undefined,
        // Serialiserer verdien til JSON-tekst når det finnes innhold å sende.
        body: hasBody ? JSON.stringify(body) : undefined
    })

    // Leser Content-Type fra HTTP-headerne før kroppen tolkes.
    const contentType = response.headers.get('Content-Type')
    // Sjekker om headeren inneholder application/json.
    if (!contentType?.includes('application/json')) {
        // Kaster en forklarende feil til App når responsen er i et format API-klienten ikke kan bruke.
        throw new Error('Fikk ikke svar fra saksserveren. Prøv å laste siden på nytt.')
    }

    // Leser svarstrømmen og venter på at JSON-teksten er tolket som en JavaScript-verdi.
    const data = await response.json()
    // response.ok er true for status 200 til 299.
    if (!response.ok) {
        // Gjør serverens feilmelding om til en Error som App kan vise i den felles catch-blokken.
        throw new Error(data.message)
    }
    // Returnerer den ferdig tolkede verdien ved et vellykket svar.
    return data
}

// Samler API-klientens navngitte operasjoner i én standardeksport som App importerer.
export default {
    // Henter objektet med isAdmin fra /api/access ved å bruke standardmetoden GET.
    getAccess: () => request('/access'),

    // Henter synlige saker med meldinger fra /api/cases med GET.
    getCases: () => request('/cases'),
    // Sender saksfeltene som JSON med POST.
    create: (fields) => request('/cases', 'POST', fields),
    // Bruker saks-ID-en i stien og sender feltene som endres med PATCH.
    update: (id, fields) => request(`/cases/${id}`, 'PATCH', fields),
    // Bruker DELETE på én saks-ID.
    remove: (id) => request(`/cases/${id}`, 'DELETE', {}),
    // Bruker POST på sakens meldingsrute.
    sendMessage: (id, message) => request(`/cases/${id}/messages`, 'POST', { message })
}
