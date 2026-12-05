import type { ReactNode } from 'react'
import { cn } from '../../utils/cn'

interface CardProps {
  children: ReactNode
  className?: string
}

export function Card({ children, className }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-campus-navy/10 bg-campus-white shadow-[0_18px_45px_-38px_rgba(23,59,103,0.55)]',
        className,
      )}
    >
      {children}
    </div>
  )
}
