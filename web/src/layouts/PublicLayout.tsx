import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { Footer } from '../components/layout/Footer'
import { Header } from '../components/layout/Header'
import { ScrollToTop } from '../components/layout/ScrollToTop'
import { PageLoader } from '../components/ui/PageLoader'
import { useLanguage } from '../features/i18n'
import { MissingSchemaBanner } from '../features/connection/MissingSchemaBanner'

export default function PublicLayout() {
  const { t } = useLanguage()

  return (
    <div className="flex min-h-svh flex-col bg-campus-surface">
      <ScrollToTop />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-campus-navy focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:outline-2 focus:outline-offset-2 focus:outline-campus-blue"
      >
        {t.a11y.skipToContent}
      </a>
      <Header />
      <MissingSchemaBanner />
      <main id="main-content" tabIndex={-1} className="flex-1">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}
