import { useEffect } from 'react'
import { useLanguage } from '../features/i18n'

export function usePageTitle(title: string, appendBrand = true) {
  const { t } = useLanguage()

  useEffect(() => {
    document.title = appendBrand ? `${title} — ${t.brand.name}` : title

    return () => {
      document.title = t.meta.title
    }
  }, [title, appendBrand, t])
}
