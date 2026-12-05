import { cn } from '../../utils/cn'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost'
export type ButtonSize = 'sm' | 'md' | 'lg'

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-campus-navy text-white shadow-sm hover:bg-campus-blue focus-visible:outline-campus-blue',
  secondary:
    'bg-campus-teal text-white shadow-sm hover:bg-campus-teal/90 focus-visible:outline-campus-teal',
  outline:
    'border border-campus-navy/15 bg-campus-white text-campus-navy hover:border-campus-blue hover:text-campus-blue focus-visible:outline-campus-blue',
  ghost:
    'text-campus-navy hover:bg-campus-navy/5 focus-visible:outline-campus-blue',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-2 text-sm',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-6 py-3 text-base',
}

interface ButtonStyleOptions {
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
}

export function buttonStyles({
  variant = 'primary',
  size = 'md',
  className,
}: ButtonStyleOptions = {}) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50',
    variants[variant],
    sizes[size],
    className,
  )
}
