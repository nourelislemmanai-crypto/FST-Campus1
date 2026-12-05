import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Reset the scroll position when navigating between pages.
 * Hash links are left to the browser so anchors keep working.
 */
export function ScrollToTop() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      return
    }

    window.scrollTo(0, 0)
  }, [pathname, hash])

  return null
}
