import type { ReactNode } from 'react'
import { cn } from '../../utils/cn'

interface EyebrowProps {
  children: ReactNode
  className?: string
}

export function Eyebrow({ children, className }: EyebrowProps) {
  return (
    <p
      className={cn(
        'text-xs font-bold uppercase tracking-[0.18em] text-campus-blue rtl:tracking-normal',
        className,
      )}
    >
      {children}
    </p>
  )
}
