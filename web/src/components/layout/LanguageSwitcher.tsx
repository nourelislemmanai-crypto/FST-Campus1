import { useLanguage, type Language } from '../../features/i18n'
import { cn } from '../../utils/cn'
import { GlobeIcon } from '../ui/icons'

const languages: Array<{
  code: Language
  shortLabel: string
  labelKey: 'switchToFrench' | 'switchToArabic'
}> = [
  { code: 'fr', shortLabel: 'FR', labelKey: 'switchToFrench' },
  { code: 'ar', shortLabel: 'AR', labelKey: 'switchToArabic' },
]

interface LanguageSwitcherProps {
  className?: string
}

export function LanguageSwitcher({ className }: LanguageSwitcherProps) {
  const { language, setLanguage, t } = useLanguage()

  return (
    <div
      role="group"
      aria-label={t.a11y.languageSelector}
      className={cn(
        'inline-flex items-center gap-1 rounded-full border border-campus-navy/10 bg-campus-white p-1',
        className,
      )}
    >
      <span className="ps-1.5 text-campus-navy/45" aria-hidden="true">
        <GlobeIcon className="size-4" />
      </span>
      {languages.map((item) => {
        const isActive = language === item.code

        return (
          <button
            key={item.code}
            type="button"
            onClick={() => setLanguage(item.code)}
            aria-label={t.a11y[item.labelKey]}
            aria-pressed={isActive}
            className={cn(
              'rounded-full px-2.5 py-1 text-[11px] font-bold tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue',
              isActive
                ? 'bg-campus-navy text-white'
                : 'text-campus-navy/55 hover:bg-campus-navy/5 hover:text-campus-navy',
            )}
          >
            {item.shortLabel}
          </button>
        )
      })}
    </div>
  )
}
