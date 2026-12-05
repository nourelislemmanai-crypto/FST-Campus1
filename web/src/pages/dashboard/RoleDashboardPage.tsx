import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../../components/ui/Alert'
import { Badge } from '../../components/ui/Badge'
import { buttonStyles } from '../../components/ui/buttonStyles'
import { Card } from '../../components/ui/Card'
import { Container } from '../../components/ui/Container'
import {
  BookOpenIcon,
  GraduationCapIcon,
  MegaphoneIcon,
  ShieldCheckIcon,
  UserIcon,
} from '../../components/ui/icons'
import { useAuth } from '../../features/auth'
import { useLanguage } from '../../features/i18n'
import {
  modulePhaseTranslations,
  moduleTranslations,
} from '../../features/i18n/moduleTranslations'
import { modulesForRole } from '../../config/modules'
import { supabase } from '../../integrations/supabase'
import type {
  AdminPermissionName,
  UserRole,
} from '../../types/database'
import { usePageTitle } from '../../hooks/usePageTitle'

interface RoleDashboardPageProps {
  role: UserRole
}

const roleIcons = {
  student: GraduationCapIcon,
  teacher: BookOpenIcon,
  admin: ShieldCheckIcon,
} as const

/**
 * @deprecated Batch C replaced this generic page with per-role dashboards
 * (Student/Teacher/AdminDashboardPage under the role layouts). Kept for
 * now so nothing else breaks; no route points here anymore.
 */
export default function RoleDashboardPage({ role }: RoleDashboardPageProps) {
  const { t, language } = useLanguage()
  const { profile, profileError } = useAuth()
  const [permissions, setPermissions] = useState<AdminPermissionName[]>([])

  usePageTitle(
    role === 'student'
      ? t.auth.dashboard.studentTitle
      : role === 'teacher'
        ? t.auth.dashboard.teacherTitle
        : t.auth.dashboard.adminTitle,
  )

  useEffect(() => {
    if (role !== 'admin' || !profile) {
      return
    }

    let active = true

    void supabase
      .from('admin_permissions')
      .select('permission')
      .eq('user_id', profile.id)
      .then(({ data }) => {
        if (active) {
          setPermissions(
            (data ?? []).map((row) => row.permission),
          )
        }
      })

    return () => {
      active = false
    }
  }, [role, profile])

  const meta = {
    student: {
      title: t.auth.dashboard.studentTitle,
      description: t.auth.dashboard.studentDescription,
    },
    teacher: {
      title: t.auth.dashboard.teacherTitle,
      description: t.auth.dashboard.teacherDescription,
    },
    admin: {
      title: t.auth.dashboard.adminTitle,
      description: t.auth.dashboard.adminDescription,
    },
  }[role]

  const roleLabel = {
    student: t.auth.roleStudent,
    teacher: t.auth.roleTeacher,
    admin: t.auth.roleAdmin,
  }[role]

  const Icon = roleIcons[role]
  const plannedModules = modulesForRole(role)
  const moduleCopy = moduleTranslations[language]
  const phaseCopy = modulePhaseTranslations[language]
  const announcementsPath =
    role === 'student'
      ? '/annonces'
      : role === 'teacher'
        ? '/espace/enseignant/annonces'
        : '/espace/administration/annonces'

  return (
    <div>
      <section className="border-b border-campus-navy/10 bg-[radial-gradient(circle_at_12%_0%,rgba(40,121,200,0.13),transparent_36%),radial-gradient(circle_at_88%_15%,rgba(32,166,138,0.1),transparent_34%)]">
        <Container className="py-12 lg:py-16">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-campus-navy text-white">
                <Icon className="size-7" />
              </span>
              <div>
                <Badge tone="teal">{t.brand.stage}</Badge>
                <h1 className="mt-3 text-3xl font-bold tracking-tight text-campus-navy rtl:tracking-normal sm:text-4xl">
                  {meta.title}
                </h1>
              </div>
            </div>
            <Link
              to="/compte"
              className={buttonStyles({ variant: 'outline' })}
            >
              <UserIcon className="size-4" />
              {t.auth.account}
            </Link>
          </div>
          <p className="mt-5 max-w-2xl text-base leading-7 text-campus-navy/65">
            {meta.description}
          </p>
        </Container>
      </section>

      <section className="bg-campus-surface py-12 lg:py-16">
        <Container>
          <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
            <Card className="p-6 sm:p-8">
              <h2 className="text-lg font-bold text-campus-navy">
                {t.auth.account}
              </h2>
              <dl className="mt-5 space-y-4">
                <div className="flex flex-col gap-1 border-b border-campus-navy/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
                  <dt className="text-sm text-campus-navy/55">
                    {t.auth.fullName}
                  </dt>
                  <dd className="text-sm font-semibold text-campus-navy">
                    {profile?.full_name ?? '—'}
                  </dd>
                </div>
                <div className="flex flex-col gap-1 border-b border-campus-navy/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
                  <dt className="text-sm text-campus-navy/55">
                    {t.auth.email}
                  </dt>
                  <dd
                    dir="ltr"
                    className="break-all text-sm font-semibold text-campus-navy"
                  >
                    {profile?.email ?? '—'}
                  </dd>
                </div>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <dt className="text-sm text-campus-navy/55">
                    {t.auth.roleLabel}
                  </dt>
                  <dd>
                    <Badge tone="blue">{roleLabel}</Badge>
                  </dd>
                </div>
              </dl>

              {profileError ? (
                <Alert tone="error" className="mt-5">
                  {t.auth.errors[profileError]}
                </Alert>
              ) : null}
            </Card>

            <div className="space-y-5">
              <Card className="p-6 sm:p-8">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-campus-blue rtl:tracking-normal">
                  {t.auth.dashboard.noticeTitle}
                </p>
                <p className="mt-3 text-sm leading-7 text-campus-navy/65">
                  {t.auth.dashboard.noticeText}
                </p>
              </Card>

              <Card className="p-6 sm:p-8">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-campus-surface text-campus-blue">
                    <MegaphoneIcon className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold text-campus-navy">
                      {t.auth.announcementsCardTitle}
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-campus-navy/65">
                      {t.auth.announcementsCardText}
                    </p>
                    <Link
                      to={announcementsPath}
                      className={`${buttonStyles({ variant: 'outline' })} mt-4`}
                    >
                      {t.auth.announcementsCardLink}
                    </Link>
                  </div>
                </div>
              </Card>

              {role === 'admin' ? (
                <Card className="p-6 sm:p-8">
                  <h2 className="text-lg font-bold text-campus-navy">
                    {t.auth.permissionsTitle}
                  </h2>
                  {permissions.length > 0 ? (
                    <ul className="mt-4 space-y-2.5">
                      {permissions.map((permission) => (
                        <li
                          key={permission}
                          className="flex items-center gap-2.5 rounded-xl border border-campus-navy/10 bg-campus-surface/70 px-3 py-2.5 text-sm text-campus-navy/70"
                        >
                          <span className="size-1.5 rounded-full bg-campus-teal" />
                          {t.auth.permissions[permission]}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-sm leading-6 text-campus-navy/55">
                      {t.auth.permissionsEmpty}
                    </p>
                  )}
                </Card>
              ) : null}
            </div>
          </div>

          <div className="mt-10">
            <div className="max-w-2xl">
              <h2 className="text-xl font-bold tracking-tight text-campus-navy rtl:tracking-normal sm:text-2xl">
                {t.auth.plannedModulesTitle}
              </h2>
              <p className="mt-2 text-sm leading-6 text-campus-navy/55">
                {t.auth.plannedModulesDescription}
              </p>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {plannedModules.map((module) => {
                const ModuleIcon = module.icon
                const copy = moduleCopy[module.id]
                const cardClassName =
                  'block rounded-2xl border border-dashed border-campus-navy/15 bg-campus-white/70 p-4'

                const content = (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-campus-surface text-campus-blue">
                        <ModuleIcon className="size-4" />
                      </span>
                      {module.status === 'frontend-only' ? (
                        <Badge tone="teal">{t.auth.frontendOnlyBadge}</Badge>
                      ) : (
                        <Badge tone="neutral">{t.auth.plannedBadge}</Badge>
                      )}
                    </div>
                    <p className="mt-3 text-sm font-bold text-campus-navy">
                      {copy.title}
                    </p>
                    <p className="mt-1.5 text-xs leading-5 text-campus-navy/55">
                      {copy.description}
                    </p>
                    <p className="mt-3 text-[11px] font-semibold text-campus-navy/40">
                      {phaseCopy[module.phase]}
                    </p>
                  </>
                )

                return module.path ? (
                  <Link
                    key={module.id}
                    to={module.path}
                    className={`${cardClassName} transition-colors hover:border-campus-blue/40 hover:bg-campus-white`}
                  >
                    {content}
                  </Link>
                ) : (
                  <div key={module.id} className={cardClassName}>
                    {content}
                  </div>
                )
              })}
            </div>

            <p className="mt-4 text-xs leading-5 text-campus-navy/45">
              {t.auth.inactiveModulesNote}
            </p>
          </div>
        </Container>
      </section>
    </div>
  )
}
