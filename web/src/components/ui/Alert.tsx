import type { ReactNode } from 'react'
import { cn } from '../../utils/cn'
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  InfoIcon,
} from './icons'

export type AlertTone = 'error' | 'success' | 'info'

const tones: Record<AlertTone, string> = {
  error: 'border-red-200 bg-red-50 text-red-800',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  info: 'border-campus-blue/20 bg-campus-blue/5 text-campus-navy',
}

const icons = {
  error: AlertTriangleIcon,
  success: CheckCircleIcon,
  info: InfoIcon,
}

interface AlertProps {
  tone?: AlertTone
  children: ReactNode
  className?: string
}

export function Alert({ tone = 'info', children, className }: AlertProps) {
  const Icon = icons[tone]

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm leading-6',
        tones[tone],
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  )
}
