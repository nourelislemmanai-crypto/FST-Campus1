import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './features/auth'
import { LanguageProvider } from './features/i18n'

/**
 * The app always renders, even when Supabase is not configured.
 * AuthProvider reports "no session" in that case and the demo routes
 * under /modules/* (and the public announcements) work without a backend.
 * Only the auth flows show the configuration error page (see
 * routes/RequireSupabase).
 */
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </LanguageProvider>
  </StrictMode>,
)
