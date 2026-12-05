import type { ReactNode } from 'react'
import { cn } from '../../utils/cn'
import { Badge } from './Badge'

interface SectionHeadingProps {
  eyebrow: string
  title: string
  description?: string
  badge?: string
  align?: 'start' | 'center'
  className?: string
  children?: ReactNode
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  badge,
  align = 'start',
  className,
  children,
}: SectionHeadingProps) {
  const isCentered = align === 'center'

  return (
    <div
      className={cn(
        'max-w-3xl',
        isCentered && 'mx-auto text-center',
        className,
      )}
    >
      <div
        className={cn(
          'flex flex-wrap items-center gap-3',
          isCentered && 'justify-center',
        )}
      >
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-campus-blue rtl:tracking-normal">
          {eyebrow}
        </p>
        {badge ? <Badge tone="neutral">{badge}</Badge> : null}
      </div>
      <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-campus-navy text-balance rtl:tracking-normal sm:text-4xl">
        {title}
      </h2>
      {description ? (
        <p className="mt-4 text-base leading-7 text-campus-navy/65 sm:text-lg">
          {description}
        </p>
      ) : null}
      {children}
    </div>
  )
}
