import { useLanguage } from '../../features/i18n'
import { demoTranslations } from '../../features/i18n/demoTranslations'
import { connectionCopy } from '../../features/connection/copy'
import { Button } from '../ui/Button'
import { AlertTriangleIcon, InfoIcon } from '../ui/icons'

function useCopy() {
  const { language } = useLanguage()
  return demoTranslations[language]
}

export function DemoLoading({ variant = 'demo' }: { variant?: 'demo' | 'real' }) {
  const copy = useCopy()
  const { language } = useLanguage()
  const loadingText =
    variant === 'real' ? connectionCopy[language].loading : copy.common.loading

  return (
    <div
      role="status"
      aria-live="polite"
      className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
    >
      <span className="sr-only">{loadingText}</span>
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-2xl border border-campus-navy/10 bg-campus-white p-5"
        >
          <div className="h-3 w-24 rounded bg-campus-navy/10" />
          <div className="mt-4 h-5 w-3/4 rounded bg-campus-navy/10" />
          <div className="mt-3 h-3 w-full rounded bg-campus-navy/10" />
          <div className="mt-2 h-3 w-5/6 rounded bg-campus-navy/10" />
          <div className="mt-5 h-8 w-28 rounded bg-campus-navy/10" />
        </div>
      ))}
    </div>
  )
}

export function DemoError({
  onRetry,
  variant = 'demo',
}: {
  onRetry: () => void
  variant?: 'demo' | 'real'
}) {
  const copy = useCopy()
  const { language } = useLanguage()
  const realCopy = connectionCopy[language]
  const title = variant === 'real' ? realCopy.errorTitle : copy.common.errorTitle
  const text = variant === 'real' ? realCopy.loadError : copy.common.errorText
  const retry = variant === 'real' ? realCopy.retry : copy.common.retry

  return (
    <div
      role="alert"
      className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center"
    >
      <span className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-red-100 text-red-700">
        <AlertTriangleIcon className="size-5" />
      </span>
      <h2 className="mt-3 text-base font-bold text-red-900">
        {title}
      </h2>
      <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-red-800/80">
        {text}
      </p>
      <Button variant="outline" className="mt-4" onClick={onRetry}>
        {retry}
      </Button>
    </div>
  )
}

interface DemoEmptyProps {
  title?: string
  description?: string
}

export function DemoEmpty({ title, description }: DemoEmptyProps) {
  const copy = useCopy()

  return (
    <div className="rounded-2xl border border-dashed border-campus-navy/20 bg-campus-white/70 p-8 text-center">
      <span className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-campus-blue/10 text-campus-blue">
        <InfoIcon className="size-5" />
      </span>
      <h2 className="mt-3 text-base font-bold text-campus-navy">
        {title ?? copy.common.emptyTitle}
      </h2>
      <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-campus-navy/60">
        {description ?? copy.common.emptyText}
      </p>
    </div>
  )
}
