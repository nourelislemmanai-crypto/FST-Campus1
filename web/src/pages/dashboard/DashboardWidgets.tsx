import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Card } from '../../components/ui/Card'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { isRealModule } from '../../features/connection/cutover'
import { connectionCopy } from '../../features/connection/copy'
import { consolidationCopy } from '../../features/connection/consolidationCopy'

export function DashboardHeader({
  title,
  description,
}: {
  title: string
  description: string
}) {
  const { language, copy } = useDemoCopy()
  const real = isRealModule('auth')
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2.5">
        <Badge tone="teal">
          {real ? connectionCopy[language].realBadge : copy.common.demoBadge}
        </Badge>
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-campus-navy/40 rtl:tracking-normal">
          FSTSBZ Campus
        </span>
      </div>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-campus-navy rtl:tracking-normal sm:text-4xl">
        {title}
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-7 text-campus-navy/65 sm:text-base">
        {description}
      </p>
      <p className="mt-4 rounded-xl border border-campus-blue/20 bg-campus-blue/5 px-4 py-3 text-sm leading-6 text-campus-navy">
        {real ? consolidationCopy[language].dashboardRealNote : copy.common.demoBanner}
      </p>
    </div>
  )
}

export function StatCard({
  label,
  value,
  sub,
  to,
  linkLabel,
}: {
  label: string
  value: string
  /** Secondary line under the value (e.g. the subject of the next exam). */
  sub?: string
  to?: string
  linkLabel?: string
}) {
  return (
    <Card className="min-w-0 p-5">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-campus-navy/40 rtl:tracking-normal">
        {label}
      </p>
      <p className="mt-2 text-3xl font-bold text-campus-navy">{value}</p>
      {sub ? (
        <p className="mt-1 truncate text-xs font-semibold text-campus-navy/55">
          {sub}
        </p>
      ) : null}
      {to && linkLabel ? (
        <Link
          to={to}
          className="mt-3 inline-flex text-sm font-bold text-campus-blue hover:text-campus-navy"
        >
          {linkLabel} →
        </Link>
      ) : null}
    </Card>
  )
}

export function WidgetCard({
  title,
  to,
  linkLabel,
  children,
  empty,
  isEmpty,
}: {
  title: string
  to?: string
  linkLabel?: string
  children?: ReactNode
  empty?: string
  /**
   * Whether the widget has nothing to show. Pass it explicitly: the
   * children list is always a (possibly empty) element, so its mere
   * presence cannot tell an empty list from a filled one.
   */
  isEmpty?: boolean
}) {
  return (
    <Card className="flex min-w-0 flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-base font-bold text-campus-navy">{title}</h2>
        {to && linkLabel ? (
          <Link
            to={to}
            className="shrink-0 text-xs font-bold text-campus-blue hover:text-campus-navy"
          >
            {linkLabel} →
          </Link>
        ) : null}
      </div>
      <div className="mt-4 flex-1">
        {isEmpty && empty ? (
          <p className="text-sm text-campus-navy/55">{empty}</p>
        ) : (
          children
        )}
      </div>
    </Card>
  )
}
