import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

/**
 * Application entry point.
 * StrictMode is on — it runs component lifecycle hooks twice in development
 * to catch side-effects. This is normal; it won't happen in production.
 */
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
