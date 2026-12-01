import React from 'react'
import ReactDOM from 'react-dom/client'

import App from './App.jsx'
import './index.css'

// Kobler React-applikasjonen til HTML-dokumentet.
// StrictMode hjelper med å oppdage feil under utvikling.
ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
)
