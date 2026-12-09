// Importerer React for tilgang til React.StrictMode i JSX nedenfor.
import React from 'react'
// Importerer ReactDOMs klientinngang, som monterer React i DOM-en.
import ReactDOM from 'react-dom/client'

// Importerer App som inneholder hele brukergrensesnittet.
import App from './App.jsx'
// Laster globale CSS-regler som gjelder gjennom hele appen.
import './index.css'

// Monterer React i HTML-elementet med ID-en root.
ReactDOM.createRoot(document.getElementById('root')).render(
    // StrictMode slår på ekstra utviklingssjekker rundt App og dens komponenter.
    <React.StrictMode>
        {/* Monterer App som rotkomponenten i elementet fra index.html. */}
        <App />
    </React.StrictMode>
)
