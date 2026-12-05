import type { ReactNode } from 'react'
import { cn } from '../../utils/cn'

export type BadgeTone = 'navy' | 'blue' | 'teal' | 'accent' | 'neutral'

const tones: Record<BadgeTone, string> = {
  navy: 'bg-campus-navy/10 text-campus-navy',
  blue: 'bg-campus-blue/10 text-campus-blue',
  teal: 'bg-campus-teal/10 text-campus-teal',
  accent: 'bg-campus-accent/10 text-amber-700',
  neutral:
    'border border-campus-navy/10 bg-campus-white text-campus-navy/65',
}

interface BadgeProps {
  children: ReactNode
  tone?: BadgeTone
  className?: string
}

export function Badge({
  children,
  tone = 'neutral',
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
