import { Link } from 'react-router-dom'
import { useLanguage } from '../../features/i18n'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { formatDate, pick } from '../../features/demo/utils'
import { usePageTitle } from '../../hooks/usePageTitle'
import { DashboardHeader, StatCard, WidgetCard } from './DashboardWidgets'
import {
  CalendarWidget,
  NotesWidget,
  PomodoroWidget,
  QuoteWidget,
  TasksWidget,
} from './DashboardWorkspaceWidgets'

export default function AdminDashboardPage() {
  const { t, language } = useLanguage()
  const { copy } = useDemoCopy()
  const announcements = useDemoCollection('announcements')
  const results = useDemoCollection('results')
  const students = useDemoCollection('students')
  const audit = useDemoCollection('gradeAudit')
  const subjects = useDemoCollection('subjects')

  usePageTitle(t.auth.dashboard.adminTitle)

  const subjectName = (id: string) => {
    const item = subjects.items.find((entry) => entry.id === id)
    return item ? pick(item.name, language) : copy.common.notSpecified
  }
  const studentName = (id: string) => {
    const item = students.items.find((entry) => entry.id === id)
    return item ? pick(item.name, language) : copy.common.notSpecified
  }

  const pending = results.items.filter(
    (item) => item.status === 'submitted' || item.status === 'under_review',
  )
  const published = results.items.filter(
    (item) => (item.status ?? 'published') === 'published',
  )
  const recentAnnouncements = [...announcements.items]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 3)
  const recentAudit = [...audit.items]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 5)

  const loading =
    announcements.loading ||
    results.loading ||
    students.loading ||
    audit.loading ||
    subjects.loading

  return (
    <div>
      <DashboardHeader
        title={t.auth.dashboard.adminTitle}
        description={copy.dashboards.greeting}
      />

      {loading ? (
        <p className="mt-8 text-sm text-campus-navy/55">{copy.common.loading}</p>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label={copy.dashboards.pendingReview}
              value={String(pending.length)}
              to="/modules/results"
              linkLabel={copy.dashboards.viewAll}
            />
            <StatCard
              label={copy.dashboards.publishedResults}
              value={String(published.length)}
              to="/modules/results"
              linkLabel={copy.dashboards.viewAll}
            />
            {/* D19 — display-only card: no students page exists, so
                the count must not link anywhere (it used to point at
                /modules/structure, the wrong destination). */}
            <StatCard
              label={copy.dashboards.demoStudents}
              value={String(students.items.length)}
            />
            <StatCard
              label={copy.dashboards.demoAnnouncements}
              value={String(announcements.items.length)}
              to="/espace/administration/annonces"
              linkLabel={copy.dashboards.viewAll}
            />
          </div>

          <div className="mt-6">
            <h2 className="text-lg font-bold text-campus-navy">
              {copy.dashboards.workspace}
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <QuoteWidget />
              <CalendarWidget />
              <TasksWidget />
              <PomodoroWidget />
              <NotesWidget />
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <WidgetCard
              title={copy.dashboards.reviewQueue}
              to="/modules/results"
              linkLabel={copy.dashboards.viewAll}
              empty={copy.results.workflow.reviewQueueEmpty}
              isEmpty={pending.length === 0}
            >
              <ul className="space-y-3">
                {pending.slice(0, 4).map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
                  >
                    <span className="font-semibold text-campus-navy">
                      {studentName(item.studentId)} — {subjectName(item.subjectId)}
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-campus-navy/55">
                      {copy.results.workflow.statuses[item.status ?? 'published']}
                    </span>
                  </li>
                ))}
              </ul>
            </WidgetCard>

            <WidgetCard
              title={copy.dashboards.recentAudit}
              to="/modules/results"
              linkLabel={copy.dashboards.viewAll}
              empty={copy.dashboards.noAudit}
              isEmpty={recentAudit.length === 0}
            >
              <ul className="space-y-3">
                {recentAudit.map((entry) => {
                  const record = results.items.find((item) => item.id === entry.recordId)
                  return (
                    <li
                      key={entry.id}
                      className="rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
                    >
                      <span className="font-semibold text-campus-navy">
                        {entry.action} —{' '}
                        {record
                          ? `${studentName(record.studentId)} · ${subjectName(record.subjectId)}`
                          : entry.recordId}
                      </span>
                      <span className="mt-0.5 block text-xs text-campus-navy/50">
                        {entry.actor} · {formatDate(entry.at, language)}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </WidgetCard>

            <WidgetCard
              title={copy.dashboards.recentAnnouncements}
              to="/espace/administration/annonces"
              linkLabel={copy.dashboards.viewAll}
              empty={copy.dashboards.noAnnouncements}
              isEmpty={recentAnnouncements.length === 0}
            >
              <ul className="space-y-3">
                {recentAnnouncements.map((item) => (
                  <li key={item.id}>
                    <Link
                      to="/espace/administration/annonces"
                      className="block rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm font-semibold text-campus-navy hover:bg-campus-blue/5"
                    >
                      {pick(item.title, language)}
                      <span className="mt-0.5 block text-xs font-normal text-campus-navy/50">
                        {formatDate(item.publishedAt, language)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </WidgetCard>

            <WidgetCard title={copy.dashboards.quickLinks}>
              <div className="flex flex-wrap gap-2">
                {[
                  { to: '/modules/structure', label: copy.structure.title },
                  { to: '/modules/documents', label: copy.documents.title },
                  { to: '/modules/announcements', label: copy.announcements.title },
                  { to: '/modules/calendrier', label: copy.calendar.title },
                  { to: '/modules/services', label: copy.services.title },
                  { to: '/modules', label: copy.nav },
                ].map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="rounded-full bg-campus-surface px-3.5 py-2 text-sm font-semibold text-campus-navy/70 transition-colors hover:bg-campus-navy hover:text-white"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
              <p className="mt-4 text-xs leading-5 text-campus-navy/50">
                {copy.results.workflow.adminHint}
              </p>
            </WidgetCard>
          </div>
        </>
      )}
    </div>
  )
}
