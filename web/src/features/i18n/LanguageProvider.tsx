import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { LanguageContext } from './languageContext'
import {
  translations,
  type Language,
} from './translations'

const STORAGE_KEY = 'fst-campus-language'

function getInitialLanguage(): Language {
  if (typeof window === 'undefined') {
    return 'fr'
  }

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored === 'fr' || stored === 'ar') {
      return stored
    }
  } catch {
    // Storage can be unavailable in restricted browser contexts.
  }

  return 'fr'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(getInitialLanguage)
  const t = translations[language]
  const isRtl = language === 'ar'

  useLayoutEffect(() => {
    const root = document.documentElement
    root.lang = language
    root.dir = isRtl ? 'rtl' : 'ltr'
  }, [language, isRtl])

  useEffect(() => {
    const description = document.querySelector('meta[name="description"]')
    if (description) {
      description.setAttribute('content', t.meta.description)
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, language)
    } catch {
      // Persisting the preference is optional.
    }
  }, [language, t])

  const value = useMemo(
    () => ({ language, setLanguage, t, isRtl }),
    [language, t, isRtl],
  )

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  )
}
