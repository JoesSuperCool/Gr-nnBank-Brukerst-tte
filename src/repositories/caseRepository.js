// Tar en sti relativt til /api, bruker GET som standard og kan motta en verdi som skal sendes i forespørselen.
// path er delen etter /api, method har GET som standard og body kan utelates. async gir kalleren et løfte
// som oppfylles med tolket JSON eller avvises ved nettverksfeil, feil innholdstype eller avvist
// HTTP-status.
async function request(path, method = 'GET', body) {
    // Sjekker eksplisitt mot undefined. Et tomt objekt for DELETE teller dermed som innhold.
    // JavaScript evaluerer høyresiden før den binder resultatet til hasBody. const sikrer at dette lokale
    // navnet peker på samme resultat resten av omfanget. !== er den strenge ulikhetssjekken. Ulik type alene er
    // nok til å få true.
    const hasBody = body !== undefined
    // Setter /api foran stien og venter til fetch har mottatt et HTTP-svar fra samme nettsted.
    // JavaScript evaluerer høyresiden før den binder resultatet til response. const sikrer at dette lokale
    // navnet peker på samme resultat resten av omfanget. await gir kontroll tilbake mens løftet venter.
    // Deretter fortsetter funksjonen med resultatet eller kaster feilen inn i den nærmeste relevante
    // catch-blokken.
    const response = await fetch('/api' + path, {
        // Bruker kortformen for å sette method-egenskapen lik variabelen med HTTP-metoden.
        // Objektets kortform betyr method: method. fetch leser feltet til venstre som en innstilling, og variabelen
        // på høyre side inneholder HTTP-metoden request fikk som argument.
        method,
        // Setter JSON-headeren når forespørselen har innhold. undefined lar fetch utelate innstillingen.
        // Spørsmålstegnet og kolon danner et ternært uttrykk. Testen står før ?, verdien ved sant står mellom ? og
        // :, og reservegrenen står etter kolon. JavaScript evaluerer bare grenen som testen velger.
        headers: hasBody ? { 'Content-Type': 'application/json' } : undefined,
        // Serialiserer verdien til JSON-tekst når det finnes innhold å sende.
        // Spørsmålstegnet og kolon danner et ternært uttrykk. Testen står før ?, verdien ved sant står mellom ? og
        // :, og reservegrenen står etter kolon. JavaScript evaluerer bare grenen som testen velger.
        body: hasBody ? JSON.stringify(body) : undefined
    // Lukker funksjonsblokken eller objektet og fullfører kallet.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    })

    // Leser Content-Type fra HTTP-headerne før kroppen tolkes.
    // Parentesene i response.headers.get avgrenser argumentene. Resultatet lagres som contentType med const,
    // slik at de neste stegene kan bruke samme verdi uten å tildele bindingen på nytt. Punktum velger
    // get-metoden på objektet til venstre, og parentesene avgrenser argumentene som sendes til metoden.
    const contentType = response.headers.get('Content-Type')
    // Sjekker om headeren inneholder application/json. Valgfri kjeding håndterer at headeren kan mangle.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres. Operatoren ?. stopper oppslaget hvis
    // venstresiden er null eller undefined. Dermed kan koden håndtere at den forventede verdien ennå ikke
    // finnes. includes gir true eller false. Dermed kan treffet brukes direkte i rutevalget eller valideringen.
    if (!contentType?.includes('application/json')) {
        // Kaster en forklarende feil til App når responsen er i et format API-klienten ikke kan bruke.
        // throw stopper utførelsen på dette punktet og sender feilen oppover i kallkjeden. Ved kjøring i en
        // async-funksjon fører det til at løftet avvises hvis feilen ikke fanges lokalt.
        throw new Error('Fikk ikke svar fra saksserveren. Prøv å laste siden på nytt.')
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }

    // Leser svarstrømmen og venter på at JSON-teksten er tolket som en JavaScript-verdi.
    // JavaScript evaluerer høyresiden før den binder resultatet til data. const sikrer at dette lokale navnet
    // peker på samme resultat resten av omfanget. await gir kontroll tilbake mens løftet venter. Deretter
    // fortsetter funksjonen med resultatet eller kaster feilen inn i den nærmeste relevante catch-blokken.
    const data = await response.json()
    // response.ok er true for status 200 til 299. Blokken håndterer andre statuser.
    // Parentesene avgrenser uttrykket som JavaScript vurderer som sant eller usant. Bare et sannhetsaktig
    // resultat fører til at den tilknyttede handlingen kjøres.
    if (!response.ok) {
        // Gjør serverens feilmelding om til en Error som App kan vise i den felles catch-blokken.
        // throw stopper utførelsen på dette punktet og sender feilen oppover i kallkjeden. Ved kjøring i en
        // async-funksjon fører det til at løftet avvises hvis feilen ikke fanges lokalt.
        throw new Error(data.message)
    // Avslutter vilkårsblokken. Neste steg ligger utenfor sjekken.
    // Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
    // lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
    }
    // Returnerer den ferdig tolkede verdien ved et vellykket svar.
    // return avslutter den aktuelle funksjonskjøringen med uttrykket på høyre side. Verdien sendes til
    // kalleren, eller blir resultatet fra callbacken dersom linjen står i en callback.
    return data
// Avslutter funksjonen request.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}

// Samler API-klientens navngitte operasjoner i én standardeksport som App importerer.
// export gjør verdien tilgjengelig for andre moduler gjennom ES-modulsystemet. Importøren får den samme
// deklarerte verdien ved å bruke standardimport eller samsvarende navngitt import.
export default {
    // Henter objektet med isAdmin fra /api/access ved å bruke standardmetoden GET.
    // Pilen skiller parameterne fra funksjonskroppen. Funksjonen kan lese variablene i det omsluttende omfanget
    // der den er definert.
    getAccess: () => request('/access'),

    // Henter synlige saker med meldinger fra /api/cases med GET.
    // Pilen skiller parameterne fra funksjonskroppen. Funksjonen kan lese variablene i det omsluttende omfanget
    // der den er definert.
    getCases: () => request('/cases'),
    // Sender saksfeltene som JSON med POST. Svaret er den lagrede saken med ID og standardverdier.
    // Pilen skiller parameterne fra funksjonskroppen. Funksjonen kan lese variablene i det omsluttende omfanget
    // der den er definert.
    create: (fields) => request('/cases', 'POST', fields),
    // Bruker saks-ID-en i stien og sender feltene som endres med PATCH.
    // Pilen skiller parameterne fra funksjonskroppen. Funksjonen kan lese variablene i det omsluttende omfanget
    // der den er definert.
    update: (id, fields) => request(`/cases/${id}`, 'PATCH', fields),
    // Bruker DELETE på én saks-ID. Det tomme objektet serialiseres og oppfyller serverens krav om JSON.
    // Pilen skiller parameterne fra funksjonskroppen. Funksjonen kan lese variablene i det omsluttende omfanget
    // der den er definert.
    remove: (id) => request(`/cases/${id}`, 'DELETE', {}),
    // Bruker POST på sakens meldingsrute. Kortformen { message } gir serveren feltet den leser.
    // Pilen skiller parameterne fra funksjonskroppen. Funksjonen kan lese variablene i det omsluttende omfanget
    // der den er definert.
    sendMessage: (id, message) => request(`/cases/${id}/messages`, 'POST', { message })
// Avslutter blokken eller objektet som ble åpnet på dette nivået.
// Hver avsluttende parentes eller klamme tilsvarer en åpning på samme syntaktiske nivå. Når dette nivået
// lukkes, kan uttrykket behandles som én ferdig verdi eller blokk.
}
