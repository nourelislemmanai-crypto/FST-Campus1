import { Link } from 'react-router-dom'
import { AuthShell } from '../../components/auth/AuthShell'
import { Badge } from '../../components/ui/Badge'
import { buttonStyles } from '../../components/ui/buttonStyles'
import { useLanguage } from '../../features/i18n'
import { usePageTitle } from '../../hooks/usePageTitle'

/**
 * Shown in Demo Mode for the auth flows that genuinely need Supabase
 * (register, forgot-password, reset-password): there is no real account
 * in Demo Mode, so these flows do not exist there. The visitor is
 * pointed at the demo login instead. This page is never shown in real
 * mode and never masks the `secret_key` configuration error.
 */
export default function DemoAuthNoticePage() {
  const { t } = useLanguage()

  usePageTitle(t.auth.demo.noRealAuthTitle)

  return (
    <AuthShell
      title={t.auth.demo.noRealAuthTitle}
      description={t.auth.demo.noRealAuthText}
    >
      <div className="space-y-5">
        <p>
          <Badge tone="teal">{t.auth.demo.title}</Badge>
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link to="/auth/login" className={buttonStyles()}>
            {t.auth.demo.enter}
          </Link>
          <Link
            to="/modules"
            className={buttonStyles({ variant: 'outline' })}
          >
            {t.config.demoLink}
          </Link>
        </div>
      </div>
    </AuthShell>
  )
}
