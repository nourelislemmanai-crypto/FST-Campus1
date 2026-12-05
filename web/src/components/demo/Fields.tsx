import type {
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'
import { useId } from 'react'
import { cn } from '../../utils/cn'

interface SelectOption {
  value: string
  label: string
}

interface SelectFieldProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  label: string
  options: SelectOption[]
  error?: string
}

export function SelectField({
  label,
  options,
  error,
  className,
  id,
  ...props
}: SelectFieldProps) {
  const generatedId = useId()
  const selectId = id ?? generatedId

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={selectId}
        className="block text-sm font-semibold text-campus-navy"
      >
        {label}
      </label>
      <select
        id={selectId}
        aria-invalid={Boolean(error)}
        className={cn(
          'w-full rounded-xl border bg-campus-white px-3.5 py-2.5 text-sm text-campus-navy shadow-sm outline-none transition-colors focus:ring-2',
          error
            ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
            : 'border-campus-navy/15 focus:border-campus-blue focus:ring-campus-blue/20',
          className,
        )}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error ? (
        <p className="text-xs font-medium text-red-600">{error}</p>
      ) : null}
    </div>
  )
}

interface TextareaFieldProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string
  error?: string
  hint?: ReactNode
}

export function TextareaField({
  label,
  error,
  hint,
  className,
  id,
  ...props
}: TextareaFieldProps) {
  const generatedId = useId()
  const textareaId = id ?? generatedId
  const describedBy =
    [hint ? `${textareaId}-hint` : null, error ? `${textareaId}-error` : null]
      .filter(Boolean)
      .join(' ') || undefined

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={textareaId}
        className="block text-sm font-semibold text-campus-navy"
      >
        {label}
      </label>
      <textarea
        id={textareaId}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={cn(
          'min-h-24 w-full rounded-xl border bg-campus-white px-3.5 py-2.5 text-sm leading-6 text-campus-navy shadow-sm outline-none transition-colors placeholder:text-campus-navy/35 focus:ring-2',
          error
            ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
            : 'border-campus-navy/15 focus:border-campus-blue focus:ring-campus-blue/20',
          className,
        )}
        {...props}
      />
      {hint ? (
        <p id={`${textareaId}-hint`} className="text-xs text-campus-navy/50">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={`${textareaId}-error`}
          className="text-xs font-medium text-red-600"
        >
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function CheckboxField({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-campus-navy/10 bg-campus-white px-3.5 py-2.5 text-sm font-semibold text-campus-navy">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-4 rounded border-campus-navy/25 text-campus-blue focus:ring-campus-blue"
      />
      {label}
    </label>
  )
}
