import type { ComponentType } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { buttonStyles } from '../../components/ui/buttonStyles'
import { Card } from '../../components/ui/Card'
import { Container } from '../../components/ui/Container'
import { Eyebrow } from '../../components/ui/Eyebrow'
import { SectionHeading } from '../../components/ui/SectionHeading'
import {
  ArrowRightIcon,
  BookOpenIcon,
  CalendarIcon,
  CheckIcon,
  DatabaseIcon,
  FileTextIcon,
  GraduationCapIcon,
  LanguagesIcon,
  MapPinIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  SparklesIcon,
  TimerIcon,
  UsersIcon,
  type IconProps,
} from '../../components/ui/icons'
import { LanguageSwitcher } from '../../components/layout/LanguageSwitcher'
import { useAuth, roleHome } from '../../features/auth'
import { useLanguage } from '../../features/i18n'
import { usePageTitle } from '../../hooks/usePageTitle'

const featureIcons: Array<ComponentType<IconProps>> = [
  BookOpenIcon,
  FileTextIcon,
  CalendarIcon,
  GraduationCapIcon,
  UsersIcon,
  SparklesIcon,
  MapPinIcon,
  TimerIcon,
]

const roleIcons: Array<ComponentType<IconProps>> = [
  GraduationCapIcon,
  BookOpenIcon,
  ShieldCheckIcon,
]

const projectIcons: Array<ComponentType<IconProps>> = [
  ShieldCheckIcon,
  CheckIcon,
  SmartphoneIcon,
]

const panelIcons: Array<ComponentType<IconProps>> = [
  SmartphoneIcon,
  LanguagesIcon,
  DatabaseIcon,
]

export default function HomePage() {
  const { t } = useLanguage()
  const { session, profile } = useAuth()

  usePageTitle(t.meta.title, false)

  return (
    <div>
      <section
        id="top"
        className="relative overflow-hidden border-b border-campus-navy/10 bg-[radial-gradient(circle_at_15%_0%,rgba(40,121,200,0.14),transparent_38%),radial-gradient(circle_at_85%_20%,rgba(32,166,138,0.12),transparent_35%)]"
      >
        <Container className="grid gap-14 py-16 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:py-24">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <Eyebrow>{t.hero.eyebrow}</Eyebrow>
              <Badge tone="teal">{t.brand.stage}</Badge>
            </div>
            <h1 className="mt-5 max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight text-campus-navy text-balance rtl:tracking-normal sm:text-5xl lg:text-6xl">
              {t.hero.title}
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-8 text-campus-navy/70 sm:text-lg">
              {t.hero.description}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#services"
                className={buttonStyles({ size: 'lg' })}
              >
                {t.hero.primaryCta}
                <ArrowRightIcon className="size-4 rtl:rotate-180" />
              </a>
              <a
                href="#roles"
                className={buttonStyles({
                  variant: 'outline',
                  size: 'lg',
                })}
              >
                {t.hero.secondaryCta}
              </a>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div
              aria-hidden="true"
              className="absolute -inset-5 rounded-[2.5rem] bg-[linear-gradient(135deg,rgba(40,121,200,0.18),rgba(32,166,138,0.14),rgba(245,158,11,0.12))] blur-2xl"
            />
            <div className="relative overflow-hidden rounded-3xl border border-campus-navy/10 bg-campus-white p-5 shadow-[0_30px_80px_-45px_rgba(23,59,103,0.55)] sm:p-6">
              <div className="flex items-center justify-between gap-3 border-b border-campus-navy/10 pb-4">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-campus-blue/10 text-campus-blue">
                    <DatabaseIcon className="size-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-campus-navy">
                      {t.hero.panelTitle}
                    </p>
                    <p className="text-xs text-campus-navy/50">
                      {t.hero.panelBadge}
                    </p>
                  </div>
                </div>
                <span className="flex items-center gap-1.5 rounded-full bg-campus-teal/10 px-2.5 py-1 text-[11px] font-bold text-campus-teal">
                  <span className="size-1.5 rounded-full bg-campus-teal" />
                  {t.brand.stage}
                </span>
              </div>

              <ul className="mt-4 space-y-2.5">
                {t.hero.panelItems.map((item, index) => {
                  const Icon = panelIcons[index] ?? DatabaseIcon

                  return (
                    <li
                      key={item.label}
                      className="flex items-center gap-3 rounded-xl border border-campus-navy/10 bg-campus-surface/70 p-3"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-campus-white text-campus-blue shadow-sm">
                        <Icon className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-campus-navy">
                          {item.label}
                        </p>
                        <p className="truncate text-xs text-campus-navy/50">
                          {item.value}
                        </p>
                      </div>
                    </li>
                  )
                })}
              </ul>

              <div className="mt-5 rounded-2xl bg-campus-navy p-5 text-white">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/55 rtl:tracking-normal">
                  {t.hero.panelNoteTitle}
                </p>
                <p className="mt-2 text-sm leading-6 text-white/85">
                  {t.hero.panelNote}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {['Web', 'Android', 'Supabase'].map((item) => (
                    <span
                      key={item}
                      className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/85"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section
        id="services"
        className="scroll-mt-24 border-b border-campus-navy/10 bg-campus-white py-20 lg:py-24"
      >
        <Container>
          <SectionHeading
            eyebrow={t.features.eyebrow}
            title={t.features.title}
            description={t.features.description}
            badge={t.features.badge}
          />

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {t.features.items.map((feature, index) => {
              const Icon = featureIcons[index] ?? BookOpenIcon

              return (
                <Card
                  key={feature.title}
                  className="group h-full p-5 transition duration-200 hover:-translate-y-0.5 hover:border-campus-blue/30 hover:shadow-[0_24px_55px_-38px_rgba(40,121,200,0.6)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-campus-surface text-campus-blue transition-colors group-hover:bg-campus-blue group-hover:text-white">
                      <Icon className="size-5" />
                    </span>
                    <Badge tone="neutral">{feature.tag}</Badge>
                  </div>
                  <h3 className="mt-5 text-base font-bold text-campus-navy">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-campus-navy/60">
                    {feature.description}
                  </p>
                </Card>
              )
            })}
          </div>

          <p className="mt-7 text-sm text-campus-navy/55">
            {t.features.extra}
          </p>
        </Container>
      </section>

      <section
        id="roles"
        className="scroll-mt-24 border-b border-campus-navy/10 bg-campus-surface py-20 lg:py-24"
      >
        <Container>
          <SectionHeading
            eyebrow={t.roles.eyebrow}
            title={t.roles.title}
            description={t.roles.description}
            badge={t.roles.badge}
          />

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {t.roles.items.map((role, index) => {
              const Icon = roleIcons[index] ?? GraduationCapIcon

              return (
                <Card key={role.title} className="h-full p-6">
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-campus-navy text-white">
                    <Icon className="size-6" />
                  </span>
                  <h3 className="mt-5 text-xl font-bold text-campus-navy">
                    {role.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-campus-navy/60">
                    {role.description}
                  </p>
                  <ul className="mt-5 space-y-3 border-t border-campus-navy/10 pt-5">
                    {role.points.map((point) => (
                      <li key={point} className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-campus-teal/10 text-campus-teal">
                          <CheckIcon className="size-3.5" />
                        </span>
                        <span className="text-sm leading-6 text-campus-navy/70">
                          {point}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Card>
              )
            })}
          </div>
        </Container>
      </section>

      <section
        id="account"
        className="scroll-mt-24 border-b border-campus-navy/10 bg-campus-white py-16 lg:py-20"
      >
        <Container>
          <div className="overflow-hidden rounded-[2rem] border border-campus-navy/10 bg-campus-surface p-6 sm:p-9">
            <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
              <div className="flex items-start gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-campus-navy text-white">
                  <ShieldCheckIcon className="size-6" />
                </span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-campus-blue rtl:tracking-normal">
                    {t.brand.stage}
                  </p>
                  <h2 className="mt-2 text-2xl font-bold tracking-tight text-campus-navy text-balance rtl:tracking-normal sm:text-3xl">
                    {t.auth.homeTitle}
                  </h2>
                  <p className="mt-3 max-w-2xl text-sm leading-7 text-campus-navy/65">
                    {t.auth.homeText}
                  </p>
                  <p className="mt-3 max-w-2xl text-xs leading-6 text-campus-navy/45">
                    {t.auth.secureNote}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">
                {session ? (
                  <Link
                    to={roleHome(profile?.role)}
                    className={buttonStyles({ size: 'md' })}
                  >
                    {t.auth.mySpace}
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/auth/login"
                      className={buttonStyles({ variant: 'outline' })}
                    >
                      {t.auth.login}
                    </Link>
                    <Link to="/auth/register" className={buttonStyles()}>
                      {t.auth.register}
                      <ArrowRightIcon className="size-4 rtl:rotate-180" />
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section
        id="languages"
        className="scroll-mt-24 border-b border-campus-navy/10 bg-campus-white py-20 lg:py-24"
      >
        <Container>
          <SectionHeading
            eyebrow={t.languages.eyebrow}
            title={t.languages.title}
            description={t.languages.description}
          />

          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            <div
              dir="ltr"
              lang="fr"
              className="font-sans rounded-3xl border border-campus-navy/10 bg-campus-surface p-6 sm:p-8"
            >
              <div className="flex items-center justify-between gap-3">
                <Badge tone="blue">FR</Badge>
                <span className="text-xs font-semibold text-campus-navy/45">
                  Inter
                </span>
              </div>
              <h3 className="mt-5 text-xl font-bold text-campus-navy">
                {t.languages.frenchTitle}
              </h3>
              <p className="mt-3 text-sm leading-7 text-campus-navy/65">
                {t.languages.frenchText}
              </p>
              <div className="mt-6 flex items-center gap-2 border-t border-campus-navy/10 pt-4">
                <span className="h-2 w-16 rounded-full bg-campus-blue" />
                <span className="h-2 w-24 rounded-full bg-campus-navy/15" />
                <span className="h-2 w-10 rounded-full bg-campus-navy/10" />
              </div>
            </div>

            <div
              dir="rtl"
              lang="ar"
              className="font-arabic rounded-3xl border border-campus-navy/10 bg-campus-navy p-6 text-white sm:p-8"
            >
              <div className="flex items-center justify-between gap-3">
                <Badge
                  tone="teal"
                  className="bg-white/10 text-campus-teal"
                >
                  AR
                </Badge>
                <span className="text-xs font-semibold text-white/45">
                  Cairo
                </span>
              </div>
              <h3 className="mt-5 text-xl font-bold text-white">
                {t.languages.arabicTitle}
              </h3>
              <p className="mt-3 text-sm leading-7 text-white/75">
                {t.languages.arabicText}
              </p>
              <div className="mt-6 flex items-center gap-2 border-t border-white/10 pt-4">
                <span className="h-2 w-10 rounded-full bg-white/10" />
                <span className="h-2 w-24 rounded-full bg-campus-teal" />
                <span className="h-2 w-16 rounded-full bg-white/20" />
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <LanguageSwitcher />
            <p className="text-sm text-campus-navy/55">
              {t.languages.hint} {t.languages.note}
            </p>
          </div>
        </Container>
      </section>

      <section
        id="project"
        className="scroll-mt-24 bg-campus-surface py-20 lg:py-24"
      >
        <Container>
          <div className="overflow-hidden rounded-[2rem] bg-campus-navy px-6 py-10 text-white shadow-[0_35px_90px_-55px_rgba(23,59,103,0.9)] sm:px-10 lg:px-14 lg:py-14">
            <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-campus-teal rtl:tracking-normal">
                  {t.project.eyebrow}
                </p>
                <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-white text-balance rtl:tracking-normal sm:text-4xl">
                  {t.project.title}
                </h2>
                <p className="mt-4 max-w-xl text-base leading-7 text-white/70">
                  {t.project.description}
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <a
                    href="#services"
                    className={buttonStyles({
                      className:
                        'bg-white text-campus-navy hover:bg-campus-surface focus-visible:outline-white',
                    })}
                  >
                    {t.project.primaryCta}
                    <ArrowRightIcon className="size-4 rtl:rotate-180" />
                  </a>
                  <a
                    href="#top"
                    className={buttonStyles({
                      variant: 'outline',
                      className:
                        'border-white/20 bg-transparent text-white hover:border-white/40 hover:bg-white/10 hover:text-white focus-visible:outline-white',
                    })}
                  >
                    {t.project.secondaryCta}
                  </a>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-bold text-white">
                  {t.project.ctaTitle}
                </h3>
                <p className="mt-2 text-sm leading-6 text-white/65">
                  {t.project.ctaDescription}
                </p>
                <ul className="mt-6 grid gap-3">
                  {t.project.items.map((item, index) => {
                    const Icon = projectIcons[index] ?? CheckIcon

                    return (
                      <li
                        key={item.title}
                        className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4"
                      >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-campus-teal/15 text-campus-teal">
                          <Icon className="size-4" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {item.title}
                          </p>
                          <p className="mt-1 text-xs leading-5 text-white/60">
                            {item.description}
                          </p>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </div>
  )
}
