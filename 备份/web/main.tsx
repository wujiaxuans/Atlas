import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './app/App'

// CSS — order matters: base styles → Tailwind/theme → terminal overrides → dock v2
import './imports/styles.css'
import './styles/index.css'
import './styles/terminal.css'
import './styles/minidock-v2.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
