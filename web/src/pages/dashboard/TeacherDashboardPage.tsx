import { Link } from 'react-router-dom'
import { useLanguage } from '../../features/i18n'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { formatDate, pick } from '../../features/demo/utils'
import { usePageTitle } from '../../hooks/usePageTitle'
import { isRealModule } from '../../features/connection/cutover'
import { useRealResultsSummary } from '../../features/connection/useRealResultsSummary'
import { gradesCopy } from '../../features/connection/gradesCopy'
import { connectionCopy } from '../../features/connection/copy'
import { useRealDashboardData } from '../../features/connection/useRealDashboardData'
import { recentPublishedAnnouncements } from '../../features/connection/consolidation'
import { DashboardHeader, StatCard, WidgetCard } from './DashboardWidgets'
import {
  FlashcardsWidget,
  NotesWidget,
  PomodoroWidget,
  QuoteWidget,
  RecentDiscussionsWidget,
  TasksWidget,
  UpcomingEventsWidget,
} from './DashboardWorkspaceWidgets'

export default function TeacherDashboardPage() {
  const { t, language } = useLanguage()
  const { copy } = useDemoCopy()
  const announcements = useDemoCollection('announcements')
  const results = useDemoCollection('results')
  const subjects = useDemoCollection('subjects')
  const students = useDemoCollection('students')

  usePageTitle(t.auth.dashboard.teacherTitle)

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
  const drafts = results.items.filter((item) => item.status === 'draft')
  const published = results.items.filter(
    (item) => (item.status ?? 'published') === 'published',
  )
  // Lot B: in real mode the results widgets read the real circuit
  // (own assessments), never the demo store.
  const realResults = isRealModule('results')
  const realSummary = useRealResultsSummary()
  const grades = gradesCopy[language]
  const real = isRealModule('auth')
  const realData = useRealDashboardData()
  const recentAnnouncements = real
    ? recentPublishedAnnouncements(realData.announcements).map((item) => ({
        id: item.id,
        title: language === 'ar' ? item.title_ar : item.title_fr,
        date: (item.published_at ?? item.created_at).slice(0, 10),
      }))
    : [...announcements.items]
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
        .slice(0, 3)
        .map((item) => ({
          id: item.id,
          title: pick(item.title, language),
          date: item.publishedAt,
        }))
  const mySubjects = real
    ? realData.subjects
        .filter(
          (subject) =>
            subject.is_active &&
            realData.taughtSubjectIds.includes(subject.id),
        )
        .slice(0, 5)
        .map((subject) => ({
          id: subject.id,
          name: language === 'ar' ? subject.name_ar : subject.name_fr,
          meta: `${subject.code}${subject.semester ? ` · S${subject.semester}` : ''}`,
        }))
    : subjects.items.slice(0, 5).map((item) => ({
        id: item.id,
        name: pick(item.name, language),
        meta: `${item.code} · S${item.semester}`,
      }))

  const loading = real
    ? realData.loading
    : announcements.loading || results.loading || subjects.loading || students.loading

  return (
    <div>
      <DashboardHeader
        title={t.auth.dashboard.teacherTitle}
        description={real ? connectionCopy[language].dashboardGreeting : copy.dashboards.greeting}
      />

      {loading ? (
        <p className="mt-8 text-sm text-campus-navy/55">{real ? connectionCopy[language].loading : copy.common.loading}</p>
      ) : (
        <>
          {realResults ? (
            <p className="mt-8 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm leading-6 text-teal-900">
              {grades.dashboardReal}
            </p>
          ) : null}
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label={copy.dashboards.pendingReview}
              value={String(
                realResults ? realSummary.pendingReview : pending.length,
              )}
              to="/modules/results"
              linkLabel={copy.dashboards.viewAll}
            />
            <StatCard
              label={copy.dashboards.drafts}
              value={String(realResults ? realSummary.drafts : drafts.length)}
              to="/modules/results"
              linkLabel={copy.dashboards.viewAll}
            />
            <StatCard
              label={copy.dashboards.published}
              value={String(
                realResults ? realSummary.published : published.length,
              )}
              to="/modules/results"
              linkLabel={copy.dashboards.viewAll}
            />
            <StatCard
              label={copy.dashboards.totalResults}
              value={String(
                realResults ? realSummary.total : results.items.length,
              )}
              to="/modules/results"
              linkLabel={copy.dashboards.viewAll}
            />
          </div>

          <div className="mt-6">
            <h2 className="text-lg font-bold text-campus-navy">
              {copy.dashboards.workspace}
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <QuoteWidget />
              <PomodoroWidget />
              <TasksWidget />
              <UpcomingEventsWidget />
              <NotesWidget />
              <FlashcardsWidget />
              <RecentDiscussionsWidget />
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <WidgetCard
              title={copy.dashboards.reviewQueue}
              to="/modules/results"
              linkLabel={copy.dashboards.viewAll}
              empty={copy.results.workflow.reviewQueueEmpty}
              isEmpty={
                realResults
                  ? realSummary.queue.length === 0
                  : pending.length === 0
              }
            >
              <ul className="space-y-3">
                {realResults
                  ? realSummary.queue.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
                      >
                        <span className="font-semibold text-campus-navy">
                          {item.title}
                        </span>
                        <span className="shrink-0 text-xs font-semibold text-campus-navy/55">
                          {grades.statuses[item.status]}
                        </span>
                      </li>
                    ))
                  : pending.slice(0, 4).map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
                      >
                        <span className="font-semibold text-campus-navy">
                          {studentName(item.studentId)} —{' '}
                          {subjectName(item.subjectId)}
                        </span>
                        <span className="shrink-0 text-xs font-semibold text-campus-navy/55">
                          {
                            copy.results.workflow.statuses[
                              item.status ?? 'published'
                            ]
                          }
                        </span>
                      </li>
                    ))}
              </ul>
            </WidgetCard>

            <WidgetCard
              title={copy.dashboards.mySubjects}
              to="/matieres"
              linkLabel={copy.dashboards.viewAll}
              empty={copy.dashboards.noTaughtSubjects}
              isEmpty={mySubjects.length === 0}
            >
              <ul className="space-y-3">
                {mySubjects.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
                  >
                    <span className="font-semibold text-campus-navy">
                      {item.name}
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-campus-navy/55">
                      {item.meta}
                    </span>
                  </li>
                ))}
              </ul>
            </WidgetCard>

            <WidgetCard
              title={copy.dashboards.recentAnnouncements}
              to="/espace/enseignant/annonces"
              linkLabel={copy.dashboards.viewAll}
              empty={copy.dashboards.noAnnouncements}
              isEmpty={recentAnnouncements.length === 0}
            >
              <ul className="space-y-3">
                {recentAnnouncements.map((item) => (
                  <li key={item.id}>
                    <Link
                      to="/espace/enseignant/annonces"
                      className="block rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm font-semibold text-campus-navy hover:bg-campus-blue/5"
                    >
                      {item.title}
                      <span className="mt-0.5 block text-xs font-normal text-campus-navy/50">
                        {formatDate(item.date, language)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </WidgetCard>

            <WidgetCard title={copy.dashboards.quickLinks}>
              <div className="flex flex-wrap gap-2">
                {[
                  { to: '/modules/exams', label: copy.exams.title },
                  { to: '/modules/resources', label: copy.resources.title },
                  { to: '/cours', label: copy.courses.title },
                  { to: '/matieres', label: copy.courses.overviewTitle },
                  { to: '/modules/notes', label: copy.notes.title },
                  { to: '/modules/flashcards', label: copy.flashcards.title },
                  { to: '/modules/calendrier', label: copy.calendar.title },
                  { to: '/modules/timetable', label: copy.timetable.title },
                  { to: '/modules/assistant', label: copy.assistant.title },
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
                {copy.results.workflow.teacherHint}
              </p>
            </WidgetCard>
          </div>
        </>
      )}
    </div>
  )
}
