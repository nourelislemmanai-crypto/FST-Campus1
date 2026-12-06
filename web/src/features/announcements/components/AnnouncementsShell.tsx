import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../../components/ui/Badge'
import { Container } from '../../../components/ui/Container'
import { ArrowRightIcon } from '../../../components/ui/icons'
import { useDemoCopy } from '../../demo/useDemoCopy'
import type { Announcement } from '../../demo/types'
import { usePageTitle } from '../../../hooks/usePageTitle'
import { AnnouncementList } from './AnnouncementList'

interface AnnouncementsShellProps {
  title: string
  description: string
  backTo: string
  backLabel: string
  items: Announcement[]
  loading: boolean
  error: boolean
  onRetry: () => void
  showAudienceFilter: boolean
  actions?: ReactNode
  /** Verified official sources section (public page only). */
  officialSources?: ReactNode
}

/** Shared shell for the real announcements routes (public / role). */
export function AnnouncementsShell({
  title,
  description,
  backTo,
  backLabel,
  items,
  loading,
  error,
  onRetry,
  showAudienceFilter,
  actions,
  officialSources,
}: AnnouncementsShellProps) {
  const { copy } = useDemoCopy()

  usePageTitle(title)

  return (
    <Container className="py-8 lg:py-12">
      <Link
        to={backTo}
        className="inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-campus-blue transition-colors hover:text-campus-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
      >
        <ArrowRightIcon className="size-4 rotate-180 rtl:rotate-0" />
        {backLabel}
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

      <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
        {copy.announcements.demoNotice}
      </p>

      {officialSources ? (
        <div className="mt-6">{officialSources}</div>
      ) : null}

      <div className="mt-6">
        <AnnouncementList
          items={items}
          loading={loading}
          error={error}
          onRetry={onRetry}
          showAudienceFilter={showAudienceFilter}
        />
      </div>
    </Container>
  )
}
