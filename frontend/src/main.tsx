import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/barlow/400.css'
import '@fontsource/barlow/500.css'
import '@fontsource/barlow/600.css'
import '@fontsource/barlow-condensed/600.css'
import '@fontsource/barlow-condensed/700.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/components.css'
import './styles/auth.css'
import './styles/profile.css'
import './styles/sessions.css'
import './styles/competitions.css'
import './styles/goals.css'
import './styles/materials.css'
import './styles/measurements.css'
import './styles/analytics.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
