import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { buttonStyles } from '../components/ui/buttonStyles'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { LockIcon } from '../components/ui/icons'
import { useAuth, roleHome } from '../features/auth'
import { useLanguage } from '../features/i18n'
import { usePageTitle } from '../hooks/usePageTitle'

export default function ForbiddenPage() {
  const { t } = useLanguage()
  const { profile } = useAuth()

  usePageTitle(t.auth.forbiddenTitle)

  return (
    <section className="flex min-h-[65svh] items-center bg-campus-surface py-16">
      <Container>
        <Card className="mx-auto max-w-2xl p-8 text-center sm:p-12">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <LockIcon className="size-7" />
          </span>
          <div className="mt-5">
            <Badge tone="neutral">403</Badge>
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-campus-navy rtl:tracking-normal">
            {t.auth.forbiddenTitle}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-campus-navy/60">
            {t.auth.forbiddenText}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to={profile ? roleHome(profile.role) : '/'}
              className={buttonStyles()}
            >
              {t.auth.mySpace}
            </Link>
            <Link
              to="/"
              className={buttonStyles({ variant: 'outline' })}
            >
              {t.auth.backHome}
            </Link>
          </div>
        </Card>
      </Container>
    </section>
  )
}
