import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Card } from '../../components/ui/Card'
import { buttonStyles } from '../../components/ui/buttonStyles'
import { MapPinIcon } from '../../components/ui/icons'
import heroImage from '../../assets/hero-fst-campus.webp'
import heroImage800 from '../../assets/hero-fst-campus-800.webp'
import { useAuth } from '../../features/auth'
import { useLanguage } from '../../features/i18n'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import {
  mergeCalendarItems,
  upcomingItems,
} from '../../features/demo/calendarUtils'
import { subjectCompletion } from '../../features/demo/progressUtils'
import { formatDate, localTodayIso, pick } from '../../features/demo/utils'
import { usePageTitle } from '../../hooks/usePageTitle'
import { isRealModule } from '../../features/connection/cutover'
import { gradesCopy } from '../../features/connection/gradesCopy'
import { useMyProductivitySummary } from '../../features/connection/useMyProductivitySummary'
import { useRealDashboardData } from '../../features/connection/useRealDashboardData'
import {
  buildRealSubjectCards,
  recentPublishedAnnouncements,
} from '../../features/connection/consolidation'
import { connectionCopy } from '../../features/connection/copy'
import { StatCard, WidgetCard } from './DashboardWidgets'
import {
  ClubsWidget,
  FlashcardsWidget,
  MonthCalendarWidget,
  NotesWidget,
  PomodoroWidget,
  ProgressWidget,
  QuickResourcesWidget,
  QuoteWidget,
  RecentDiscussionsWidget,
  TasksWidget,
  UpcomingEventsWidget,
  UpcomingExamsWidget,
} from './DashboardWorkspaceWidgets'

/**
 * Student dashboard — target layout from the reference mockup:
 * poster hero, 4 stat cards, subject cards with progress, month
 * calendar, upcoming exams, Pomodoro, to-do, quick resources,
 * progress, clubs and recent announcements. Every figure comes from
 * the local demo store (subjects, tasks, flashcards, calendar, clubs,
 * announcements); nothing here is official FSTSBZ data.
 */
export default function StudentDashboardPage() {
  const { t, language } = useLanguage()
  const { copy } = useDemoCopy()
  const { profile } = useAuth()
  const announcements = useDemoCollection('announcements')
  const subjects = useDemoCollection('subjects')
  const resources = useDemoCollection('resources')
  const exams = useDemoCollection('exams')
  const tasks = useDemoCollection('studyTasks')
  const sessions = useDemoCollection('studySessions')
  const decks = useDemoCollection('flashcardDecks')
  const cards = useDemoCollection('flashcards')
  const calendarEvents = useDemoCollection('calendarEvents')
  const clubEvents = useDemoCollection('events')

  usePageTitle(t.auth.dashboard.studentTitle)

  const displayName = profile?.full_name ?? copy.common.notSpecified
  const [today] = useState(() => localTodayIso())

  const nextExam = upcomingItems(
    mergeCalendarItems(
      calendarEvents.items,
      tasks.items,
      clubEvents.items,
    ).filter((item) => item.kind === 'exam'),
    today,
    1,
  )[0]

  const real = isRealModule('auth')
  const realData = useRealDashboardData()
  const orderedSubjects = [...subjects.items]
    .sort((a, b) => a.semester - b.semester || a.code.localeCompare(b.code))
    .slice(0, 4)
  const realSubjectCards = buildRealSubjectCards(
    realData.subjects,
    realData.resources,
    realData.exams,
  )
  const subjectTotal = real
    ? realData.subjects.filter((subject) => subject.is_active).length
    : subjects.items.length

  // Lot F: in real mode the task/progress/next-exam stats come from
  // the signed-in student's own Supabase data (SQL 16) and published
  // exams only, never from the demo store.
  const realProductivity = isRealModule('productivity')
  const productivitySummary = useMyProductivitySummary()
  const dueCount = realProductivity
    ? (productivitySummary?.tasksOpen ?? 0)
    : tasks.items.filter((task) => !task.done).length
  const doneCount = realProductivity
    ? (productivitySummary?.tasksDone ?? 0)
    : tasks.items.filter((task) => task.done).length
  const totalCount = realProductivity
    ? (productivitySummary?.tasksTotal ?? 0)
    : tasks.items.length
  const progressPercent =
    totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100)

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

  const loading = real
    ? realData.loading
    : announcements.loading ||
    subjects.loading ||
    resources.loading ||
    exams.loading ||
    tasks.loading ||
    sessions.loading ||
    decks.loading ||
    cards.loading ||
    calendarEvents.loading ||
    clubEvents.loading

  return (
    <div>
      <div className="relative overflow-hidden rounded-3xl">
        <img
          src={heroImage}
          srcSet={`${heroImage800} 800w, ${heroImage} 1058w`}
          sizes="(max-width: 1023px) 100vw, 900px"
          width={1058}
          height={701}
          alt=""
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-campus-navy/95 via-campus-navy/80 to-campus-navy/25 rtl:bg-gradient-to-l" />
        <div className="relative px-6 py-8 sm:px-8 sm:py-10">
          <Badge tone="teal">{real ? connectionCopy[language].realBadge : copy.common.demoBadge}</Badge>
          <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
            {copy.dashboards.heroGreeting.replace('{name}', displayName)}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-7 text-white/85 sm:text-base">
            {copy.dashboards.heroSubtitle}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link
              to="/compte"
              className={buttonStyles({ variant: 'secondary', size: 'sm' })}
            >
              {copy.dashboards.viewProfile} →
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white">
              <MapPinIcon className="size-3.5" />
              {copy.dashboards.locationBadge}
            </span>
          </div>
        </div>
      </div>

      {loading ? (
        <p className="mt-8 text-sm text-campus-navy/55">
          {real ? connectionCopy[language].loading : copy.common.loading}
        </p>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label={copy.dashboards.mySubjects}
              value={String(subjectTotal)}
              sub={copy.dashboards.subjectsCount.replace(
                '{count}',
                String(subjectTotal),
              )}
              to="/matieres"
              linkLabel={copy.dashboards.viewAll}
            />
            <StatCard
              label={copy.dashboards.nextExam}
              value={
                realProductivity
                  ? productivitySummary?.nextExam
                    ? formatDate(
                        productivitySummary.nextExam.startsAt,
                        language,
                        { dateStyle: 'medium' },
                      )
                    : copy.dashboards.noExamScheduled
                  : nextExam
                    ? formatDate(nextExam.date, language, {
                        dateStyle: 'medium',
                      })
                    : copy.dashboards.noExamScheduled
              }
              sub={
                realProductivity
                  ? productivitySummary?.nextExam
                    ? language === 'ar'
                      ? productivitySummary.nextExam.titleAr
                      : productivitySummary.nextExam.titleFr
                    : undefined
                  : nextExam
                    ? pick(nextExam.title, language)
                    : undefined
              }
              to="/modules/calendrier"
              linkLabel={copy.dashboards.viewAll}
            />
            <StatCard
              label={copy.dashboards.tasksInProgress}
              value={String(dueCount)}
              sub={copy.dashboards.tasksToFinish.replace(
                '{count}',
                String(dueCount),
              )}
              to="/modules/planner"
              linkLabel={copy.dashboards.viewAll}
            />
            <StatCard
              label={copy.dashboards.myProgress}
              value={`${progressPercent} %`}
              sub={copy.planner.progressLabel
                .replace('{done}', String(doneCount))
                .replace('{total}', String(totalCount))}
              to="/modules/planner"
              linkLabel={copy.dashboards.viewAll}
            />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="min-w-0 p-5 lg:col-span-2">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-base font-bold text-campus-navy">
                  {copy.dashboards.mySubjects}
                </h2>
                <Link
                  to="/matieres"
                  className="shrink-0 text-xs font-bold text-campus-blue hover:text-campus-navy"
                >
                  {copy.dashboards.viewAll} →
                </Link>
              </div>
              {real ? (
                realSubjectCards.length === 0 ? (
                  <p className="mt-4 text-sm text-campus-navy/55">
                    {copy.dashboards.noSubjectsYet}
                  </p>
                ) : (
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {realSubjectCards.map((subject) => (
                      <Link
                        key={subject.id}
                        to={`/cours/${subject.id}`}
                        className="group rounded-2xl border border-campus-navy/10 bg-campus-surface p-4 transition-colors hover:border-campus-blue/40 hover:bg-campus-blue/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-campus-blue/10 text-xs font-extrabold text-campus-blue">
                            {subject.code.slice(0, 2)}
                          </span>
                          <Badge tone="blue">{subject.code}</Badge>
                        </div>
                        <h3 className="mt-3 text-base font-bold leading-snug text-campus-navy">
                          {language === 'ar' ? subject.nameAr : subject.nameFr}
                        </h3>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {[
                            { label: copy.resources.types.course, count: subject.courseCount },
                            { label: copy.resources.types.td, count: subject.tdCount },
                            { label: copy.resources.types.tp, count: subject.tpCount },
                            { label: copy.exams.title, count: subject.examCount },
                          ]
                            .filter((chip) => chip.count > 0)
                            .map((chip) => (
                              <span
                                key={chip.label}
                                className="rounded-full bg-campus-white px-2.5 py-1 text-[11px] font-bold text-campus-navy/70"
                              >
                                {chip.label} · {chip.count}
                              </span>
                            ))}
                        </div>
                      </Link>
                    ))}
                  </div>
                )
              ) : orderedSubjects.length === 0 ? (
                <p className="mt-4 text-sm text-campus-navy/55">
                  {copy.common.emptyText}
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {orderedSubjects.map((subject) => {
                    const courseCount = resources.items.filter(
                      (item) =>
                        item.subjectId === subject.id &&
                        item.type === 'course',
                    ).length
                    const tdCount = resources.items.filter(
                      (item) =>
                        item.subjectId === subject.id && item.type === 'td',
                    ).length
                    const tpCount = resources.items.filter(
                      (item) =>
                        item.subjectId === subject.id && item.type === 'tp',
                    ).length
                    const examCount = exams.items.filter(
                      (item) => item.subjectId === subject.id,
                    ).length
                    const pdfCount = resources.items.filter(
                      (item) =>
                        item.subjectId === subject.id &&
                        item.fileType === 'PDF',
                    ).length
                    const completion = subjectCompletion(
                      subject.id,
                      tasks.items,
                      decks.items,
                      cards.items,
                    )
                    const chips = [
                      { label: copy.resources.types.course, count: courseCount },
                      { label: copy.resources.types.td, count: tdCount },
                      { label: copy.resources.types.tp, count: tpCount },
                      { label: copy.exams.title, count: examCount },
                      { label: 'PDF', count: pdfCount },
                    ].filter((chip) => chip.count > 0)
                    return (
                      <Link
                        key={subject.id}
                        to={`/cours/${subject.id}`}
                        className="group rounded-2xl border border-campus-navy/10 bg-campus-surface p-4 transition-colors hover:border-campus-blue/40 hover:bg-campus-blue/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-campus-blue/10 text-xs font-extrabold text-campus-blue">
                            {subject.code.slice(0, 2)}
                          </span>
                          <Badge tone="blue">{subject.code}</Badge>
                        </div>
                        <h3 className="mt-3 text-base font-bold leading-snug text-campus-navy">
                          {pick(subject.name, language)}
                        </h3>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {chips.map((chip) => (
                            <span
                              key={chip.label}
                              className="rounded-full bg-campus-white px-2.5 py-1 text-[11px] font-bold text-campus-navy/70"
                            >
                              {chip.label} · {chip.count}
                            </span>
                          ))}
                        </div>
                        {completion ? (
                          <div className="mt-3">
                            <p className="text-xs font-semibold text-campus-navy/55">
                              {copy.courses.completionLabel
                                .replace('{done}', String(completion.done))
                                .replace('{total}', String(completion.total))
                                .replace(
                                  '{percent}',
                                  String(completion.percent),
                                )}
                            </p>
                            <div
                              className="mt-2 h-2 overflow-hidden rounded-full bg-campus-navy/10"
                              role="progressbar"
                              aria-valuenow={completion.percent}
                              aria-valuemin={0}
                              aria-valuemax={100}
                            >
                              <div
                                className="h-full rounded-full bg-campus-teal transition-all"
                                style={{ width: `${completion.percent}%` }}
                              />
                            </div>
                          </div>
                        ) : (
                          <p className="mt-3 text-xs text-campus-navy/45">
                            {copy.courses.noCompletionData}
                          </p>
                        )}
                      </Link>
                    )
                  })}
                </div>
              )}
            </Card>
            <MonthCalendarWidget />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <UpcomingExamsWidget />
            <PomodoroWidget />
            <TasksWidget />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <QuickResourcesWidget />
            <ProgressWidget />
            <ClubsWidget />
            <RecentDiscussionsWidget />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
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
                      {item.title}
                      <span className="mt-0.5 block text-xs font-normal text-campus-navy/50">
                        {formatDate(item.date, language)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </WidgetCard>
            <QuoteWidget />
            <NotesWidget />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <FlashcardsWidget />
            <UpcomingEventsWidget />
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
                {isRealModule('results') ? (
                  <>
                    <Link
                      to="/modules/results"
                      className="font-semibold text-campus-blue"
                    >
                      {gradesCopy[language].title}
                    </Link>
                    {gradesCopy[language].student.ownOnly}
                  </>
                ) : (
                  <>
                    <Badge tone="teal">{real ? connectionCopy[language].realBadge : copy.common.demoBadge}</Badge>
                    {copy.results.workflow.publishedOnlyNote}
                  </>
                )}
              </p>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
