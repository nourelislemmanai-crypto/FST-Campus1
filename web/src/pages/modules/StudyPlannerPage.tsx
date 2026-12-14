import { useState } from 'react'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import { CheckboxField, SelectField } from '../../components/demo/Fields'
import { DemoFilterSelect, DemoToolbar } from '../../components/demo/DemoToolbar'
import { DemoPage } from '../../components/demo/DemoPage'
import { ConfirmDialog } from '../../components/demo/ConfirmDialog'
import { Modal } from '../../components/demo/Modal'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { PomodoroRing } from '../../components/demo/PomodoroRing'
import {
  createId,
  formatDate,
  isoDaysUntil,
  localTodayIso,
  pick,
} from '../../features/demo/utils'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import {
  pomodoroDurations,
  usePomodoro,
  type PomodoroPhase,
} from '../../features/demo/usePomodoro'
import type { StudyPriority, StudyTask } from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'
import { isRealModule } from '../../features/connection/cutover'
import { productivityCopy } from '../../features/connection/productivityCopy'
import { RealPlanner } from '../../features/connection/RealProductivity'
import { RealPage } from '../../features/connection/RealPage'

interface TaskDraft {
  title: string
  subjectId: string
  dueDate: string
  priority: StudyPriority
  done: boolean
}

const emptyDraft = (): TaskDraft => ({
  title: '',
  subjectId: '',
  dueDate: localTodayIso(),
  priority: 'medium',
  done: false,
})

type DueFilter = 'all' | 'today' | 'overdue' | 'upcoming'

function DemoStudyPlannerPage() {
  const { language, copy } = useDemoCopy()
  const tasks = useDemoCollection('studyTasks')
  const subjects = useDemoCollection('subjects')
  const sessions = useDemoCollection('studySessions')
  const cards = useDemoCollection('flashcards')
  const notes = useDemoCollection('studyNotes')

  const [search, setSearch] = useState('')
  const [subjectId, setSubjectId] = useState('all')
  const [status, setStatus] = useState<'all' | 'todo' | 'done'>('all')
  const [dueFilter, setDueFilter] = useState<DueFilter>('all')
  const [priorityFilter, setPriorityFilter] = useState<'all' | StudyPriority>(
    'all',
  )
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<StudyTask | null>(null)
  const [draft, setDraft] = useState<TaskDraft>(emptyDraft)
  const [formError, setFormError] = useState('')
  const [deleting, setDeleting] = useState<StudyTask | null>(null)
  const [saved, setSaved] = useState(false)

  // Lot 6: shared, persisted Pomodoro state (features/demo/
  // usePomodoro.ts) — same timer on the dashboard and here, focus /
  // break cycle, session recorded by the store on focus completion
  // against the explicitly selected task or unattributed (D5).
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

  usePageTitle(copy.planner.title)

  const subjectName = (id: string) => {
    const item = subjects.items.find((entry) => entry.id === id)
    return item ? pick(item.name, language) : copy.common.notSpecified
  }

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
  const today = localTodayIso()

  const query = search.trim().toLowerCase()
  const filtered = tasks.items
    .filter((item) => {
      if (subjectId !== 'all' && item.subjectId !== subjectId) return false
      if (status === 'todo' && item.done) return false
      if (status === 'done' && !item.done) return false
      if (priorityFilter !== 'all' && item.priority !== priorityFilter)
        return false
      if (dueFilter !== 'all') {
        const days = isoDaysUntil(item.dueDate, today)
        if (dueFilter === 'today' && days !== 0) return false
        if (dueFilter === 'overdue' && !(days < 0 && !item.done)) return false
        if (dueFilter === 'upcoming' && !(days > 0 && !item.done))
          return false
      }
      if (!query) return true
      return [item.title, subjectName(item.subjectId)]
        .join(' ')
        .toLowerCase()
        .includes(query)
    })
    .sort((left, right) => left.dueDate.localeCompare(right.dueDate))

  const upcoming = tasks.items
    .filter((item) => !item.done)
    .sort((left, right) => left.dueDate.localeCompare(right.dueDate))
    .slice(0, 5)

  const openCreate = () => {
    setEditing(null)
    setDraft({ ...emptyDraft(), subjectId: subjects.items[0]?.id ?? '' })
    setFormError('')
    setEditorOpen(true)
  }

  const openEdit = (item: StudyTask) => {
    setEditing(item)
    setDraft({
      title: item.title,
      subjectId: item.subjectId,
      dueDate: item.dueDate,
      priority: item.priority,
      done: item.done,
    })
    setFormError('')
    setEditorOpen(true)
  }

  const handleSave = async () => {
    if (!draft.title.trim() || !draft.subjectId || !draft.dueDate) {
      setFormError(copy.common.required)
      return
    }
    const payload = {
      title: draft.title.trim(),
      subjectId: draft.subjectId,
      dueDate: draft.dueDate,
      priority: draft.priority,
      done: draft.done,
    }
    if (editing) await tasks.update(editing.id, payload)
    else
      await tasks.create({
        id: createId('task'),
        ...payload,
        createdAt: localTodayIso(),
      })
    setEditorOpen(false)
    setSaved(true)
  }

  const toggleDone = (item: StudyTask) => {
    void tasks.update(item.id, { done: !item.done })
    setSaved(true)
  }

  const loading =
    tasks.loading ||
    subjects.loading ||
    sessions.loading ||
    cards.loading ||
    notes.loading
  const error =
    tasks.error || subjects.error || sessions.error || cards.error || notes.error
  const reload = () => {
    tasks.reload()
    subjects.reload()
    sessions.reload()
    cards.reload()
    notes.reload()
  }

  const deadlineLabel = (item: StudyTask) => {
    const days = isoDaysUntil(item.dueDate, today)
    if (days < 0)
      return copy.planner.overdueDays.replace('{days}', String(-days))
    if (days === 0) return copy.planner.dueToday
    return copy.planner.dueInDays.replace('{days}', String(days))
  }

  return (
    <DemoPage
      title={copy.planner.title}
      description={copy.planner.description}
      actions={<Button onClick={openCreate}>{copy.planner.add}</Button>}
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="min-w-0 p-5">
          <h2 className="text-base font-bold text-campus-navy">
            {copy.planner.progress}
          </h2>
          <p className="mt-1 text-xs leading-5 text-campus-navy/55">
            {copy.dashboards.progressDefinition}
          </p>
          <ul className="mt-3 space-y-1.5 text-sm text-campus-navy/70">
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
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-campus-teal transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          {totalCount > 0 && doneCount === totalCount ? (
            <p className="mt-3 text-sm font-semibold text-emerald-700">
              {copy.planner.allDone}
            </p>
          ) : null}
          <h3 className="mt-5 text-sm font-bold text-campus-navy">
            {copy.planner.upcoming}
          </h3>
          {upcoming.length === 0 ? (
            <p className="mt-2 text-sm text-campus-navy/55">
              {copy.planner.noUpcoming}
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {upcoming.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-campus-navy/10 bg-campus-surface/60 px-3 py-2 text-sm"
                >
                  <span className="min-w-0 truncate font-medium text-campus-navy">
                    {item.title}
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-campus-navy/55">
                    {formatDate(item.dueDate, language)} ·{' '}
                    {deadlineLabel(item)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="min-w-0 p-5">
          <h2 className="text-base font-bold text-campus-navy">
            {copy.planner.timerTitle}
          </h2>
          <p className="mt-1 text-xs leading-5 text-campus-navy/55">
            {copy.planner.timerHint}
          </p>
          <div className="mt-4 flex flex-col items-center">
            <Badge tone={phase === 'focus' ? 'teal' : 'blue'}>
              {copy.planner.phases[phase]}
            </Badge>
            <div className="mt-3">
              <PomodoroRing
                seconds={timerSeconds}
                totalSeconds={phaseDuration * 60}
              />
            </div>
            <p className="mt-2 text-xs font-semibold text-campus-navy/55">
              {copy.planner.cycleLabel.replace('{done}', String(focusInCycle))}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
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
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Button onClick={toggleTimer}>
                {timerRunning
                  ? copy.planner.pause
                  : timerStarted
                    ? copy.planner.resume
                    : copy.planner.start}
              </Button>
              <Button variant="outline" onClick={resetTimer}>
                {copy.planner.reset}
              </Button>
              <Button variant="ghost" onClick={skipPhase}>
                {copy.planner.skipPhase}
              </Button>
            </div>
            <div className="mt-4 grid w-full grid-cols-3 gap-2">
              {(
                [
                  ['focus', pomodoro.focusMinutes],
                  ['shortBreak', pomodoro.shortBreakMinutes],
                  ['longBreak', pomodoro.longBreakMinutes],
                ] as [PomodoroPhase, number][]
              ).map(([phaseKey, value]) => (
                <label
                  key={phaseKey}
                  className="block text-xs font-bold text-campus-navy/60"
                >
                  {copy.planner.durationFields[phaseKey]}
                  <input
                    type="number"
                    min={1}
                    max={phaseKey === 'focus' ? 120 : 60}
                    value={value}
                    onChange={(event) =>
                      pomodoro.setPhaseDuration(
                        phaseKey,
                        Number(event.target.value),
                      )
                    }
                    className="mt-1.5 w-full min-w-0 rounded-xl border border-campus-navy/15 bg-campus-white px-3 py-2 text-sm text-campus-navy shadow-sm outline-none focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
                  />
                </label>
              ))}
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
          <div className="mt-5">
            <label
              htmlFor="timer-task"
              className="block text-xs font-bold text-campus-navy/60"
            >
              {copy.planner.timerTask}
            </label>
            <select
              id="timer-task"
              value={pomodoro.taskId}
              onChange={(event) => pomodoro.setTaskId(event.target.value)}
              className="mt-1.5 w-full min-w-0 rounded-xl border border-campus-navy/15 bg-campus-white px-3 py-2.5 text-sm text-campus-navy shadow-sm outline-none focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
            >
              <option value="">{copy.common.none}</option>
              {tasks.items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </div>
          <h3 className="mt-5 text-sm font-bold text-campus-navy">
            {copy.planner.sessionsTitle}
          </h3>
          {sessions.items.length === 0 ? (
            <p className="mt-2 text-sm text-campus-navy/55">
              {copy.common.emptyText}
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {[...sessions.items]
                .sort((left, right) => right.date.localeCompare(left.date))
                .slice(0, 5)
                .map((session) => {
                  const task = tasks.items.find(
                    (entry) => entry.id === session.taskId,
                  )
                  return (
                    <li
                      key={session.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-campus-navy/10 bg-campus-surface/60 px-3 py-2 text-sm"
                    >
                      <span className="min-w-0 truncate text-campus-navy">
                        {session.taskId
                          ? (task?.title ?? copy.common.notSpecified)
                          : copy.planner.noTask}
                      </span>
                      <span className="shrink-0 text-xs font-semibold text-campus-navy/55">
                        {copy.planner.kinds[session.kind]} · {session.minutes}{' '}
                        min · {formatDate(session.date, language)}
                      </span>
                    </li>
                  )
                })}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6">
        <DemoToolbar
          search={search}
          onSearchChange={setSearch}
          placeholder={copy.planner.searchPlaceholder}
          resultCount={filtered.length}
        >
          <DemoFilterSelect
            label={copy.planner.fields.subject}
            value={subjectId}
            onChange={setSubjectId}
            options={[
              {
                value: 'all',
                label: `${copy.planner.fields.subject} — ${copy.common.all}`,
              },
              ...subjects.items.map((item) => ({
                value: item.id,
                label: pick(item.name, language),
              })),
            ]}
          />
          <DemoFilterSelect
            label={copy.common.status}
            value={status}
            onChange={(value) => setStatus(value as 'all' | 'todo' | 'done')}
            options={[
              { value: 'all', label: `${copy.common.status} — ${copy.common.all}` },
              { value: 'todo', label: copy.planner.markUndone },
              { value: 'done', label: copy.planner.markDone },
            ]}
          />
          <DemoFilterSelect
            label={copy.planner.dueFilterLabel}
            value={dueFilter}
            onChange={(value) => setDueFilter(value as DueFilter)}
            options={(
              Object.entries(copy.planner.dueFilters) as [DueFilter, string][]
            ).map(([value, label]) => ({ value, label }))}
          />
          <DemoFilterSelect
            label={copy.planner.fields.priority}
            value={priorityFilter}
            onChange={(value) =>
              setPriorityFilter(value as 'all' | StudyPriority)
            }
            options={[
              {
                value: 'all',
                label: `${copy.planner.fields.priority} — ${copy.common.all}`,
              },
              ...Object.entries(copy.planner.priorities).map(
                ([value, label]) => ({ value, label }),
              ),
            ]}
          />
        </DemoToolbar>
      </div>

      {saved ? (
        <p
          role="status"
          className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
        >
          {copy.common.saved}
        </p>
      ) : null}

      <div className="mt-6">
        {loading ? (
          <DemoLoading />
        ) : error ? (
          <DemoError onRetry={reload} />
        ) : filtered.length === 0 ? (
          <DemoEmpty
            title={copy.planner.emptyTitle}
            description={copy.planner.emptyText}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => (
              <Card key={item.id} className="flex min-w-0 flex-col p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    tone={
                      item.priority === 'high'
                        ? 'accent'
                        : item.priority === 'medium'
                          ? 'blue'
                          : 'neutral'
                    }
                  >
                    {copy.planner.priorities[item.priority]}
                  </Badge>
                  <span className="text-xs font-semibold text-campus-navy/45">
                    {subjectName(item.subjectId)}
                  </span>
                  <span className="ms-auto text-xs font-semibold text-campus-navy/45">
                    {formatDate(item.dueDate, language)}
                  </span>
                </div>
                <h2
                  className={
                    item.done
                      ? 'mt-3 text-base font-bold leading-snug text-campus-navy/45 line-through'
                      : 'mt-3 text-base font-bold leading-snug text-campus-navy'
                  }
                >
                  {item.title}
                </h2>
                <p className="mt-1 text-xs font-semibold text-campus-navy/55">
                  {deadlineLabel(item)}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-campus-navy/10 pt-3">
                  <Button
                    variant={item.done ? 'outline' : 'secondary'}
                    size="sm"
                    onClick={() => toggleDone(item)}
                  >
                    {item.done
                      ? copy.planner.markUndone
                      : copy.planner.markDone}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ms-auto"
                    onClick={() => openEdit(item)}
                  >
                    {copy.common.edit}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => setDeleting(item)}
                  >
                    {copy.common.delete}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={editorOpen}
        title={editing ? copy.planner.edit : copy.planner.add}
        description={copy.common.demoActionNote}
        onClose={() => setEditorOpen(false)}
        closeLabel={copy.common.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditorOpen(false)}>
              {copy.common.cancel}
            </Button>
            <Button type="submit" form="task-form">
              {copy.common.save}
            </Button>
          </>
        }
      >
        <form
          id="task-form"
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void handleSave()
          }}
        >
          <FormField
            label={copy.planner.fields.title}
            value={draft.title}
            maxLength={120}
            onChange={(event) =>
              setDraft((current) => ({ ...current, title: event.target.value }))
            }
            required
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <SelectField
              label={copy.planner.fields.subject}
              value={draft.subjectId}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  subjectId: event.target.value,
                }))
              }
              options={subjects.items.map((item) => ({
                value: item.id,
                label: pick(item.name, language),
              }))}
            />
            <FormField
              label={copy.planner.fields.dueDate}
              type="date"
              value={draft.dueDate}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  dueDate: event.target.value,
                }))
              }
              required
            />
            <SelectField
              label={copy.planner.fields.priority}
              value={draft.priority}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  priority: event.target.value as StudyPriority,
                }))
              }
              options={Object.entries(copy.planner.priorities).map(
                ([value, label]) => ({ value, label }),
              )}
            />
          </div>
          <CheckboxField
            label={copy.planner.fields.done}
            checked={draft.done}
            onChange={(done) =>
              setDraft((current) => ({ ...current, done }))
            }
          />
          {formError ? (
            <p role="alert" className="text-sm font-medium text-red-600">
              {formError}
            </p>
          ) : null}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={copy.common.delete}
        description={copy.common.demoActionNote}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return
          void tasks.remove(deleting.id)
          setDeleting(null)
        }}
      />
    </DemoPage>
  )
}

export default function StudyPlannerPage() {
  const { language } = useDemoCopy()
  const copy = productivityCopy[language]
  // Lot F cut-over: real mode serves owner-only Supabase productivity
  // (SQL 16), never the demo store. Demo Mode keeps the labelled
  // local demo unchanged.
  if (isRealModule('productivity')) {
    return (
      <RealPage title={copy.plannerTitle} description={copy.plannerDescription}>
        <RealPlanner />
      </RealPage>
    )
  }
  return <DemoStudyPlannerPage />
}
