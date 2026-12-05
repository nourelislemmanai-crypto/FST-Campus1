import type { ReactNode } from 'react'
import { useLanguage } from '../../features/i18n'
import { demoTranslations } from '../../features/i18n/demoTranslations'
import { SearchIcon } from '../ui/icons'

interface DemoToolbarProps {
  search: string
  onSearchChange: (value: string) => void
  placeholder?: string
  resultCount: number
  children?: ReactNode
  actions?: ReactNode
}

export function DemoToolbar({
  search,
  onSearchChange,
  placeholder,
  resultCount,
  children,
  actions,
}: DemoToolbarProps) {
  const { language } = useLanguage()
  const copy = demoTranslations[language]
  const resultLabel = copy.common.results.replace(
    '{count}',
    String(resultCount),
  )

  return (
    <div className="rounded-2xl border border-campus-navy/10 bg-campus-white p-4 shadow-card sm:p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap">
          <label className="relative block min-w-0 flex-1 sm:min-w-56">
            <span className="sr-only">{copy.common.search}</span>
            <SearchIcon className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-campus-navy/35" />
            <input
              type="search"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={placeholder ?? copy.common.searchPlaceholder}
              className="w-full rounded-xl border border-campus-navy/15 bg-campus-white py-2.5 pe-3 ps-9 text-sm text-campus-navy shadow-sm outline-none transition-colors placeholder:text-campus-navy/35 focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
            />
          </label>
          {children}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p
            aria-live="polite"
            className="text-xs font-semibold text-campus-navy/55"
          >
            {resultLabel}
          </p>
          {actions}
        </div>
      </div>
    </div>
  )
}

interface DemoFilterSelectProps {
  label: string
  value: string
  onChange: (value: string) => void
  options: Array<{ value: string; label: string }>
}

export function DemoFilterSelect({
  label,
  value,
  onChange,
  options,
}: DemoFilterSelectProps) {
  return (
    <label className="block min-w-0">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full min-w-0 rounded-xl border border-campus-navy/15 bg-campus-white px-3 py-2.5 text-sm font-medium text-campus-navy shadow-sm outline-none transition-colors focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20 lg:w-auto"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}
