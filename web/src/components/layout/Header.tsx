import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth, roleHome } from '../../features/auth'
import { useLanguage } from '../../features/i18n'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { buttonStyles } from '../ui/buttonStyles'
import { Container } from '../ui/Container'
import {
  ArrowRightIcon,
  CloseIcon,
  LogOutIcon,
  MenuIcon,
  SearchIcon,
  UserIcon,
} from '../ui/icons'
import { LanguageSwitcher } from './LanguageSwitcher'

export function Header() {
  const { t } = useLanguage()
  const { copy } = useDemoCopy()
  const { session, profile, loading, signOut, demoSession } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [isMenuOpen, setIsMenuOpen] = useState(false)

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

  const closeMenu = () => setIsMenuOpen(false)

  useEffect(() => {
    if (!isMenuOpen) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false)
      }
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isMenuOpen])

  const handleSignOut = async () => {
    closeMenu()
    await signOut()
    navigate('/')
  }

  const firstName = profile?.full_name.trim().split(/\s+/)[0]
  // A demo session signs the visitor in as a demo role: the header then
  // shows their space and a logout control instead of "Connexion".
  const signedIn = Boolean(session || demoSession)
  const spaceLabel =
    firstName ??
    (demoSession
      ? demoSession.role === 'student'
        ? t.auth.roleStudent
        : demoSession.role === 'teacher'
          ? t.auth.roleTeacher
          : t.auth.roleAdmin
      : t.auth.mySpace)
  const spaceHome = roleHome(profile?.role ?? demoSession?.role)

  return (
    <header className="sticky top-0 z-50 border-b border-campus-navy/10 bg-campus-white/95 backdrop-blur">
      <Container>
        <div className="flex min-h-20 items-center justify-between gap-4">
          <Link
            to="/"
            onClick={closeMenu}
            className="group flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus-blue"
            aria-label={t.brand.name}
          >
            <span className="relative flex size-11 shrink-0 items-center justify-center rounded-2xl bg-campus-navy text-[12px] font-extrabold tracking-tight text-white shadow-sm transition-colors group-hover:bg-campus-blue">
              FST
              <span
                aria-hidden="true"
                className="absolute -end-1 -top-1 size-3 rounded-full bg-campus-teal ring-2 ring-campus-white"
              />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-base font-bold tracking-tight text-campus-navy">
                {t.brand.name}
              </span>
              <span className="hidden truncate text-xs text-campus-navy/55 sm:block">
                {t.brand.faculty}
              </span>
            </span>
          </Link>

          <nav
            aria-label={t.a11y.mainNav}
            className="hidden items-center gap-1 lg:flex"
          >
            <Link
              to="/modules"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-campus-blue transition-colors hover:bg-campus-blue/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
            >
              {copy.nav}
            </Link>
            {navItems.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className="rounded-lg px-3 py-2 text-sm font-medium text-campus-navy/65 transition-colors hover:bg-campus-navy/5 hover:text-campus-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/recherche"
              aria-label={copy.globalSearch.title}
              title={copy.globalSearch.title}
              className="inline-flex size-10 items-center justify-center rounded-xl text-campus-navy/70 transition-colors hover:bg-campus-navy/5 hover:text-campus-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
            >
              <SearchIcon className="size-5" />
            </Link>
            <LanguageSwitcher />

            {!loading ? (
              signedIn ? (
                <div className="hidden items-center gap-1 lg:flex">
                  <Link
                    to={spaceHome}
                    className="inline-flex max-w-40 items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-campus-navy transition-colors hover:bg-campus-navy/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                  >
                    <UserIcon className="size-4 text-campus-blue" />
                    <span className="truncate">
                      {spaceLabel}
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    aria-label={t.auth.logout}
                    title={t.auth.logout}
                    className="inline-flex size-9 items-center justify-center rounded-xl text-campus-navy/60 transition-colors hover:bg-campus-navy/5 hover:text-campus-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                  >
                    <LogOutIcon className="size-4" />
                  </button>
                </div>
              ) : (
                <div className="hidden items-center gap-1 lg:flex">
                  <Link
                    to="/auth/login"
                    className={buttonStyles({ variant: 'ghost', size: 'sm' })}
                  >
                    {t.auth.login}
                  </Link>
                  <Link
                    to="/auth/register"
                    className={buttonStyles({
                      size: 'sm',
                      className: 'hidden xl:inline-flex',
                    })}
                  >
                    {t.auth.register}
                  </Link>
                </div>
              )
            ) : null}

            <div className="lg:hidden">
              <button
                type="button"
                onClick={() => setIsMenuOpen((open) => !open)}
                aria-expanded={isMenuOpen}
                aria-controls="mobile-navigation"
                aria-label={
                  isMenuOpen ? t.a11y.closeMenu : t.a11y.openMenu
                }
                className="inline-flex size-10 items-center justify-center rounded-xl border border-campus-navy/10 bg-campus-white text-campus-navy transition-colors hover:bg-campus-navy/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
              >
                {isMenuOpen ? (
                  <CloseIcon className="size-5" />
                ) : (
                  <MenuIcon className="size-5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </Container>

      {isMenuOpen ? (
        <div
          id="mobile-navigation"
          className="max-h-[calc(100svh-5rem)] overflow-y-auto overscroll-contain border-t border-campus-navy/10 bg-campus-white lg:hidden"
        >
          <Container className="py-4">
            <nav
              aria-label={t.a11y.mobileNav}
              className="flex flex-col gap-1"
            >
              <Link
                to="/recherche"
                onClick={closeMenu}
                className="flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold text-campus-navy/75 transition-colors hover:bg-campus-navy/5 hover:text-campus-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
              >
                {copy.globalSearch.title}
                <SearchIcon className="size-4" />
              </Link>
              <Link
                to="/modules"
                onClick={closeMenu}
                className="flex items-center justify-between rounded-xl bg-campus-blue/5 px-4 py-3 text-sm font-semibold text-campus-blue transition-colors hover:bg-campus-blue/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
              >
                {copy.nav}
                <ArrowRightIcon className="size-4 rtl:rotate-180" />
              </Link>
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={closeMenu}
                  className="rounded-xl px-4 py-3 text-sm font-semibold text-campus-navy/75 transition-colors hover:bg-campus-navy/5 hover:text-campus-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                >
                  {item.label}
                </Link>
              ))}

              <div className="mt-3 border-t border-campus-navy/10 pt-3">
                {signedIn ? (
                  <div className="flex flex-col gap-1">
                    <Link
                      to={spaceHome}
                      onClick={closeMenu}
                      className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-campus-navy transition-colors hover:bg-campus-navy/5"
                    >
                      <UserIcon className="size-4 text-campus-blue" />
                      {t.auth.mySpace}
                    </Link>
                    {session || demoSession ? (
                      <Link
                        to="/compte"
                        onClick={closeMenu}
                        className="rounded-xl px-4 py-3 text-sm font-semibold text-campus-navy/75 transition-colors hover:bg-campus-navy/5"
                      >
                        {t.auth.account}
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex items-center gap-2 rounded-xl px-4 py-3 text-start text-sm font-semibold text-red-600 transition-colors hover:bg-red-50"
                    >
                      <LogOutIcon className="size-4" />
                      {t.auth.logout}
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <Link
                      to="/auth/login"
                      onClick={closeMenu}
                      className={buttonStyles({ variant: 'outline' })}
                    >
                      {t.auth.login}
                    </Link>
                    <Link
                      to="/auth/register"
                      onClick={closeMenu}
                      className={buttonStyles()}
                    >
                      {t.auth.register}
                      <ArrowRightIcon className="size-4 rtl:rotate-180" />
                    </Link>
                  </div>
                )}
              </div>
            </nav>
          </Container>
        </div>
      ) : null}
    </header>
  )
}
