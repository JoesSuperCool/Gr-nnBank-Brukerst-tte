import React from 'react'
import ReactDOM from 'react-dom/client'

// App er rotkomponenten. Det globale stilarket brukes på tvers av hele siden.
import App from './App.jsx'
import './index.css'

// Kobler React-applikasjonen til HTML-dokumentet.
// StrictMode kjører blant annet effekter på nytt under utvikling for å sjekke oppryddingen.
// Oppretter en React-rot i elementet med ID root fra index.html.
ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
)
