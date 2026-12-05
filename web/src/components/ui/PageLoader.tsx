import { useLanguage } from '../../features/i18n'

export function PageLoader() {
  const { t } = useLanguage()

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[55svh] flex-col items-center justify-center gap-3 bg-campus-surface px-4 text-center"
    >
      <span className="size-8 animate-spin rounded-full border-2 border-campus-navy/15 border-t-campus-blue" />
      <p className="text-sm font-medium text-campus-navy/60">{t.auth.loading}</p>
    </div>
  )
}
