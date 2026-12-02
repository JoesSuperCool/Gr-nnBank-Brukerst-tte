import React from 'react'
import ReactDOM from 'react-dom/client'

// App er rotkomponenten. Det globale stilarket brukes på tvers av hele siden.
import App from './App.jsx'
import './index.css'

// React knyttes til elementet med ID root fra index.html. render viser App der, og StrictMode
// kjører ekstra utviklingssjekker for blant annet opprydding av effekter.
ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
)
