import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Container } from '../components/ui/Container'
import { LanguageSwitcher } from '../components/layout/LanguageSwitcher'
import { useLanguage } from '../features/i18n'
import { usePageTitle } from '../hooks/usePageTitle'
import type { SupabaseConfigError } from '../integrations/supabase/env'

export default function ConfigErrorPage({
  error,
}: {
  error: SupabaseConfigError
}) {
  const { t } = useLanguage()

  usePageTitle(t.config.title)

  return (
    <main className="flex min-h-svh items-center justify-center bg-campus-surface py-16">
      <Container>
        <div className="mx-auto w-full min-w-0 max-w-2xl rounded-[2rem] border border-campus-navy/10 bg-campus-white p-6 shadow-[0_30px_80px_-60px_rgba(23,59,103,0.7)] sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-campus-navy text-[12px] font-extrabold tracking-tight text-white">
                FST
              </span>
              <span className="truncate text-base font-bold tracking-tight text-campus-navy">
                {t.brand.name}
              </span>
            </span>
            <LanguageSwitcher />
          </div>

          <Badge tone="accent" className="mt-8">
            {t.config.eyebrow}
          </Badge>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-campus-navy text-balance rtl:tracking-normal sm:text-3xl">
            {t.config.title}
          </h1>
          <p className="mt-4 text-sm leading-7 text-campus-navy/70 [overflow-wrap:anywhere]">
            {error === 'secret_key'
              ? t.config.secretText
              : t.config.missingText}
          </p>
          <p className="mt-3 text-xs leading-6 text-campus-navy/50 [overflow-wrap:anywhere]">
            {t.config.note}
          </p>
          <p className="mt-4 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm leading-6 text-teal-900">
            {t.config.demoNotice}{' '}
            <Link
              to="/modules"
              className="font-bold underline underline-offset-2 hover:text-campus-navy"
            >
              {t.config.demoLink}
            </Link>
          </p>

          <Button
            type="button"
            variant="outline"
            className="mt-6"
            onClick={() => window.location.reload()}
          >
            {t.config.reload}
          </Button>
        </div>
      </Container>
    </main>
  )
}
