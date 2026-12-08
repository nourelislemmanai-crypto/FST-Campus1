import { Link, useLocation } from 'react-router-dom'
import { useAuth, roleHome } from '../../features/auth'
import { useLanguage } from '../../features/i18n'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { Badge } from '../ui/Badge'
import { Container } from '../ui/Container'
import { Eyebrow } from '../ui/Eyebrow'

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  const { t } = useLanguage()
  const { copy } = useDemoCopy()
  const { session, profile, demoSession } = useAuth()
  const { pathname } = useLocation()
  const year = CURRENT_YEAR

  const navItems = [
    { href: '#services', label: t.nav.services },
    { href: '#roles', label: t.nav.roles },
    { href: '#account', label: t.nav.account },
    { href: '#languages', label: t.nav.languages },
    { href: '#project', label: t.nav.project },
  ].map((item) => ({
    ...item,
    href: pathname === '/' ? item.href : `/${item.href}`,
  }))

  return (
    <footer className="border-t border-campus-navy/10 bg-campus-white">
      <Container className="py-12 lg:py-16">
        <div className="grid gap-10 md:grid-cols-[1.4fr_0.8fr_1fr]">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus-blue"
            >
              <span className="flex size-11 items-center justify-center rounded-2xl bg-campus-navy text-[12px] font-extrabold tracking-tight text-white">
                FST
              </span>
              <span>
                <span className="block text-base font-bold tracking-tight text-campus-navy">
                  {t.brand.name}
                </span>
                <span className="block text-xs text-campus-navy/55">
                  {t.brand.faculty}
                </span>
              </span>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-7 text-campus-navy/60">
              {t.footer.tagline}
            </p>
            <Badge tone="teal" className="mt-5">
              {t.footer.stage}
            </Badge>
          </div>

          <div>
            <Eyebrow>{t.footer.navigationTitle}</Eyebrow>
            <nav
              aria-label={t.a11y.mainNav}
              className="mt-4 flex flex-col gap-2.5"
            >
              <Link
                to="/modules"
                className="w-fit rounded text-sm font-semibold text-campus-blue transition-colors hover:text-campus-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
              >
                {copy.nav}
              </Link>
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="w-fit rounded text-sm text-campus-navy/65 transition-colors hover:text-campus-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                >
                  {item.label}
                </a>
              ))}
              <Link
                to="/recherche"
                className="w-fit rounded text-sm text-campus-navy/65 transition-colors hover:text-campus-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
              >
                {copy.globalSearch.title}
              </Link>
              {session || demoSession ? (
                <>
                  <Link
                    to={roleHome(profile?.role ?? demoSession?.role)}
                    className="w-fit rounded text-sm font-semibold text-campus-navy/75 transition-colors hover:text-campus-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                  >
                    {t.auth.mySpace}
                  </Link>
                  <Link
                    to="/compte"
                    className="w-fit rounded text-sm text-campus-navy/65 transition-colors hover:text-campus-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                  >
                    {t.auth.account}
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to="/auth/login"
                    className="w-fit rounded text-sm font-semibold text-campus-navy/75 transition-colors hover:text-campus-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                  >
                    {t.auth.login}
                  </Link>
                  <Link
                    to="/auth/register"
                    className="w-fit rounded text-sm text-campus-navy/65 transition-colors hover:text-campus-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                  >
                    {t.auth.register}
                  </Link>
                </>
              )}
            </nav>
          </div>

          <div>
            <Eyebrow>{t.footer.projectTitle}</Eyebrow>
            <ul className="mt-4 space-y-2.5">
              {t.footer.stack.map((item) => (
                <li
                  key={item}
                  className="text-sm text-campus-navy/65"
                >
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-5 rounded-xl border border-campus-navy/10 bg-campus-surface p-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-campus-navy/45 rtl:tracking-normal">
                {t.footer.stageTitle}
              </p>
              <p className="mt-1 text-sm font-semibold text-campus-navy">
                {t.footer.stage}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-campus-navy/10 pt-6 text-xs text-campus-navy/50 sm:flex-row sm:items-center sm:justify-between">
          <p>
            {t.footer.copyright.replace('{year}', String(year))}
          </p>
          <p>{t.footer.note}</p>
        </div>
      </Container>
    </footer>
  )
}
