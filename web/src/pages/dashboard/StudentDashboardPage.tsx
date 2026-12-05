import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Card } from '../../components/ui/Card'
import { useLanguage } from '../../features/i18n'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useFavourites } from '../../features/demo/useFavourites'
import { formatDate, formatNumber, pick } from '../../features/demo/utils'
import { weightedAverage } from '../../features/demo/gradingRules'
import { usePageTitle } from '../../hooks/usePageTitle'
import { DashboardHeader, StatCard, WidgetCard } from './DashboardWidgets'
import {
  FlashcardsWidget,
  NotesWidget,
  PomodoroWidget,
  ProgressWidget,
  QuoteWidget,
  TasksWidget,
  UpcomingEventsWidget,
} from './DashboardWorkspaceWidgets'

export default function StudentDashboardPage() {
  const { t, language } = useLanguage()
  const { copy } = useDemoCopy()
  const announcements = useDemoCollection('announcements')
  const timetable = useDemoCollection('timetable')
  const tasks = useDemoCollection('studyTasks')
  const notifications = useDemoCollection('notifications')
  const messages = useDemoCollection('messages')
  const favourites = useFavourites()
  const results = useDemoCollection('results')
  const subjects = useDemoCollection('subjects')

  usePageTitle(t.auth.dashboard.studentTitle)

  const subjectName = (id: string) => {
    const item = subjects.items.find((entry) => entry.id === id)
    return item ? pick(item.name, language) : copy.common.notSpecified
  }

  const upcoming = [...timetable.items]
    .sort((a, b) => a.day - b.day || a.start.localeCompare(b.start))
    .slice(0, 4)
  const recentAnnouncements = [...announcements.items]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 3)
  const dueTasks = tasks.items
    .filter((task) => !task.done)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 4)
  const unreadNotifications = notifications.items.filter((item) => !item.read).length
  const unreadMessages = messages.items.filter((item) => !item.read).length
  const myPublished = results.items.filter(
    (item) =>
      item.studentId === 'student-demo-a' &&
      (item.status ?? 'published') === 'published',
  )
  const myAverage =
    myPublished.length === 0
      ? 0
      : Math.round(
          (myPublished.reduce(
            (sum, item) => sum + weightedAverage(item.cc, item.exam) * item.credits,
            0,
          ) /
            myPublished.reduce((sum, item) => sum + item.credits, 0)) *
            100,
        ) / 100

  const loading =
    announcements.loading ||
    timetable.loading ||
    tasks.loading ||
    notifications.loading ||
    messages.loading ||
    favourites.loading ||
    results.loading ||
    subjects.loading

  return (
    <div>
      <DashboardHeader
        title={t.auth.dashboard.studentTitle}
        description={copy.dashboards.greeting}
      />

      {loading ? (
        <p className="mt-8 text-sm text-campus-navy/55">{copy.common.loading}</p>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label={copy.dashboards.myAverage}
              value={`${formatNumber(myAverage, language)} / 20`}
              to="/modules/results"
              linkLabel={copy.dashboards.viewAll}
            />
            <StatCard
              label={copy.dashboards.unreadNotifications}
              value={String(unreadNotifications)}
              to="/modules/notifications"
              linkLabel={copy.dashboards.viewAll}
            />
            <StatCard
              label={copy.dashboards.unreadMessages}
              value={String(unreadMessages)}
              to="/modules/messages"
              linkLabel={copy.dashboards.viewAll}
            />
            <StatCard
              label={copy.dashboards.favouritesCount}
              value={String(favourites.items.length)}
              to="/modules/favoris"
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
              <ProgressWidget />
              <NotesWidget />
              <FlashcardsWidget />
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <WidgetCard
              title={copy.dashboards.upcomingTimetable}
              to="/modules/timetable"
              linkLabel={copy.dashboards.viewAll}
              empty={copy.dashboards.noUpcoming}
              isEmpty={upcoming.length === 0}
            >
              <ul className="space-y-3">
                {upcoming.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
                  >
                    <span className="font-semibold text-campus-navy">
                      {subjectName(entry.subjectId)}
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-campus-navy/55">
                      {copy.timetable.days[entry.day] ?? ''} {entry.start}–
                      {entry.end}
                    </span>
                  </li>
                ))}
              </ul>
            </WidgetCard>

            <WidgetCard
              title={copy.dashboards.tasksDue}
              to="/modules/planner"
              linkLabel={copy.dashboards.viewAll}
              empty={copy.dashboards.noTasks}
              isEmpty={dueTasks.length === 0}
            >
              <ul className="space-y-3">
                {dueTasks.map((task) => (
                  <li
                    key={task.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
                  >
                    <span className="font-semibold text-campus-navy">{task.title}</span>
                    <span className="shrink-0 text-xs font-semibold text-campus-navy/55">
                      {formatDate(task.dueDate, language)}
                    </span>
                  </li>
                ))}
              </ul>
            </WidgetCard>

            <WidgetCard
              title={copy.dashboards.recentAnnouncements}
              to="/annonces"
              linkLabel={copy.dashboards.viewAll}
              empty={copy.dashboards.noAnnouncements}
              isEmpty={recentAnnouncements.length === 0}
            >
              <ul className="space-y-3">
                {recentAnnouncements.map((item) => (
                  <li key={item.id}>
                    <Link
                      to="/annonces"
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

            <Card className="min-w-0 p-5">
              <h2 className="text-base font-bold text-campus-navy">
                {copy.dashboards.quickLinks}
              </h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {[
                  { to: '/cours', label: copy.courses.title },
                  { to: '/matieres', label: copy.courses.overviewTitle },
                  { to: '/modules/exams', label: copy.exams.title },
                  { to: '/modules/resources', label: copy.resources.title },
                  { to: '/modules/notes', label: copy.notes.title },
                  { to: '/modules/flashcards', label: copy.flashcards.title },
                  { to: '/modules/calendrier', label: copy.calendar.title },
                  { to: '/modules/services', label: copy.services.title },
                  { to: '/modules/clubs', label: copy.clubs.title },
                  { to: '/modules/map', label: copy.map.title },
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
              <p className="mt-4 flex items-center gap-2 text-xs text-campus-navy/45">
                <Badge tone="teal">{copy.common.demoBadge}</Badge>
                {copy.results.workflow.publishedOnlyNote}
              </p>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
