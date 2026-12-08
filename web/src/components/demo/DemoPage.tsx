import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../ui/Badge'
import { Container } from '../ui/Container'
import { ArrowRightIcon, InfoIcon } from '../ui/icons'
import { useLanguage } from '../../features/i18n'
import { demoTranslations } from '../../features/i18n/demoTranslations'
import { connectionCopy } from '../../features/connection/copy'
import { supabaseConfigured } from '../../features/connection/cutover'

interface DemoPageProps {
  title: string
  description: string
  actions?: ReactNode
  children: ReactNode
}

/**
 * Shared shell for every demonstration module.
 * It keeps the demo disclaimer visible and provides consistent navigation.
 */
export function DemoPage({
  title,
  description,
  actions,
  children,
}: DemoPageProps) {
  const { language } = useLanguage()
  const copy = demoTranslations[language]

  return (
    <Container className="py-8 lg:py-12">
      <Link
        to="/modules"
        className="inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-campus-blue transition-colors hover:text-campus-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
      >
        <ArrowRightIcon className="size-4 rotate-180 rtl:rotate-0" />
        {copy.common.backToModules}
      </Link>

      <div className="mt-5 flex flex-col gap-5 border-b border-campus-navy/10 pb-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge tone="teal">{copy.common.demoBadge}</Badge>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-campus-navy/40 rtl:tracking-normal">
              FSTSBZ Campus
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-campus-navy text-balance rtl:tracking-normal sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3 text-sm leading-7 text-campus-navy/65 sm:text-base">
            {description}
          </p>
        </div>
        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {actions}
          </div>
        ) : null}
      </div>

      <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-campus-blue/20 bg-campus-blue/5 px-4 py-3 text-sm leading-6 text-campus-navy">
        <InfoIcon className="mt-0.5 size-4 shrink-0 text-campus-blue" />
        <p>
          {supabaseConfigured
            ? connectionCopy[language].notYetConnected
            : copy.common.demoBanner}
        </p>
      </div>

      <div className="mt-7">{children}</div>
    </Container>
  )
}
