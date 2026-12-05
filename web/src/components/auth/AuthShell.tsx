import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../ui/Badge'
import { Card } from '../ui/Card'
import { Container } from '../ui/Container'
import {
  ArrowRightIcon,
  DatabaseIcon,
  LockIcon,
  ShieldCheckIcon,
} from '../ui/icons'
import { useLanguage } from '../../features/i18n'

interface AuthShellProps {
  title: string
  description: string
  children: ReactNode
  footer?: ReactNode
}

export function AuthShell({
  title,
  description,
  children,
  footer,
}: AuthShellProps) {
  const { t } = useLanguage()

  return (
    <section className="bg-[radial-gradient(circle_at_10%_0%,rgba(40,121,200,0.12),transparent_35%),radial-gradient(circle_at_90%_10%,rgba(32,166,138,0.1),transparent_32%)] py-12 lg:py-20">
      <Container>
        <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
          <div className="hidden lg:block">
            <Badge tone="teal">{t.brand.stage}</Badge>
            <h1 className="mt-5 text-3xl font-bold leading-tight tracking-tight text-campus-navy text-balance rtl:tracking-normal">
              {t.auth.homeTitle}
            </h1>
            <p className="mt-4 max-w-md text-base leading-7 text-campus-navy/65">
              {t.auth.homeText}
            </p>

            <ul className="mt-8 space-y-3">
              <li className="flex items-start gap-3 rounded-2xl border border-campus-navy/10 bg-campus-white p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-campus-teal/10 text-campus-teal">
                  <ShieldCheckIcon className="size-5" />
                </span>
                <p className="text-sm leading-6 text-campus-navy/70">
                  {t.auth.secureNote}
                </p>
              </li>
              <li className="flex items-start gap-3 rounded-2xl border border-campus-navy/10 bg-campus-white p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-campus-blue/10 text-campus-blue">
                  <LockIcon className="size-5" />
                </span>
                <p className="text-sm leading-6 text-campus-navy/70">
                  {t.auth.dashboard.noticeText}
                </p>
              </li>
              <li className="flex items-start gap-3 rounded-2xl border border-campus-navy/10 bg-campus-white p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-campus-navy/10 text-campus-navy">
                  <DatabaseIcon className="size-5" />
                </span>
                <p className="text-sm leading-6 text-campus-navy/70">
                  {t.footer.stack[2]}
                </p>
              </li>
            </ul>
          </div>

          <Card className="mx-auto w-full max-w-xl p-6 sm:p-8">
            <div className="lg:hidden">
              <Badge tone="teal">{t.brand.stage}</Badge>
            </div>
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-campus-navy rtl:tracking-normal sm:text-3xl">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-6 text-campus-navy/60">
              {description}
            </p>

            <div className="mt-7">{children}</div>

            {footer ? (
              <div className="mt-7 border-t border-campus-navy/10 pt-5 text-sm text-campus-navy/60">
                {footer}
              </div>
            ) : null}

            <div className="mt-5">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded text-xs font-semibold text-campus-navy/50 transition-colors hover:text-campus-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
              >
                <ArrowRightIcon className="size-3.5 rotate-180 rtl:rotate-0" />
                {t.auth.backHome}
              </Link>
            </div>
          </Card>
        </div>
      </Container>
    </section>
  )
}
