import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { buttonStyles } from '../../components/ui/buttonStyles'
import { Badge } from '../../components/ui/Badge'
import {
  BookOpenIcon,
  FileTextIcon,
  GraduationCapIcon,
} from '../../components/ui/icons'
import { PomodoroRing } from '../../components/demo/PomodoroRing'
import { formatDate, localTodayIso, pick } from '../../features/demo/utils'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import {
  isAuthorBlockedForViewer,
  visiblePostsForUser,
} from '../../features/demo/groups'
import { useDemoIdentity } from '../../features/auth/useDemoIdentity'
import {
  pomodoroDurations,
  usePomodoro,
} from '../../features/demo/usePomodoro'
import {
  mergeCalendarItems,
  upcomingItems,
} from '../../features/demo/calendarUtils'
import type { Club } from '../../features/demo/types'
import { cn } from '../../utils/cn'
import { WidgetCard } from './DashboardWidgets'
import { isRealModule } from '../../features/connection/cutover'
import { listExamPapers } from '../../features/connection/academicService'
import { communityCopy } from '../../features/connection/communityCopy'
import { RecentDiscussionsReal } from '../../features/connection/RealCommunity'
import { RealClubsWidget } from '../../features/connection/RealCampusLife'
import {
  RealCalendarWidget,
  RealFlashcardsWidget,
  RealMonthCalendarWidget,
  RealNotesWidget,
  RealPomodoroWidget,
  RealProgressWidget,
  RealTasksWidget,
  RealUpcomingWidget,
} from '../../features/connection/RealProductivity'

function todayIso(): string {
  return localTodayIso()
}

/**
 * Empty state modelled on the reference dashboard cards: a short
 * message with one action button that opens the module.
 */
function EmptyState({
  message,
  actionLabel,
  to,
}: {
  message: string
  actionLabel: string
  to: string
}) {
  return (
    <div className="flex flex-col items-center py-3 text-center">
      <p className="text-sm text-campus-navy/55">{message}</p>
      <Link
        to={to}
        className={buttonStyles({ variant: 'primary', size: 'sm', className: 'mt-3' })}
      >
        {actionLabel}
      </Link>
    </div>
  )
}

function daysBetween(fromIso: string, toIso: string): number {
  const from = new Date(`${fromIso}T12:00:00`).getTime()
  const to = new Date(`${toIso}T12:00:00`).getTime()
  return Math.round((to - from) / 86_400_000)
}

/**
 * Daily motivation: one demo quote per day, rotating through the
 * translated list by day of year. Demo content only, clearly labelled.
 */
export function QuoteWidget() {
  const { copy } = useDemoCopy()
  const real = isRealModule('auth')
  const [dayIndex] = useState(() => {
    const now = new Date()
    const yearStart = new Date(now.getFullYear(), 0, 0)
    return Math.floor((now.getTime() - yearStart.getTime()) / 86_400_000)
  })
  const quotes = copy.dashboards.dailyQuotes
  const quote =
    quotes.length === 0 ? '' : quotes[dayIndex % quotes.length] ?? ''

  return (
    <WidgetCard title={copy.dashboards.dailyQuote}>
      <p className="text-base font-semibold leading-7 text-campus-navy">
        « {quote} »
      </p>
      {real ? null : (
        <p className="mt-3 text-xs leading-5 text-campus-navy/45">
          {copy.dashboards.dailyQuoteNote}
        </p>
      )}
      <Link
        to="/cours"
        className={buttonStyles({ variant: 'primary', size: 'sm', className: 'mt-4' })}
      >
        {copy.dashboards.startLearning}
      </Link>
    </WidgetCard>
  )
}

/**
 * Upcoming demo events (next 3): manual calendar events, task
 * deadlines and club events, with a relative-day label. The full
 * calendar lives at /modules/calendrier.
 */
function DemoUpcomingEventsWidget() {
  const { language, copy } = useDemoCopy()
  const manualEvents = useDemoCollection('calendarEvents')
  const tasks = useDemoCollection('studyTasks')
  const clubEvents = useDemoCollection('events')
  const [today] = useState(() => todayIso())

  const items = upcomingItems(
    mergeCalendarItems(manualEvents.items, tasks.items, clubEvents.items),
    today,
    3,
  )

  const relativeLabel = (date: string) => {
    const days = daysBetween(today, date)
    if (days <= 0) return copy.calendar.today
    if (days === 1) return copy.calendar.tomorrow
    return copy.calendar.inDays.replace('{days}', String(days))
  }

  return (
    <WidgetCard
      title={copy.dashboards.upcomingEventsWidget}
      to="/modules/calendrier"
      linkLabel={copy.dashboards.viewAll}
    >
      {items.length === 0 ? (
        <EmptyState
          message={copy.dashboards.noEvents}
          actionLabel={copy.calendar.add}
          to="/modules/calendrier"
        />
      ) : (
      <ul className="space-y-2">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex items-center justify-between gap-3 rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
          >
            <span className="min-w-0 flex-1 truncate font-semibold text-campus-navy">
              {pick(item.title, language)}
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <Badge tone={item.kind === 'exam' ? 'accent' : 'blue'}>
                {copy.calendar.kinds[item.kind]}
              </Badge>
              <span className="text-xs font-semibold text-campus-navy/55">
                {relativeLabel(item.date)} · {formatDate(item.date, language)}
              </span>
            </span>
          </li>
        ))}
      </ul>
      )}
    </WidgetCard>
  )
}

/**
 * Compact Pomodoro widget (Lot 6): the same shared, persisted timer
 * state as the Study Planner page (features/demo/usePomodoro.ts) —
 * starting it here and opening the planner shows the same countdown,
 * phase and selected task. A completed focus phase is recorded by
 * the store against the explicitly selected task, or unattributed
 * (taskId null); never dropped, never misattributed (D5).
 */
function DemoPomodoroWidget() {
  const { copy } = useDemoCopy()
  const tasks = useDemoCollection('studyTasks')
  const sessions = useDemoCollection('studySessions')
  const [today] = useState(() => todayIso())
  // Lot 6: shared persisted timer — identical state on the dashboard
  // and in the Study Planner; the store records the session on focus
  // completion (selected task or unattributed, D5).
  const pomodoro = usePomodoro()
  const {
    phase,
    phaseDuration,
    timerSeconds,
    timerRunning,
    timerStarted,
    timerDone,
    lastCompleted,
    focusInCycle,
    changeDuration,
    resetTimer,
    skipPhase,
    toggleTimer,
  } = pomodoro

  const sessionsToday = sessions.items.filter(
    (session) => session.kind === 'pomodoro' && session.date === today,
  ).length

  return (
    <WidgetCard
      title={copy.dashboards.pomodoroWidget}
      to="/modules/planner"
      linkLabel={copy.dashboards.viewAll}
    >
      <div className="flex flex-col items-center">
        <Badge tone={phase === 'focus' ? 'teal' : 'blue'}>
          {copy.planner.phases[phase]}
        </Badge>
        <div className="mt-3">
          <PomodoroRing
            seconds={timerSeconds}
            totalSeconds={phaseDuration * 60}
          />
        </div>
        <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
          {Array.from({ length: 4 }, (_, index) => (
            <span
              key={index}
              className={
                index < focusInCycle
                  ? 'size-2.5 rounded-full bg-campus-teal'
                  : 'size-2.5 rounded-full bg-campus-navy/15'
              }
            />
          ))}
        </div>
        <p className="mt-1.5 text-xs font-semibold text-campus-navy/55">
          {copy.planner.cycleLabel.replace('{done}', String(focusInCycle))}
          {' · '}
          {copy.dashboards.sessionsToday.replace(
            '{count}',
            String(sessionsToday),
          )}
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {pomodoroDurations.map((minutes) => (
            <button
              key={minutes}
              type="button"
              onClick={() => changeDuration(minutes)}
              aria-pressed={pomodoro.focusMinutes === minutes}
              className={
                pomodoro.focusMinutes === minutes
                  ? 'rounded-full bg-campus-navy px-3 py-1.5 text-xs font-bold text-white'
                  : 'rounded-full border border-campus-navy/15 bg-campus-white px-3 py-1.5 text-xs font-semibold text-campus-navy/70 hover:bg-campus-navy/5'
              }
            >
              {copy.planner.durations[String(minutes) as '15' | '25' | '50']}
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Button size="sm" onClick={toggleTimer}>
            {timerRunning
              ? copy.planner.pause
              : timerStarted
                ? copy.planner.resume
                : copy.planner.start}
          </Button>
          <Button size="sm" variant="outline" onClick={resetTimer}>
            {copy.planner.reset}
          </Button>
          <Button size="sm" variant="ghost" onClick={skipPhase}>
            {copy.planner.skipPhase}
          </Button>
        </div>
        <div className="mt-3 w-full">
          <label
            htmlFor="widget-timer-task"
            className="block text-xs font-bold text-campus-navy/60"
          >
            {copy.planner.timerTask}
          </label>
          <select
            id="widget-timer-task"
            value={pomodoro.taskId}
            onChange={(event) => pomodoro.setTaskId(event.target.value)}
            className="mt-1.5 w-full min-w-0 rounded-xl border border-campus-navy/15 bg-campus-white px-3 py-2 text-sm text-campus-navy shadow-sm outline-none focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
          >
            <option value="">{copy.common.none}</option>
            {tasks.items.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </div>
        {timerDone ? (
          <p
            role="status"
            className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800"
          >
            {lastCompleted === 'focus'
              ? copy.planner.timerDone
              : copy.planner.breakDone}
          </p>
        ) : null}
      </div>
    </WidgetCard>
  )
}

function DemoTasksWidget() {
  const { language, copy } = useDemoCopy()
  const tasks = useDemoCollection('studyTasks')
  const subjects = useDemoCollection('subjects')

  const subjectName = (id: string) => {
    const item = subjects.items.find((entry) => entry.id === id)
    return item ? pick(item.name, language) : copy.common.notSpecified
  }
  // Next tasks first (undone, by due date), then the most recently due
  // done tasks — so the checkbox can both mark done AND unmark (D11).
  // Previously the list showed undone tasks only, with a hardcoded
  // checked={false} that could never display or reverse a done state.
  const byDueDate = (a: { dueDate: string }, b: { dueDate: string }) =>
    a.dueDate.localeCompare(b.dueDate)
  const shown = [
    ...tasks.items.filter((task) => !task.done).sort(byDueDate),
    ...tasks.items.filter((task) => task.done).sort(byDueDate),
  ].slice(0, 4)

  return (
    <WidgetCard
      title={copy.dashboards.tasksWidget}
      to="/modules/planner"
      linkLabel={copy.dashboards.viewAll}
    >
      {shown.length === 0 ? (
        <EmptyState
          message={copy.dashboards.noTasks}
          actionLabel={copy.planner.add}
          to="/modules/planner"
        />
      ) : (
        <ul className="space-y-2">
        {shown.map((task) => (
          <li
            key={task.id}
            className="rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
          >
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={task.done}
                aria-label={
                  task.done ? copy.planner.markUndone : copy.planner.markDone
                }
                onChange={() =>
                  void tasks.update(task.id, { done: !task.done })
                }
                className="mt-0.5 size-4 shrink-0 accent-campus-teal"
              />
              <span
                className={
                  task.done
                    ? 'min-w-0 flex-1 font-semibold leading-5 text-campus-navy/45 line-through'
                    : 'min-w-0 flex-1 font-semibold leading-5 text-campus-navy'
                }
              >
                {task.title}
              </span>
            </div>
            <p className="mt-1 ps-7 text-xs font-semibold text-campus-navy/55">
              {subjectName(task.subjectId)} ·{' '}
              {formatDate(task.dueDate, language)}
            </p>
          </li>
        ))}
        </ul>
      )}
    </WidgetCard>
  )
}

function DemoNotesWidget() {
  const { language, copy } = useDemoCopy()
  const notes = useDemoCollection('studyNotes')
  const subjects = useDemoCollection('subjects')

  const subjectName = (id?: string) => {
    if (!id) return copy.notes.noSubject
    const item = subjects.items.find((entry) => entry.id === id)
    return item ? pick(item.name, language) : copy.common.notSpecified
  }
  const recent = [...notes.items]
    .sort(
      (a, b) =>
        Number(b.pinned ?? false) - Number(a.pinned ?? false) ||
        b.updatedAt.localeCompare(a.updatedAt),
    )
    .slice(0, 3)

  return (
    <WidgetCard
      title={copy.dashboards.notesWidget}
      to="/modules/notes"
      linkLabel={copy.dashboards.viewAll}
    >
      {recent.length === 0 ? (
        <EmptyState
          message={copy.dashboards.noNotes}
          actionLabel={copy.notes.add}
          to="/modules/notes"
        />
      ) : (
      <ul className="space-y-2">
        {recent.map((note) => (
          <li key={note.id}>
            <Link
              to="/modules/notes"
              className="block rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm font-semibold text-campus-navy hover:bg-campus-blue/5"
            >
              {note.title}
              {note.pinned ? (
                <span className="ms-2">
                  <Badge tone="accent">{copy.notes.pinned}</Badge>
                </span>
              ) : null}
              <span className="mt-0.5 block text-xs font-normal text-campus-navy/50">
                {subjectName(note.subjectId)} ·{' '}
                {formatDate(note.updatedAt, language)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      )}
    </WidgetCard>
  )
}

function DemoFlashcardsWidget() {
  const { copy } = useDemoCopy()
  const decks = useDemoCollection('flashcardDecks')
  const cards = useDemoCollection('flashcards')

  const total = cards.items.length
  const known = cards.items.filter((card) => card.known).length
  const reviews = cards.items.reduce(
    (sum, card) => sum + (card.reviews ?? 0),
    0,
  )

  return (
    <WidgetCard
      title={copy.dashboards.flashcardsWidget}
      to="/modules/flashcards"
      linkLabel={copy.dashboards.viewAll}
    >
      {decks.items.length === 0 ? (
        <EmptyState
          message={copy.dashboards.noDecks}
          actionLabel={copy.flashcards.addDeck}
          to="/modules/flashcards"
        />
      ) : (
      <>
      <p className="text-sm text-campus-navy/65">
        {copy.dashboards.decksCount.replace('{count}', String(decks.items.length))}
        {' · '}
        {copy.dashboards.knownCards
          .replace('{known}', String(known))
          .replace('{total}', String(total))}
        {' · '}
        {copy.flashcards.reviewsLabel.replace('{count}', String(reviews))}
      </p>
      <div
        className="mt-3 h-2.5 overflow-hidden rounded-full bg-campus-navy/10"
        role="progressbar"
        aria-valuenow={total === 0 ? 0 : Math.round((known / total) * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-campus-teal transition-all"
          style={{
            width: `${total === 0 ? 0 : Math.round((known / total) * 100)}%`,
          }}
        />
      </div>
      <ul className="mt-3 space-y-2">
        {decks.items.slice(0, 3).map((deck) => {
          const deckCards = cards.items.filter((card) => card.deckId === deck.id)
          const deckKnown = deckCards.filter((card) => card.known).length
          return (
            <li
              key={deck.id}
              className="flex items-center justify-between gap-3 rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
            >
              <span className="min-w-0 truncate font-semibold text-campus-navy">
                {deck.title}
              </span>
              <span className="shrink-0 text-xs font-semibold text-campus-navy/55">
                {copy.flashcards.progressLabel
                  .replace('{known}', String(deckKnown))
                  .replace('{total}', String(deckCards.length))}
              </span>
            </li>
          )
        })}
      </ul>
      </>
      )}
    </WidgetCard>
  )
}

function DemoCalendarWidget() {
  const { language, copy } = useDemoCopy()
  const manualEvents = useDemoCollection('calendarEvents')
  const tasks = useDemoCollection('studyTasks')
  const clubEvents = useDemoCollection('events')

  const items = upcomingItems(
    mergeCalendarItems(manualEvents.items, tasks.items, clubEvents.items),
    todayIso(),
    5,
  )

  return (
    <WidgetCard
      title={copy.dashboards.calendarWidget}
      to="/modules/calendrier"
      linkLabel={copy.dashboards.viewAll}
    >
      {items.length === 0 ? (
        <EmptyState
          message={copy.dashboards.noEvents}
          actionLabel={copy.calendar.add}
          to="/modules/calendrier"
        />
      ) : (
      <ul className="space-y-2">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex items-center justify-between gap-3 rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
          >
            <span className="min-w-0 flex-1 truncate font-semibold text-campus-navy">
              {pick(item.title, language)}
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <Badge tone={item.kind === 'exam' ? 'accent' : 'blue'}>
                {copy.calendar.kinds[item.kind]}
              </Badge>
              <span className="text-xs font-semibold text-campus-navy/55">
                {formatDate(item.date, language)}
              </span>
            </span>
          </li>
        ))}
      </ul>
      )}
      <p className="mt-3 text-xs leading-5 text-campus-navy/45">
        {copy.calendar.demoNote}
      </p>
    </WidgetCard>
  )
}

function DemoProgressWidget() {
  const { copy } = useDemoCopy()
  const tasks = useDemoCollection('studyTasks')
  const sessions = useDemoCollection('studySessions')
  const cards = useDemoCollection('flashcards')
  const notes = useDemoCollection('studyNotes')

  // Lot 6: indicators separated and labelled by source — no ambiguous
  // composite percentage mixing tasks, minutes and cards.
  const doneCount = tasks.items.filter((item) => item.done).length
  const totalCount = tasks.items.length
  const progressPercent =
    totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100)
  const totalMinutes = sessions.items.reduce(
    (sum, session) => sum + session.minutes,
    0,
  )
  const knownCards = cards.items.filter((card) => card.known).length
  const cardReviews = cards.items.reduce(
    (sum, card) => sum + (card.reviews ?? 0),
    0,
  )

  return (
    <WidgetCard
      title={copy.dashboards.progressWidget}
      to="/modules/planner"
      linkLabel={copy.dashboards.viewAll}
    >
      <ul className="space-y-1.5 text-sm text-campus-navy/70">
        <li>
          {copy.dashboards.progressTasks
            .replace('{done}', String(doneCount))
            .replace('{total}', String(totalCount))}
        </li>
        <li>
          {copy.dashboards.progressSessions
            .replace('{count}', String(sessions.items.length))
            .replace('{minutes}', String(totalMinutes))}
        </li>
        <li>
          {copy.dashboards.progressFlashcards
            .replace('{known}', String(knownCards))
            .replace('{total}', String(cards.items.length))
            .replace('{reviews}', String(cardReviews))}
        </li>
        <li>
          {copy.dashboards.progressNotes.replace(
            '{count}',
            String(notes.items.length),
          )}
        </li>
      </ul>
      <div
        className="mt-3 h-2.5 overflow-hidden rounded-full bg-campus-navy/10"
        role="progressbar"
        aria-label={copy.dashboards.progressTasks
          .replace('{done}', String(doneCount))
          .replace('{total}', String(totalCount))}
        aria-valuenow={progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-campus-teal transition-all"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
      <p className="mt-3 text-xs leading-5 text-campus-navy/45">
        {copy.dashboards.progressDefinition}
      </p>
      {totalCount > 0 && doneCount === totalCount ? (
        <p className="mt-3 text-sm font-semibold text-emerald-700">
          {copy.planner.allDone}
        </p>
      ) : null}
    </WidgetCard>
  )
}

/**
 * Compact month grid for the student dashboard (target layout): the
 * current month with today highlighted and a dot on days that have a
 * demo calendar item. Previous/next switch the displayed month; the
 * full calendar lives at /modules/calendrier.
 */
function DemoMonthCalendarWidget() {
  const { language, copy } = useDemoCopy()
  const manualEvents = useDemoCollection('calendarEvents')
  const tasks = useDemoCollection('studyTasks')
  const clubEvents = useDemoCollection('events')
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const today = todayIso()

  const items = mergeCalendarItems(
    manualEvents.items,
    tasks.items,
    clubEvents.items,
  )
  const daysWithItems = new Set(items.map((item) => item.date))

  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
  const mondayOffset = (first.getDay() + 6) % 7
  const gridStart = new Date(first)
  gridStart.setDate(first.getDate() - mondayOffset)
  const cells = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart)
    date.setDate(gridStart.getDate() + index)
    return date
  })
  const toIso = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  const monthLabel = new Intl.DateTimeFormat(
    language === 'ar' ? 'ar' : 'fr',
    { month: 'long', year: 'numeric' },
  ).format(cursor)
  const weekdayShort = (date: Date) =>
    new Intl.DateTimeFormat(language === 'ar' ? 'ar' : 'fr', {
      weekday: 'short',
    }).format(date)

  return (
    <WidgetCard
      title={copy.dashboards.myCalendar}
      to="/modules/calendrier"
      linkLabel={copy.dashboards.viewAll}
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() =>
            setCursor(
              (value) =>
                new Date(value.getFullYear(), value.getMonth() - 1, 1),
            )
          }
          aria-label={copy.calendar.previous}
          className="flex size-8 shrink-0 items-center justify-center rounded-full border border-campus-navy/15 text-sm font-bold text-campus-navy transition-colors hover:bg-campus-navy/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
        >
          ←
        </button>
        <span className="min-w-0 truncate text-sm font-bold capitalize text-campus-navy">
          {monthLabel}
        </span>
        <button
          type="button"
          onClick={() =>
            setCursor(
              (value) =>
                new Date(value.getFullYear(), value.getMonth() + 1, 1),
            )
          }
          aria-label={copy.calendar.next}
          className="flex size-8 shrink-0 items-center justify-center rounded-full border border-campus-navy/15 text-sm font-bold text-campus-navy transition-colors hover:bg-campus-navy/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
        >
          →
        </button>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] font-bold uppercase text-campus-navy/45">
        {Array.from({ length: 7 }, (_, index) => {
          const date = new Date(gridStart)
          date.setDate(gridStart.getDate() + index)
          return (
            <span key={index} className="py-1">
              {weekdayShort(date)}
            </span>
          )
        })}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1 text-center">
        {cells.map((date) => {
          const iso = toIso(date)
          const inMonth = date.getMonth() === cursor.getMonth()
          const isToday = iso === today
          return (
            <span
              key={iso}
              className={cn(
                'flex min-h-9 flex-col items-center justify-center rounded-lg py-1 text-xs font-bold',
                isToday
                  ? 'bg-campus-blue text-white'
                  : 'text-campus-navy',
                !inMonth && 'opacity-40',
              )}
            >
              {date.getDate()}
              <span
                className={cn(
                  'mt-0.5 size-1.5 rounded-full',
                  daysWithItems.has(iso)
                    ? isToday
                      ? 'bg-white'
                      : 'bg-campus-teal'
                    : 'bg-transparent',
                )}
              />
            </span>
          )
        })}
      </div>
    </WidgetCard>
  )
}

/**
 * Next demo exams (kind 'exam' calendar items, from today onward),
 * with a relative-day label. Exam papers themselves carry no date in
 * the demo model; the dates come from the demo calendar.
 */
function DemoUpcomingExamsWidget() {
  const { language, copy } = useDemoCopy()
  const manualEvents = useDemoCollection('calendarEvents')
  const tasks = useDemoCollection('studyTasks')
  const clubEvents = useDemoCollection('events')
  const [today] = useState(() => todayIso())

  const exams = upcomingItems(
    mergeCalendarItems(
      manualEvents.items,
      tasks.items,
      clubEvents.items,
    ).filter((item) => item.kind === 'exam'),
    today,
    3,
  )

  const relativeLabel = (date: string) => {
    const days = daysBetween(today, date)
    if (days <= 0) return copy.calendar.today
    if (days === 1) return copy.calendar.tomorrow
    return copy.calendar.inDays.replace('{days}', String(days))
  }

  return (
    <WidgetCard
      title={copy.dashboards.upcomingExams}
      to="/modules/calendrier"
      linkLabel={copy.dashboards.viewAll}
    >
      {exams.length === 0 ? (
        <EmptyState
          message={copy.dashboards.noExams}
          actionLabel={copy.calendar.add}
          to="/modules/calendrier"
        />
      ) : (
        <ul className="space-y-2">
          {exams.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
            >
              <span className="min-w-0 flex-1 truncate font-semibold text-campus-navy">
                {pick(item.title, language)}
              </span>
              <span className="shrink-0 text-xs font-semibold text-campus-navy/55">
                {relativeLabel(item.date)} · {formatDate(item.date, language)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  )
}

/** Lot H: real upcoming exams = published exam papers with a future exam_date. */
function RealUpcomingExamsWidget() {
  const { language, copy } = useDemoCopy()
  const [exams, setExams] = useState<
    { id: string; title: string; date: string }[]
  >([])
  useEffect(() => {
    let cancelled = false
    void listExamPapers().then((result) => {
      if (cancelled) return
      const today = localTodayIso()
      setExams(
        (result.data ?? [])
          .filter(
            (paper) =>
              paper.status === 'published' &&
              paper.exam_date !== null &&
              paper.exam_date >= today,
          )
          .sort((a, b) => (a.exam_date ?? '').localeCompare(b.exam_date ?? ''))
          .slice(0, 3)
          .map((paper) => ({
            id: paper.id,
            title: language === 'ar' ? paper.title_ar : paper.title_fr,
            date: paper.exam_date as string,
          })),
      )
    })
    return () => {
      cancelled = true
    }
  }, [language])
  return (
    <WidgetCard
      title={copy.dashboards.upcomingExams}
      to="/modules/exams"
      linkLabel={copy.dashboards.viewAll}
    >
      {exams.length === 0 ? (
        <EmptyState
          message={copy.dashboards.noExams}
          actionLabel={copy.exams.title}
          to="/modules/exams"
        />
      ) : (
        <ul className="space-y-2">
          {exams.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
            >
              <span className="min-w-0 flex-1 truncate font-semibold text-campus-navy">
                {item.title}
              </span>
              <span className="shrink-0 text-xs font-semibold text-campus-navy/55">
                {formatDate(item.date, language)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  )
}

export function UpcomingExamsWidget() {
  if (isRealModule('exams')) return <RealUpcomingExamsWidget />
  return <DemoUpcomingExamsWidget />
}

/**
 * Quick resource tiles (target layout): notes, flashcards and PDF
 * resources, each a real link to its module. The former fourth tile,
 * "Vidéos", was removed (D12): it linked to /cours, the resources
 * list, while no video section exists — the only seeded "videos" were
 * dead example.invalid links (D2).
 */
export function QuickResourcesWidget() {
  const { copy } = useDemoCopy()
  const tiles = [
    {
      to: '/modules/notes',
      label: copy.notes.title,
      Icon: FileTextIcon,
      tone: 'bg-campus-blue/10 text-campus-blue',
    },
    {
      to: '/modules/flashcards',
      label: copy.flashcards.title,
      Icon: GraduationCapIcon,
      tone: 'bg-campus-teal/10 text-campus-teal',
    },
    {
      to: '/modules/resources',
      label: copy.resources.title,
      Icon: BookOpenIcon,
      tone: 'bg-campus-navy/10 text-campus-navy',
    },
  ]
  return (
    <WidgetCard title={copy.dashboards.quickResources}>
      <div className="grid grid-cols-2 gap-3">
        {tiles.map(({ to, label, Icon, tone }) => (
          <Link
            key={to}
            to={to}
            className="flex min-w-0 flex-col items-center gap-2 rounded-2xl border border-campus-navy/10 bg-campus-surface px-3 py-4 text-center transition-colors hover:border-campus-blue/40 hover:bg-campus-blue/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
          >
            <span
              className={cn(
                'flex size-10 items-center justify-center rounded-full',
                tone,
              )}
            >
              <Icon className="size-5" />
            </span>
            <span className="text-xs font-bold leading-4 text-campus-navy">
              {label}
            </span>
          </Link>
        ))}
      </div>
    </WidgetCard>
  )
}

/**
 * Clubs on the dashboard (target layout): the first two demo clubs
 * with their member count and the same join/leave toggle as the Clubs
 * module (updates the local demo store).
 */
function DemoClubsWidget() {
  const { language, copy } = useDemoCopy()
  const clubs = useDemoCollection('clubs')
  const items = clubs.items.slice(0, 2)

  const toggleJoin = (item: Club) =>
    void clubs.update(item.id, {
      joined: !item.joined,
      members: Math.max(0, item.members + (item.joined ? -1 : 1)),
    })

  return (
    <WidgetCard
      title={copy.dashboards.clubsWidget}
      to="/modules/clubs"
      linkLabel={copy.dashboards.viewAll}
      empty={copy.dashboards.noClubs}
      isEmpty={items.length === 0}
    >
      <ul className="space-y-3">
        {items.map((item) => (
          <li
            key={item.id}
            className="rounded-xl bg-campus-surface px-3.5 py-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-campus-navy">
                  {pick(item.name, language)}
                </p>
                <p className="mt-0.5 text-xs text-campus-navy/55">
                  {copy.clubs.categories[item.category]} ·{' '}
                  {copy.clubs.fields.members} : {item.members}
                </p>
              </div>
              <Button
                size="sm"
                variant={item.joined ? 'outline' : 'secondary'}
                onClick={() => toggleJoin(item)}
              >
                {item.joined
                  ? copy.clubs.fields.leave
                  : copy.clubs.fields.join}
              </Button>
            </div>
            {item.joined ? (
              <p className="mt-2">
                <Badge tone="teal">{copy.clubs.fields.joined}</Badge>
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </WidgetCard>
  )
}

/**
 * Lot 2 (L2.6) — recent discussions on the dashboards. The 3 latest
 * visible posts (hidden/removed posts never leak here), with an honest
 * empty state. No content is invented: the widget only lists what the
 * local demo store holds.
 *
 * Lot 3 (L3.1): posts of restricted groups the user is not a member
 * of never leak here either — same `visiblePostsForUser` guard as
 * the community feed and the sidebar badge.
 * L3.5/L3.6: removed posts are excluded here too (the placeholder
 * lives in Community/Group/Profile/Favourites; a title widget must
 * not keep showing a removed title), and posts by authors the
 * viewer blocked are invisible to the viewer.
 */
function DemoRecentDiscussionsWidget() {
  const { language, copy } = useDemoCopy()
  const { sessionProfileId } = useDemoIdentity()
  const posts = useDemoCollection('communityPosts')
  const groups = useDemoCollection('communityGroups')
  const memberships = useDemoCollection('groupMemberships')
  const blocks = useDemoCollection('userBlocks')
  const items = visiblePostsForUser(
    posts.items,
    groups.items,
    memberships.items,
    sessionProfileId,
  )
    .filter((post) => post.status === undefined || post.status === 'visible')
    .filter(
      (post) =>
        !isAuthorBlockedForViewer(blocks.items, sessionProfileId, post.authorId),
    )
    .sort((a, b) => {
      if ((b.pinned ?? false) !== (a.pinned ?? false))
        return Number(b.pinned ?? false) - Number(a.pinned ?? false)
      return b.createdAt.localeCompare(a.createdAt)
    })
    .slice(0, 3)

  return (
    <WidgetCard
      title={copy.community.widgetTitle}
      to="/modules/community"
      linkLabel={copy.community.widgetOpen}
      empty={copy.community.widgetEmpty}
      isEmpty={items.length === 0}
    >
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              to={`/modules/community?post=${item.id}`}
              className="block rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm font-semibold text-campus-navy hover:bg-campus-blue/5"
            >
              {item.pinned ? `📌 ${item.title}` : item.title}
              <span className="mt-0.5 block text-xs font-normal text-campus-navy/50">
                {item.anonymous
                  ? copy.community.anonymousLabel
                  : item.author}{' '}
                · {formatDate(item.createdAt.slice(0, 10), language)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </WidgetCard>
  )
}

export function RecentDiscussionsWidget() {
  const { language } = useDemoCopy()
  // Lot D cut-over: in real mode the widget lists real Community
  // posts visible to the account (RLS), never the demo store.
  if (isRealModule('community')) {
    const realCopy = communityCopy[language]
    return (
      <WidgetCard
        title={realCopy.widgetTitle}
        to="/modules/community"
        linkLabel={realCopy.widgetOpen}
        empty={realCopy.widgetEmpty}
        isEmpty={false}
      >
        <RecentDiscussionsReal />
      </WidgetCard>
    )
  }
  return <DemoRecentDiscussionsWidget />
}

export function UpcomingEventsWidget() {
  // Lot F: real mode shows the signed-in user's own productivity
  // (SQL 16, owner-only); Demo Mode keeps the labelled demo widget.
  if (isRealModule('productivity')) return <RealUpcomingWidget />
  return <DemoUpcomingEventsWidget />
}

export function PomodoroWidget() {
  // Lot F: real mode shows the signed-in user's own productivity
  // (SQL 16, owner-only); Demo Mode keeps the labelled demo widget.
  if (isRealModule('productivity')) return <RealPomodoroWidget />
  return <DemoPomodoroWidget />
}

export function TasksWidget() {
  // Lot F: real mode shows the signed-in user's own productivity
  // (SQL 16, owner-only); Demo Mode keeps the labelled demo widget.
  if (isRealModule('productivity')) return <RealTasksWidget />
  return <DemoTasksWidget />
}

export function NotesWidget() {
  // Lot F: real mode shows the signed-in user's own productivity
  // (SQL 16, owner-only); Demo Mode keeps the labelled demo widget.
  if (isRealModule('productivity')) return <RealNotesWidget />
  return <DemoNotesWidget />
}

export function FlashcardsWidget() {
  // Lot F: real mode shows the signed-in user's own productivity
  // (SQL 16, owner-only); Demo Mode keeps the labelled demo widget.
  if (isRealModule('productivity')) return <RealFlashcardsWidget />
  return <DemoFlashcardsWidget />
}

export function CalendarWidget() {
  // Lot F: real mode shows the signed-in user's own productivity
  // (SQL 16, owner-only); Demo Mode keeps the labelled demo widget.
  if (isRealModule('productivity')) return <RealCalendarWidget />
  return <DemoCalendarWidget />
}

export function ProgressWidget() {
  // Lot F: real mode shows the signed-in user's own productivity
  // (SQL 16, owner-only); Demo Mode keeps the labelled demo widget.
  if (isRealModule('productivity')) return <RealProgressWidget />
  return <DemoProgressWidget />
}

export function MonthCalendarWidget() {
  // Lot F: real mode shows the signed-in user's own productivity
  // (SQL 16, owner-only); Demo Mode keeps the labelled demo widget.
  if (isRealModule('productivity')) return <RealMonthCalendarWidget />
  return <DemoMonthCalendarWidget />
}

export function ClubsWidget() {
  // Lot G: real mode shows the member's real clubs + upcoming club
  // events (SQL 17); Demo Mode keeps the labelled demo widget.
  if (isRealModule('clubs')) return <RealClubsWidget />
  return <DemoClubsWidget />
}
