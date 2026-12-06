import type { ReactNode } from 'react'
import { Badge } from '../ui/Badge'
import { Card } from '../ui/Card'
import { useDemoCopy } from '../../features/demo/useDemoCopy'

export interface OfficialLinkItem {
  url: string
  label: string
  source: string
}

/**
 * One verified official external link. Always opens the real URL in a
 * new tab and always shows its source label next to it.
 */
export function OfficialLink({ url, label, source }: OfficialLinkItem) {
  return (
    <li className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="min-w-0 break-words text-sm font-semibold text-campus-blue underline-offset-2 hover:text-campus-navy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
      >
        {label}
        <span aria-hidden="true" className="ms-1">
          ↗
        </span>
      </a>
      <Badge tone="navy">{source}</Badge>
    </li>
  )
}

interface OfficialLinkGroupProps {
  title: string
  links: OfficialLinkItem[]
}

/** A labelled group of official links inside a card. */
export function OfficialLinkGroup({ title, links }: OfficialLinkGroupProps) {
  return (
    <Card className="min-w-0 p-5">
      <h3 className="text-sm font-bold text-campus-navy">{title}</h3>
      <ul className="mt-3 space-y-2.5">
        {links.map((link) => (
          <OfficialLink key={link.url} {...link} />
        ))}
      </ul>
    </Card>
  )
}

interface OfficialSectionHeadingProps {
  id?: string
  title: string
  note?: string
  children?: ReactNode
}

/**
 * Heading for a verified-official section: the "verified" badge makes
 * clear this block is real information, unlike the demo content around it.
 */
export function OfficialSectionHeading({
  id,
  title,
  note,
  children,
}: OfficialSectionHeadingProps) {
  const { copy } = useDemoCopy()
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2.5">
        <h2
          id={id}
          className="text-xl font-bold tracking-tight text-campus-navy rtl:tracking-normal"
        >
          {title}
        </h2>
        <Badge tone="teal">{copy.official.verifiedBadge}</Badge>
      </div>
      {note ? (
        <p className="mt-1 max-w-3xl text-sm leading-6 text-campus-navy/55">
          {note}
        </p>
      ) : null}
      {children}
    </div>
  )
}
