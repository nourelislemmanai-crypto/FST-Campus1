import { useEffect, useState, type ComponentType, type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Container } from '../components/ui/Container'
import { Badge } from '../components/ui/Badge'
import {
  BellIcon,
  BookOpenIcon,
  CalendarIcon,
  ChatIcon,
  CloseIcon,
  FileTextIcon,
  GraduationCapIcon,
  HeartIcon,
  LogOutIcon,
  MailIcon,
  MegaphoneIcon,
  MenuIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UsersIcon,
  type IconProps,
} from '../components/ui/icons'
import { useAuth } from '../features/auth'
import { useLanguage } from '../features/i18n'
import { useDemoCopy } from '../features/demo/useDemoCopy'
import { useDemoCollection } from '../features/demo/useDemoCollection'
import {
  SEEN_POSTS_KEY,
  countUnseenVisiblePosts,
  loadSeenPostIds,
} from '../features/demo/communitySeen'
import { useDemoIdentity } from '../features/auth/useDemoIdentity'
import { useUnreadMessageCount } from '../features/connection/useUnreadMessageCount'
import { adminCopy } from '../features/demo/adminCopy'
import { isRealModule } from '../features/connection/cutover'
import {
  listSeenPostIds,
  searchCommunityPosts,
} from '../features/connection/communityService'
import { useAdminPermissions } from '../features/demo/permissions'
import { cn } from '../utils/cn'
import type { UserRole } from '../types/database'

interface NavEntry {
  to: string
  label: string
  icon: ComponentType<IconProps>
  /** Optional "new items" count badge (Lot 2, L2.6). */
  badge?: number
}

/**
 * Shared sidebar shell for the three role spaces. It only renders the
 * sidebar + content area: Header/Footer still come from PublicLayout.
 * On mobile the sidebar collapses behind a menu button.
 */
export function RoleLayout({
  role,
  children,
}: {
  role: UserRole
  children: ReactNode
}) {
  const { t, language } = useLanguage()
  const { copy } = useDemoCopy()
  // Lot 8: moderation/audit nav entries follow the demo permission
  // switches (deep links still land on honest denied states).
  const adminPermissions = useAdminPermissions()
  const { demoSession, signOut, profile, adminPermissions: realPermissions } =
    useAuth()
  const real = isRealModule('auth')
  // Lot H: in real mode nav visibility follows the server permissions,
  // never the demo switches.
  const showModeration = real
    ? realPermissions.includes('moderate_content')
    : !adminPermissions.ready || adminPermissions.has('moderate_content')
  const showAudit = real
    ? realPermissions.includes('view_audit_logs') ||
      realPermissions.includes('moderate_content') ||
      realPermissions.includes('publish_grades')
    : !adminPermissions.ready || adminPermissions.has('view_audit_logs')
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  /** The student space uses the dark navy sidebar from the reference. */
  const dark = role === 'student'

  const handleDemoSignOut = async () => {
    await signOut()
    navigate('/', { replace: true })
  }

  const dashboardLabel =
    role === 'student'
      ? t.auth.dashboard.studentTitle
      : role === 'teacher'
        ? t.auth.dashboard.teacherTitle
        : t.auth.dashboard.adminTitle
  const dashboardPath =
    role === 'student'
      ? '/espace/etudiant'
      : role === 'teacher'
        ? '/espace/enseignant'
        : '/espace/administration'

  // Lot 2 (L2.6): "new discussions" badge — posts created since the
  // member last opened the community. No badge before the first visit
  // (no seen-set key yet): nothing is "new" then.
  // Lot 3 (L3.1): only posts the user may see are counted — a post in
  // a restricted group the user is not a member of never inflates the
  // badge (and never leaks its existence through a count).
  const communityPosts = useDemoCollection('communityPosts')
  const communityGroups = useDemoCollection('communityGroups')
  const groupMemberships = useDemoCollection('groupMemberships')
  const userBlocks = useDemoCollection('userBlocks')
  const { sessionProfileId } = useDemoIdentity()
  const [realNewCommunityCount, setRealNewCommunityCount] = useState(0)
  useEffect(() => {
    if (!real || !profile) return
    let cancelled = false
    void (async () => {
      const [seen, posts] = await Promise.all([
        listSeenPostIds(profile.id),
        searchCommunityPosts({ limit: 100 }),
      ])
      if (cancelled || seen.error || posts.error) return
      const seenIds = new Set(seen.data ?? [])
      if (seenIds.size === 0) return
      setRealNewCommunityCount(
        (posts.data?.posts ?? []).filter(
          (post) =>
            post.status === 'visible' &&
            !post.deleted_at &&
            post.author_id !== profile.id &&
            !seenIds.has(post.id),
        ).length,
      )
    })()
    return () => {
      cancelled = true
    }
  }, [real, profile])
  const demoNewCommunityCount = (() => {
    try {
      if (localStorage.getItem(SEEN_POSTS_KEY) === null) return 0
    } catch {
      return 0
    }
    const seen = loadSeenPostIds()
    return countUnseenVisiblePosts(
      communityPosts.items,
      communityGroups.items,
      groupMemberships.items,
      sessionProfileId,
      seen,
      userBlocks.items,
    )
  })()
  const newCommunityCount = real
    ? realNewCommunityCount
    : demoNewCommunityCount
  const communityEntry: NavEntry = {
    to: '/modules/community',
    label: copy.community.title,
    icon: ChatIcon,
    badge: newCommunityCount > 0 ? newCommunityCount : undefined,
  }

  // Lot E: real unread private-message badge (own conversations only,
  // admin included — never other people's). Zero in demo mode.
  const unreadMessages = useUnreadMessageCount()
  const messagesEntry: NavEntry = {
    to: '/modules/messages',
    label: copy.messages.title,
    icon: MailIcon,
    badge: unreadMessages > 0 ? unreadMessages : undefined,
  }

  const directoryEntry: NavEntry = {
    to: '/modules/annuaire',
    label: copy.directory.title,
    icon: UsersIcon,
  }

  const nav: NavEntry[] =
    role === 'student'
      ? [
          { to: dashboardPath, label: dashboardLabel, icon: GraduationCapIcon },
          { to: '/cours', label: copy.courses.title, icon: BookOpenIcon },
          { to: '/modules/timetable', label: copy.timetable.title, icon: CalendarIcon },
          { to: '/modules/results', label: copy.results.title, icon: GraduationCapIcon },
          { to: '/modules/exams', label: copy.exams.title, icon: FileTextIcon },
          { to: '/modules/resources', label: copy.resources.title, icon: BookOpenIcon },
          { to: '/modules/planner', label: copy.planner.title, icon: CalendarIcon },
          { to: '/modules/notifications', label: copy.notifications.title, icon: BellIcon },
          messagesEntry,
          { to: '/modules/favoris', label: copy.favourites.title, icon: HeartIcon },
          communityEntry,
          directoryEntry,
          { to: '/annonces', label: copy.announcements.title, icon: MegaphoneIcon },
          { to: '/modules/assistant', label: copy.assistant.title, icon: SparklesIcon },
        ]
      : role === 'teacher'
        ? [
            { to: dashboardPath, label: dashboardLabel, icon: GraduationCapIcon },
            { to: '/espace/enseignant/annonces', label: copy.announcements.teacherTitle, icon: MegaphoneIcon },
            { to: '/modules/results', label: copy.results.title, icon: GraduationCapIcon },
            { to: '/modules/exams', label: copy.exams.title, icon: FileTextIcon },
            { to: '/modules/resources', label: copy.resources.title, icon: BookOpenIcon },
            { to: '/modules/timetable', label: copy.timetable.title, icon: CalendarIcon },
            { to: '/modules/structure', label: copy.structure.title, icon: BookOpenIcon },
            communityEntry,
            directoryEntry,
            { to: '/modules/assistant', label: copy.assistant.title, icon: SparklesIcon },
            { to: '/modules/notifications', label: copy.notifications.title, icon: BellIcon },
            messagesEntry,
          ]
        : [
            { to: dashboardPath, label: dashboardLabel, icon: GraduationCapIcon },
            { to: '/espace/administration/annonces', label: copy.announcements.adminTitle, icon: MegaphoneIcon },
            { to: '/modules/structure', label: copy.structure.title, icon: BookOpenIcon },
            { to: '/modules/results', label: copy.results.title, icon: GraduationCapIcon },
            { to: '/modules/announcements', label: copy.announcements.title, icon: MegaphoneIcon },
            { to: '/modules/documents', label: copy.documents.title, icon: FileTextIcon },
            communityEntry,
            directoryEntry,
            ...(showModeration
              ? [{ to: '/espace/administration/moderation', label: copy.moderation.title, icon: ShieldCheckIcon }]
              : []),
            ...(showAudit
              ? [{ to: '/espace/administration/audit', label: adminCopy(language).auditTitle, icon: FileTextIcon }]
              : []),
            { to: '/modules/notifications', label: copy.notifications.title, icon: BellIcon },
            messagesEntry,
            { to: '/modules', label: copy.nav, icon: SparklesIcon },
          ]

  const navList = (
    <>
      <nav aria-label={dashboardLabel} className="flex flex-col gap-1">
      {nav.map((entry) => {
        const Icon = entry.icon
        return (
          <NavLink
            key={entry.to}
            to={entry.to}
            end={entry.to === dashboardPath}
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue',
                dark
                  ? isActive
                    ? 'bg-campus-blue text-white'
                    : 'text-white/70 hover:bg-white/10 hover:text-white'
                  : isActive
                    ? 'bg-campus-navy text-white'
                    : 'text-campus-navy/70 hover:bg-campus-navy/5 hover:text-campus-navy',
              )
            }
          >
            <Icon className="size-4" />
            <span className="min-w-0 truncate">{entry.label}</span>
            {entry.badge !== undefined ? (
              <span className="ms-auto inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-campus-accent text-[11px] font-bold text-white">
                {entry.badge}
              </span>
            ) : null}
          </NavLink>
        )
      })}
      </nav>
      {dark && demoSession ? (
        <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-white/10 px-3.5 py-2.5 text-xs font-bold leading-5 text-white/85">
          <GraduationCapIcon className="size-4 shrink-0" />
          {copy.dashboards.demoModeBadge}
        </div>
      ) : null}
    </>
  )

  return (
    <Container className="py-8 lg:py-10">
      {demoSession ? (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-campus-teal/30 bg-campus-teal/10 px-4 py-3 text-sm text-campus-navy">
          <Badge tone="teal">{copy.common.demoBadge}</Badge>
          <p className="min-w-0 flex-1 leading-6">{t.auth.demo.banner}</p>
          <button
            type="button"
            onClick={() => void handleDemoSignOut()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-campus-navy transition-colors hover:bg-campus-navy/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
          >
            <LogOutIcon className="size-4" />
            {t.auth.logout}
          </button>
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => setMenuOpen((open) => !open)}
        aria-expanded={menuOpen}
        aria-label={menuOpen ? t.a11y.closeMenu : t.a11y.openMenu}
        className="mb-4 inline-flex items-center gap-2 rounded-xl border border-campus-navy/10 bg-campus-white px-4 py-2.5 text-sm font-semibold text-campus-navy lg:hidden"
      >
        {menuOpen ? (
          <CloseIcon className="size-4" />
        ) : (
          <MenuIcon className="size-4" />
        )}
        {dashboardLabel}
      </button>

      <div className="grid gap-6 lg:grid-cols-[248px_1fr]">
        <aside className="hidden lg:block">
          <div
            className={cn(
              'sticky top-24 rounded-2xl border p-3',
              dark
                ? 'border-transparent bg-campus-navy text-white'
                : 'border-campus-navy/10 bg-campus-white',
            )}
          >
            {navList}
          </div>
        </aside>
        {menuOpen ? (
          <div
            className={cn(
              'rounded-2xl border p-3 lg:hidden',
              dark
                ? 'border-transparent bg-campus-navy text-white'
                : 'border-campus-navy/10 bg-campus-white',
            )}
          >
            {navList}
          </div>
        ) : null}
        <div className="min-w-0">{children}</div>
      </div>
    </Container>
  )
}
