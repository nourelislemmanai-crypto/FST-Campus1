import { Link } from 'react-router-dom'
import { buttonStyles } from '../components/ui/buttonStyles'
import { Container } from '../components/ui/Container'
import { Eyebrow } from '../components/ui/Eyebrow'
import { ArrowRightIcon } from '../components/ui/icons'
import { useLanguage } from '../features/i18n'
import { usePageTitle } from '../hooks/usePageTitle'

export default function NotFoundPage() {
  const { t } = useLanguage()

  usePageTitle(t.notFound.title)

  return (
    <Container className="flex min-h-[65svh] items-center justify-center py-16">
      <div className="w-full max-w-lg rounded-3xl border border-campus-navy/10 bg-campus-white p-8 text-center shadow-[0_25px_70px_-50px_rgba(23,59,103,0.6)] sm:p-10">
        <Eyebrow>{t.notFound.eyebrow}</Eyebrow>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-campus-navy rtl:tracking-normal">
          {t.notFound.title}
        </h1>
        <p className="mt-3 text-sm leading-7 text-campus-navy/60">
          {t.notFound.description}
        </p>
        <Link
          to="/"
          className={buttonStyles({ className: 'mt-7' })}
        >
          {t.notFound.back}
          <ArrowRightIcon className="size-4 rtl:rotate-180" />
        </Link>
      </div>
    </Container>
  )
}
