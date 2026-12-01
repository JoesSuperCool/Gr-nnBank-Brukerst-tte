import React from 'react'
import ReactDOM from 'react-dom/client'

import App from './App.jsx'
import './index.css'

// Kobler React-applikasjonen til HTML-dokumentet.
// StrictMode kjører blant annet effekter på nytt under utvikling for å sjekke oppryddingen.
ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
)
