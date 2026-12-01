# GrønnBank brukerstøtte

Ansatte kan registrere saker og lese status og meldinger fra den samme nettleserprofilen. En informasjonskapsel identifiserer nettleseren. Hvis den slettes eller utløper, kan brukeren ikke lenger hente de gamle sakene. Bruk den tilordnede nettleserprofilen. Personer som deler en profil, deler saksoversikten.

Enheter i adminpoolen får tilgang til alle saker og kan opprette, redigere, endre status, sende meldinger til sakseier og slette saker. Tidligere saker knyttet til brukerkontoer vises fortsatt for brukerstøtte.

## IP-plan

| Maskin | Segment | Adresse |
| --- | --- | --- |
| GB-WEB01 | Server og administrasjon | Statisk 192.168.20.3/28 |
| GB-ADM01 | Server og administrasjon | DHCP 192.168.20.4–192.168.20.14 |
| GB-CLI01 | Brukere | DHCP 192.168.10.3–192.168.10.53 |

Bruk 192.168.10.0/24 for klientnettet dersom ingen annen maske er fastsatt. Tillat TCP 443 fra begge segmenter til webserveren og behold klientens opprinnelige IP-adresse. Hold adminpoolen forbeholdt administrasjonsklienter. Serveren avgjør administratortilgang ut fra TCP-forbindelsens kildeadresse og bruker direkte HTTPS.

Kommandoene npm start, npm run dev, npm run preview og npm run dev:api leser en eventuell .env-fil i prosjektmappen. Verdier som allerede er satt i terminalen eller tjenesten har forrang.

## Installasjon på GB-WEB01

1. Installer Node.js 24 eller nyere og kopier prosjektet til webserveren.
2. Kjør npm ci og npm run build fra prosjektmappen.
3. Sett GRONNBANK_TLS_CERT og GRONNBANK_TLS_KEY til filstiene til sertifikatet og nøkkelen. Sertifikatet må dekke 192.168.20.3 og være klarert på begge VM-ene.
4. Kjør npm start under en tjenestekonto som kan lese nøkkelen, skrive til datamappen og lytte på TCP 443. Åpne https://192.168.20.3. SQLite lagrer data i data/helpdesk.sqlite som standard. Ta med filen i sikkerhetskopieringen.
5. Registrer en sak fra bruker-VM-en. Kontroller at saken vises i den samme nettleserprofilen og er skjult i en annen profil på bruker-VM-en. Kontroller fra admin-VM-en at brukerstøtte kan oppdatere, sende melding og slette.

Kjør npm run dev for lokal utvikling og åpne http://127.0.0.1:5173. Vite kjører både nettsiden og API-et. Sett GRONNBANK_DEV_ADMIN=1 før oppstart for å teste brukerstøtte lokalt. Kjør npm run build og npm run preview for å teste produksjonsbygget lokalt.

## Saksflyt

    Registrert (Åpen) → Under behandling → Avsluttet

Brukerstøtte vurderer saken, setter status til Under behandling og kan sende en melding. Brukeren leser meldingen ved å oppdatere saksoversikten. Brukerstøtte kan avslutte eller gjenåpne saken. Ved sletting fjernes også meldingene.
