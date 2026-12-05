import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './features/auth'
import { LanguageProvider } from './features/i18n'
import { supabaseConfigError } from './integrations/supabase/env'
import ConfigErrorPage from './pages/ConfigErrorPage'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      {supabaseConfigError ? (
        <ConfigErrorPage error={supabaseConfigError} />
      ) : (
        <AuthProvider>
          <App />
        </AuthProvider>
      )}
    </LanguageProvider>
  </StrictMode>,
)
