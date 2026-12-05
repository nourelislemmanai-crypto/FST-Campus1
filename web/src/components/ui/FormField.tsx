import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../utils/cn'

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  hint?: string
  trailing?: ReactNode
}

export function FormField({
  label,
  error,
  hint,
  trailing,
  className,
  id,
  ...props
}: FormFieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const describedBy =
    [hint ? `${inputId}-hint` : null, error ? `${inputId}-error` : null]
      .filter(Boolean)
      .join(' ') || undefined

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={inputId}
        className="block text-sm font-semibold text-campus-navy"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(
            'w-full rounded-xl border bg-campus-white px-3.5 py-2.5 text-sm text-campus-navy shadow-sm outline-none transition-colors placeholder:text-campus-navy/35 focus:ring-2 disabled:opacity-60',
            trailing ? 'pe-11' : undefined,
            error
              ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
              : 'border-campus-navy/15 focus:border-campus-blue focus:ring-campus-blue/20',
            className,
          )}
          {...props}
        />
        {trailing ? (
          <div className="absolute inset-y-0 end-1.5 flex items-center">
            {trailing}
          </div>
        ) : null}
      </div>
      {hint ? (
        <p id={`${inputId}-hint`} className="text-xs text-campus-navy/50">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={`${inputId}-error`}
          className="text-xs font-medium text-red-600"
        >
          {error}
        </p>
      ) : null}
    </div>
  )
}
