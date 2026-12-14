import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { buttonStyles } from '../../components/ui/buttonStyles'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import { ConfirmDialog } from '../../components/demo/ConfirmDialog'
import { SelectField, TextareaField } from '../../components/demo/Fields'
import { Modal } from '../../components/demo/Modal'
import { PomodoroRing } from '../../components/demo/PomodoroRing'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { WidgetCard } from '../../pages/dashboard/DashboardWidgets'
import { useAuth } from '../auth'
import { useDemoCopy } from '../demo/useDemoCopy'
import { formatDate, formatDateTime } from '../demo/utils'
import { cn } from '../../utils/cn'
import type {
  AcademicSubject,
  CalendarReminder,
  Flashcard,
  FlashcardDeck,
  NoteAttachment,
  PomodoroSession,
  PomodoroSessionType,
  ProgressGoalMetric,
  StudyNote,
  StudyTask,
  StudyTaskPriority,
  StudyTaskRecurrence,
  StudyTaskStatus,
  SubjectChapter,
  UserProgressGoal,
} from '../../types/database'
import {
  productivityCopy,
  type ProductivityCopy,
} from './productivityCopy'
import {
  DEFAULT_POMODORO_SETTINGS,
  SRS_GRADE_QUALITY,
  applySrsReview,
  buildStudyQueue,
  cardSrsState,
  completeTask,
  computeProgressBySource,
  createCalendarReminder,
  createCard,
  createDeck,
  createGoal,
  createNote,
  createTask,
  deleteCalendarReminder,
  deleteCard,
  deleteDeck,
  deleteGoal,
  deleteNote,
  deleteNoteAttachment,
  deletePomodoroSession,
  deleteTask,
  filterNotes,
  filterTasks,
  getMyPomodoroSettings,
  getMyProductivityProgress,
  goalProgressValue,
  isCardDue,
  listDerivedCalendarSources,
  listMyCalendarReminders,
  listMyCards,
  listMyDecks,
  listMyGoals,
  listMyNotes,
  listMyPomodoroSessions,
  listMyReviews,
  listMySubjectsAndChapters,
  listMyTasks,
  listNoteAttachments,
  mergeDerivedCalendarItems,
  nextPomodoroPhase,
  noteToMarkdown,
  notesToMarkdown,
  plannedSecondsForPhase,
  reviewCard,
  saveMyPomodoroSettings,
  sessionRemainingSeconds,
  setNotePinned,
  setPomodoroSessionState,
  signedNoteAttachmentUrl,
  startPomodoroSession,
  updateCard,
  updateDeck,
  updateGoal,
  updateNote,
  updateTask,
  uploadNoteAttachment,
  validateNoteAttachmentFile,
  type DerivedCalendarItem,
  type PomodoroSettingsInput,
  type SrsGrade,
} from './productivityService'

/**
 * Real (cut-over) productivity / revision, Lot F (SQL 16).
 *
 * Strictly owner-only for every role: the admin sees only their own
 * tasks/notes/cards/sessions, exactly like a student or teacher.
 * Derived calendar items come from published official sources and are
 * read-only with a link to the source; nothing official is invented.
 * Reminders are recorded but not sent automatically until a server
 * job is scheduled separately — the UI says so honestly.
 */

function useCtx() {
  const { session, profile, role, loading } = useAuth()
  const { language } = useDemoCopy()
  return {
    session,
    userId: profile?.id ?? session?.user.id ?? null,
    role,
    authLoading: loading,
    language,
    copy: productivityCopy[language],
  }
}

type Ctx = ReturnType<typeof useCtx>

function uuid(): string {
  return crypto.randomUUID()
}

function subjectLabel(
  subject: AcademicSubject | undefined,
  language: 'fr' | 'ar',
): string {
  if (!subject) return ''
  return language === 'ar' ? subject.name_ar : subject.name_fr
}

function chapterLabel(
  chapter: SubjectChapter | undefined,
  language: 'fr' | 'ar',
): string {
  if (!chapter) return ''
  return language === 'ar' ? chapter.title_ar : chapter.title_fr
}

/** Real Markdown download of the owner's own note(s), ASCII filename. */
function downloadMarkdown(fileName: string, content: string): void {
  const ascii =
    fileName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\x20-\x7E]/g, '')
      .replace(/[^A-Za-z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'notes'
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = ascii.toLowerCase().endsWith('.md') ? ascii : `${ascii}.md`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 2000)
}

function LoginGate({ copy }: { copy: ProductivityCopy }) {
  return (
    <Card className="p-6 text-center">
      <p className="mx-auto max-w-md text-sm leading-6 text-campus-navy/65">
        {copy.loginNote}
      </p>
      <Link
        to="/auth/login"
        className={buttonStyles({ variant: 'primary', className: 'mt-4' })}
      >
        {copy.login}
      </Link>
    </Card>
  )
}

function PrivacyNote({ ctx }: { ctx: Ctx }) {
  return (
    <div className="mb-5 space-y-2">
      <p className="rounded-xl border border-campus-teal/25 bg-campus-teal/5 px-4 py-3 text-sm leading-6 text-campus-navy/75">
        {ctx.copy.privacyNote}
      </p>
      {ctx.role === 'admin' ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
          {ctx.copy.adminOwnNote}
        </p>
      ) : null}
    </div>
  )
}

function Notice({ text }: { text: string }) {
  if (!text) return null
  return (
    <p
      role="status"
      className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"
    >
      {text}
    </p>
  )
}

function ErrorNote({ text }: { text: string }) {
  if (!text) return null
  return (
    <p
      role="alert"
      className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800"
    >
      {text}
    </p>
  )
}

interface SubjectsChapters {
  subjects: AcademicSubject[]
  chapters: SubjectChapter[]
}

function useSubjectsChapters(enabled: boolean) {
  const [data, setData] = useState<SubjectsChapters>({
    subjects: [],
    chapters: [],
  })
  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    void (async () => {
      const result = await listMySubjectsAndChapters()
      if (!cancelled && result.data) setData(result.data)
    })()
    return () => {
      cancelled = true
    }
  }, [enabled])
  return data
}

function SubjectChapterFields({
  ctx,
  subjects,
  chapters,
  subjectId,
  chapterId,
  onSubject,
  onChapter,
  withChapter = true,
}: {
  ctx: Ctx
  subjects: AcademicSubject[]
  chapters: SubjectChapter[]
  subjectId: string
  chapterId: string
  onSubject: (value: string) => void
  onChapter: (value: string) => void
  withChapter?: boolean
}) {
  const visibleChapters = chapters.filter(
    (chapter) => !subjectId || chapter.subject_id === subjectId,
  )
  return (
    <>
      <SelectField
        label={ctx.copy.subject}
        value={subjectId}
        onChange={(event) => {
          onSubject(event.target.value)
          onChapter('')
        }}
        options={[
          { value: '', label: ctx.copy.noSubject },
          ...subjects.map((subject) => ({
            value: subject.id,
            label: subjectLabel(subject, ctx.language),
          })),
        ]}
      />
      {withChapter ? (
        <SelectField
          label={ctx.copy.chapter}
          value={chapterId}
          onChange={(event) => onChapter(event.target.value)}
          options={[
            { value: '', label: ctx.copy.noChapter },
            ...visibleChapters.map((chapter) => ({
              value: chapter.id,
              label: chapterLabel(chapter, ctx.language),
            })),
          ]}
        />
      ) : null}
    </>
  )
}

function toLocalInputValue(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function fromLocalInputValue(value: string): string | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

/* ------------------------------------------------------------------ */
/* Pomodoro panel (planner + dashboard widget, server-persisted)       */
/* ------------------------------------------------------------------ */

const PHASE_ORDER: PomodoroSessionType[] = [
  'focus',
  'short_break',
  'long_break',
]

function settingsInputFromRow(
  row: {
    focus_minutes: number
    short_break_minutes: number
    long_break_minutes: number
    cycles_before_long_break: number
  } | null,
): PomodoroSettingsInput {
  const source = row ?? DEFAULT_POMODORO_SETTINGS
  return {
    focusMinutes: source.focus_minutes,
    shortBreakMinutes: source.short_break_minutes,
    longBreakMinutes: source.long_break_minutes,
    cyclesBeforeLongBreak: source.cycles_before_long_break,
  }
}

export function RealPomodoroPanel({ compact = false }: { compact?: boolean }) {
  const ctx = useCtx()
  const { userId, copy } = ctx
  const { subjects } = useSubjectsChapters(Boolean(userId))
  const [settings, setSettings] = useState<PomodoroSettingsInput>(
    settingsInputFromRow(null),
  )
  const [settingsDraft, setSettingsDraft] = useState<PomodoroSettingsInput>(
    settingsInputFromRow(null),
  )
  const [active, setActive] = useState<PomodoroSession | null>(null)
  const [preparedPhase, setPreparedPhase] =
    useState<PomodoroSessionType>('focus')
  const [focusInCycle, setFocusInCycle] = useState(0)
  const [sessions, setSessions] = useState<PomodoroSession[]>([])
  const [tasks, setTasks] = useState<StudyTask[]>([])
  const [decks, setDecks] = useState<FlashcardDeck[]>([])
  const [taskId, setTaskId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [deckId, setDeckId] = useState('')
  const [now, setNow] = useState(() => new Date())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const clientSessionIdRef = useRef<string>(uuid())
  const completingRef = useRef(false)

  const load = useCallback(async () => {
    if (!userId) return
    const [settingsResult, sessionsResult, tasksResult, decksResult] =
      await Promise.all([
        getMyPomodoroSettings(userId),
        listMyPomodoroSessions(userId, 50),
        listMyTasks(userId),
        listMyDecks(userId),
      ])
    if (settingsResult.data !== null || !settingsResult.error) {
      const input = settingsInputFromRow(settingsResult.data)
      setSettings(input)
      setSettingsDraft(input)
    }
    const rows = sessionsResult.data ?? []
    setSessions(rows)
    const current =
      rows.find(
        (session) =>
          session.status === 'running' || session.status === 'paused',
      ) ?? null
    setActive(current)
    if (current) {
      setPreparedPhase(current.session_type)
      setTaskId(current.task_id ?? '')
      setSubjectId(current.subject_id ?? '')
      setDeckId(current.deck_id ?? '')
    }
    setTasks((tasksResult.data ?? []).filter((task) => task.status !== 'done'))
    setDecks(decksResult.data ?? [])
    setLoading(false)
  }, [userId])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!cancelled) await load()
    })()
    return () => {
      cancelled = true
    }
  }, [load])

  const phase = active?.session_type ?? preparedPhase
  const plannedSeconds =
    active?.planned_seconds ?? plannedSecondsForPhase(phase, settings)
  const remaining = active
    ? sessionRemainingSeconds(active, now)
    : plannedSeconds

  const finishActive = useCallback(
    async (action: 'complete' | 'abandon', announce: boolean) => {
      if (!active || completingRef.current) return
      completingRef.current = true
      const result = await setPomodoroSessionState(active.id, action)
      completingRef.current = false
      if (result.error || !result.data) {
        setError(copy.genericError)
        return
      }
      const completedPhase = result.data.session_type
      setActive(null)
      clientSessionIdRef.current = uuid()
      if (action === 'complete') {
        const next = nextPomodoroPhase(
          completedPhase,
          focusInCycle,
          settings.cyclesBeforeLongBreak,
        )
        setPreparedPhase(next.next)
        setFocusInCycle(next.focusInCycle)
        if (announce) {
          setNotice(copy.phaseDone)
          // Client-only notification, only if the user granted it.
          if (
            typeof Notification !== 'undefined' &&
            Notification.permission === 'granted'
          ) {
            new Notification(copy.pomodoro, { body: copy.phaseDone })
          }
        }
      } else {
        setPreparedPhase(completedPhase)
      }
      await load()
    },
    [active, copy, focusInCycle, load, settings.cyclesBeforeLongBreak],
  )

  // Tick while running; completing at zero is idempotent server-side,
  // so a reload after the end time completes exactly once.
  useEffect(() => {
    if (!active || active.status !== 'running') return
    const timer = window.setInterval(() => setNow(new Date()), 500)
    return () => window.clearInterval(timer)
  }, [active])

  useEffect(() => {
    if (!active || active.status !== 'running' || remaining > 0) return
    const timer = window.setTimeout(() => {
      void finishActive('complete', true)
    }, 0)
    return () => window.clearTimeout(timer)
  }, [active, remaining, finishActive])

  if (!userId) return <LoginGate copy={copy} />
  if (loading) return <DemoLoading variant="real" />

  const start = async () => {
    setError('')
    setNotice('')
    const result = await startPomodoroSession({
      clientSessionId: clientSessionIdRef.current,
      sessionType: preparedPhase,
      plannedSeconds: plannedSecondsForPhase(preparedPhase, settings),
      subjectId: subjectId || null,
      taskId: taskId || null,
      deckId: deckId || null,
    })
    if (result.error || !result.data) {
      setError(
        result.error?.includes('already active')
          ? copy.sessionActiveElsewhere
          : copy.genericError,
      )
      await load()
      return
    }
    setActive(result.data)
    setNow(new Date())
  }

  const pauseResume = async () => {
    if (!active) return
    const result = await setPomodoroSessionState(
      active.id,
      active.status === 'running' ? 'pause' : 'resume',
    )
    if (result.error || !result.data) {
      setError(copy.genericError)
      return
    }
    setActive(result.data)
    setNow(new Date())
  }

  const skip = async () => {
    if (active) {
      await finishActive('abandon', false)
    }
    const next = nextPomodoroPhase(
      phase,
      focusInCycle,
      settings.cyclesBeforeLongBreak,
    )
    setPreparedPhase(next.next)
    setFocusInCycle(next.focusInCycle)
  }

  const saveSettings = async () => {
    const result = await saveMyPomodoroSettings(userId, settingsDraft)
    if (result.error || !result.data) {
      setError(copy.genericError)
      return
    }
    setSettings(settingsInputFromRow(result.data))
    setNotice(copy.saved)
  }

  const todayIso = now.toISOString().slice(0, 10)
  const sessionsToday = sessions.filter(
    (session) =>
      session.session_type === 'focus' &&
      session.status === 'completed' &&
      session.ended_at?.slice(0, 10) === todayIso,
  ).length

  const body = (
    <div className="flex flex-col items-center">
      <Notice text={notice} />
      <ErrorNote text={error} />
      <Badge tone={phase === 'focus' ? 'teal' : 'blue'}>
        {copy.phases[phase]}
      </Badge>
      <div className="mt-3">
        <PomodoroRing seconds={remaining} totalSeconds={plannedSeconds} />
      </div>
      <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
        {Array.from({ length: settings.cyclesBeforeLongBreak }, (_, index) => (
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
        {copy.cycleLabel
          .replace('{done}', String(focusInCycle))
          .replace('{total}', String(settings.cyclesBeforeLongBreak))}
        {' · '}
        {copy.sessionsToday.replace('{count}', String(sessionsToday))}
      </p>
      {!active ? (
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {PHASE_ORDER.map((candidate) => (
            <button
              key={candidate}
              type="button"
              onClick={() => setPreparedPhase(candidate)}
              aria-pressed={preparedPhase === candidate}
              className={
                preparedPhase === candidate
                  ? 'rounded-full bg-campus-navy px-3 py-1.5 text-xs font-bold text-white'
                  : 'rounded-full border border-campus-navy/15 bg-campus-white px-3 py-1.5 text-xs font-semibold text-campus-navy/70 hover:bg-campus-navy/5'
              }
            >
              {copy.phases[candidate]}
            </button>
          ))}
        </div>
      ) : null}
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {!active ? (
          <Button size="sm" onClick={() => void start()}>
            {copy.start}
          </Button>
        ) : (
          <>
            <Button size="sm" onClick={() => void pauseResume()}>
              {active.status === 'running' ? copy.pause : copy.resume}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void finishActive('complete', true)}
            >
              {copy.completePhase}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void finishActive('abandon', false)}
            >
              {copy.abandon}
            </Button>
          </>
        )}
        <Button size="sm" variant="ghost" onClick={() => void skip()}>
          {copy.skip}
        </Button>
      </div>
      <div className="mt-4 grid w-full gap-3 sm:grid-cols-3">
        <SelectField
          label={copy.timerTask}
          value={taskId}
          disabled={Boolean(active)}
          onChange={(event) => setTaskId(event.target.value)}
          options={[
            { value: '', label: copy.none },
            ...tasks.map((task) => ({ value: task.id, label: task.title })),
          ]}
        />
        <SelectField
          label={copy.timerSubject}
          value={subjectId}
          disabled={Boolean(active)}
          onChange={(event) => setSubjectId(event.target.value)}
          options={[
            { value: '', label: copy.none },
            ...subjects.map((subject) => ({
              value: subject.id,
              label: subjectLabel(subject, ctx.language),
            })),
          ]}
        />
        <SelectField
          label={copy.timerDeck}
          value={deckId}
          disabled={Boolean(active)}
          onChange={(event) => setDeckId(event.target.value)}
          options={[
            { value: '', label: copy.none },
            ...decks.map((deck) => ({ value: deck.id, label: deck.title })),
          ]}
        />
      </div>
    </div>
  )

  if (compact) return body

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card className="p-5">{body}</Card>
      <div className="space-y-5">
        <Card className="p-5">
          <h2 className="text-base font-bold text-campus-navy">
            {copy.pomodoroSettings}
          </h2>
          <p className="mt-1 text-xs leading-5 text-campus-navy/55">
            {copy.settingsNote}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <FormField
              label={copy.focusMinutes}
              type="number"
              min={1}
              max={120}
              value={settingsDraft.focusMinutes}
              onChange={(event) =>
                setSettingsDraft({
                  ...settingsDraft,
                  focusMinutes: Number(event.target.value),
                })
              }
            />
            <FormField
              label={copy.shortBreakMinutes}
              type="number"
              min={1}
              max={60}
              value={settingsDraft.shortBreakMinutes}
              onChange={(event) =>
                setSettingsDraft({
                  ...settingsDraft,
                  shortBreakMinutes: Number(event.target.value),
                })
              }
            />
            <FormField
              label={copy.longBreakMinutes}
              type="number"
              min={1}
              max={60}
              value={settingsDraft.longBreakMinutes}
              onChange={(event) =>
                setSettingsDraft({
                  ...settingsDraft,
                  longBreakMinutes: Number(event.target.value),
                })
              }
            />
            <FormField
              label={copy.cyclesBeforeLongBreak}
              type="number"
              min={1}
              max={12}
              value={settingsDraft.cyclesBeforeLongBreak}
              onChange={(event) =>
                setSettingsDraft({
                  ...settingsDraft,
                  cyclesBeforeLongBreak: Number(event.target.value),
                })
              }
            />
          </div>
          <Button size="sm" className="mt-4" onClick={() => void saveSettings()}>
            {copy.save}
          </Button>
        </Card>
        <Card className="p-5">
          <h2 className="text-base font-bold text-campus-navy">
            {copy.sessionHistory}
          </h2>
          {sessions.length === 0 ? (
            <p className="mt-2 text-sm text-campus-navy/55">{copy.noSessions}</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {sessions.slice(0, 10).map((session) => (
                <li
                  key={session.id}
                  className="flex flex-wrap items-center gap-2 rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
                >
                  <Badge tone={session.session_type === 'focus' ? 'teal' : 'blue'}>
                    {copy.phases[session.session_type]}
                  </Badge>
                  <span className="font-semibold text-campus-navy">
                    {copy.minutes.replace(
                      '{count}',
                      String(Math.round(session.accumulated_seconds / 60)),
                    )}
                  </span>
                  <span className="text-xs text-campus-navy/55">
                    {formatDateTime(session.started_at, ctx.language)} ·{' '}
                    {session.status}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="ms-auto text-red-600 hover:bg-red-50"
                    onClick={() => {
                      void deletePomodoroSession(userId, session.id).then(
                        () => load(),
                      )
                    }}
                  >
                    {copy.remove}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Planner: tasks + progress by source + goals + Pomodoro              */
/* ------------------------------------------------------------------ */

interface TaskDraft {
  title: string
  description: string
  subjectId: string
  priority: StudyTaskPriority
  status: StudyTaskStatus
  dueAt: string
  reminderAt: string
  recurrence: StudyTaskRecurrence
  recurrenceUntil: string
}

const emptyTaskDraft = (): TaskDraft => ({
  title: '',
  description: '',
  subjectId: '',
  priority: 'medium',
  status: 'todo',
  dueAt: '',
  reminderAt: '',
  recurrence: 'none',
  recurrenceUntil: '',
})

export function RealPlanner() {
  const ctx = useCtx()
  const { userId, copy } = ctx
  const { subjects } = useSubjectsChapters(Boolean(userId))
  const [tasks, setTasks] = useState<StudyTask[]>([])
  const [goals, setGoals] = useState<UserProgressGoal[]>([])
  const [sessions, setSessions] = useState<PomodoroSession[]>([])
  const [cards, setCards] = useState<Flashcard[]>([])
  const [notes, setNotes] = useState<StudyNote[]>([])
  const [reviews, setReviews] = useState<
    { id: string; card_id: string; reviewed_at: string }[]
  >([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StudyTaskStatus | 'all'>(
    'all',
  )
  const [priorityFilter, setPriorityFilter] = useState<
    StudyTaskPriority | 'all'
  >('all')
  const [subjectFilter, setSubjectFilter] = useState('all')
  const [dueFilter, setDueFilter] = useState<
    'all' | 'today' | 'overdue' | 'upcoming' | 'no_due'
  >('all')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<StudyTask | null>(null)
  const [draft, setDraft] = useState<TaskDraft>(emptyTaskDraft)
  const [deleting, setDeleting] = useState<StudyTask | null>(null)
  const [goalEditorOpen, setGoalEditorOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState<UserProgressGoal | null>(null)
  const [goalDraft, setGoalDraft] = useState(() => ({
    title: '',
    metric: 'tasks_completed' as ProgressGoalMetric,
    targetValue: 10,
    periodStart: new Date().toISOString().slice(0, 10),
    periodEnd: new Date(Date.now() + 30 * 86_400_000)
      .toISOString()
      .slice(0, 10),
    subjectId: '',
  }))
  const [deletingGoal, setDeletingGoal] = useState<UserProgressGoal | null>(
    null,
  )

  const load = useCallback(async () => {
    if (!userId) return
    const [tasksR, goalsR, sessionsR, cardsR, notesR, reviewsR] =
      await Promise.all([
        listMyTasks(userId),
        listMyGoals(userId),
        listMyPomodoroSessions(userId, 200),
        listMyCards(userId),
        listMyNotes(userId),
        listMyReviews(userId),
      ])
    if (tasksR.error) {
      setLoadError(true)
      setLoading(false)
      return
    }
    setLoadError(false)
    setTasks(tasksR.data ?? [])
    setGoals(goalsR.data ?? [])
    setSessions(sessionsR.data ?? [])
    setCards(cardsR.data ?? [])
    setNotes(notesR.data ?? [])
    setReviews(reviewsR.data ?? [])
    setLoading(false)
  }, [userId])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!cancelled) await load()
    })()
    return () => {
      cancelled = true
    }
  }, [load])

  const [renderNow] = useState(() => new Date())
  const filtered = useMemo(
    () =>
      filterTasks(
        tasks,
        {
          query,
          status: statusFilter,
          priority: priorityFilter,
          subjectId: subjectFilter,
          due: dueFilter,
        },
        renderNow,
      ),
    [tasks, query, statusFilter, priorityFilter, subjectFilter, dueFilter, renderNow],
  )

  const progress = useMemo(
    () =>
      computeProgressBySource({
        tasks,
        sessions,
        cards,
        reviewsCount: reviews.length,
        notes,
        now: renderNow,
      }),
    [tasks, sessions, cards, reviews, notes, renderNow],
  )

  if (!userId) return <LoginGate copy={copy} />
  if (loading) return <DemoLoading variant="real" />
  if (loadError) return <DemoError variant="real" onRetry={() => void load()} />

  const subjectName = (id: string | null) =>
    id
      ? subjectLabel(
          subjects.find((subject) => subject.id === id),
          ctx.language,
        ) || copy.noSubject
      : copy.noSubject

  const openCreate = () => {
    setEditing(null)
    setDraft(emptyTaskDraft())
    setEditorOpen(true)
  }

  const openEdit = (task: StudyTask) => {
    setEditing(task)
    setDraft({
      title: task.title,
      description: task.description ?? '',
      subjectId: task.subject_id ?? '',
      priority: task.priority,
      status: task.status,
      dueAt: toLocalInputValue(task.due_at),
      reminderAt: toLocalInputValue(task.reminder_at),
      recurrence: task.recurrence,
      recurrenceUntil: task.recurrence_until ?? '',
    })
    setEditorOpen(true)
  }

  const save = async () => {
    const input = {
      title: draft.title,
      description: draft.description || null,
      subjectId: draft.subjectId || null,
      priority: draft.priority,
      status: draft.status,
      dueAt: fromLocalInputValue(draft.dueAt),
      reminderAt: fromLocalInputValue(draft.reminderAt),
      recurrence: draft.recurrence,
      recurrenceUntil: draft.recurrenceUntil || null,
    }
    const result = editing
      ? await updateTask(userId, editing.id, input)
      : await createTask(userId, input)
    if (result.error) {
      setError(
        result.error.startsWith('validation:')
          ? copy.required
          : copy.genericError,
      )
      return
    }
    setEditorOpen(false)
    setNotice(copy.saved)
    await load()
  }

  const toggleDone = async (task: StudyTask) => {
    const result = await completeTask(task.id, task.status !== 'done')
    if (result.error) {
      setError(copy.genericError)
      return
    }
    await load()
  }

  const saveGoal = async () => {
    const input = {
      title: goalDraft.title,
      metric: goalDraft.metric,
      targetValue: goalDraft.targetValue,
      periodStart: goalDraft.periodStart,
      periodEnd: goalDraft.periodEnd,
      subjectId: goalDraft.subjectId || null,
    }
    const result = editingGoal
      ? await updateGoal(userId, editingGoal.id, input)
      : await createGoal(userId, input)
    if (result.error) {
      setError(copy.required)
      return
    }
    setGoalEditorOpen(false)
    setNotice(copy.saved)
    await load()
  }

  return (
    <div>
      <PrivacyNote ctx={ctx} />
      <Notice text={notice} />
      <ErrorNote text={error} />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="min-w-52 flex-1">
          <FormField
            label={copy.searchPlaceholder}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={copy.searchPlaceholder}
          />
        </div>
        <Button onClick={openCreate}>{copy.addTask}</Button>
      </div>
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SelectField
          label={copy.status}
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(event.target.value as StudyTaskStatus | 'all')
          }
          options={[
            { value: 'all', label: copy.dueFilters.all },
            ...(
              Object.entries(copy.statuses) as [StudyTaskStatus, string][]
            ).map(([value, label]) => ({ value, label })),
          ]}
        />
        <SelectField
          label={copy.priority}
          value={priorityFilter}
          onChange={(event) =>
            setPriorityFilter(event.target.value as StudyTaskPriority | 'all')
          }
          options={[
            { value: 'all', label: copy.dueFilters.all },
            ...(
              Object.entries(copy.priorities) as [StudyTaskPriority, string][]
            ).map(([value, label]) => ({ value, label })),
          ]}
        />
        <SelectField
          label={copy.subject}
          value={subjectFilter}
          onChange={(event) => setSubjectFilter(event.target.value)}
          options={[
            { value: 'all', label: copy.allSubjects },
            ...subjects.map((subject) => ({
              value: subject.id,
              label: subjectLabel(subject, ctx.language),
            })),
          ]}
        />
        <SelectField
          label={copy.dueFilter}
          value={dueFilter}
          onChange={(event) =>
            setDueFilter(event.target.value as typeof dueFilter)
          }
          options={Object.entries(copy.dueFilters).map(([value, label]) => ({
            value,
            label,
          }))}
        />
      </div>

      {tasks.length === 0 ? (
        <DemoEmpty title={copy.emptyTasksTitle} description={copy.emptyTasksText} />
      ) : filtered.length === 0 ? (
        <DemoEmpty title={copy.noResults} description={copy.noResults} />
      ) : (
        <ul className="space-y-2.5">
          {filtered.map((task) => {
            const overdue =
              task.due_at !== null &&
              task.due_at < new Date().toISOString() &&
              task.status !== 'done'
            return (
              <li key={task.id}>
                <Card className="flex flex-wrap items-start gap-3 p-4">
                  <input
                    type="checkbox"
                    checked={task.status === 'done'}
                    aria-label={
                      task.status === 'done' ? copy.markUndone : copy.markDone
                    }
                    onChange={() => void toggleDone(task)}
                    className="mt-1 size-4 shrink-0 accent-campus-teal"
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        'font-semibold text-campus-navy',
                        task.status === 'done' &&
                          'text-campus-navy/45 line-through',
                      )}
                    >
                      {task.title}
                    </p>
                    {task.description ? (
                      <p className="mt-0.5 text-sm leading-6 text-campus-navy/60">
                        {task.description}
                      </p>
                    ) : null}
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-campus-navy/55">
                      <span>{subjectName(task.subject_id)}</span>
                      <span>
                        {task.due_at
                          ? formatDateTime(task.due_at, ctx.language)
                          : copy.noDueDate}
                      </span>
                      {overdue ? (
                        <Badge tone="accent">{copy.overdue}</Badge>
                      ) : null}
                      <Badge
                        tone={
                          task.priority === 'high'
                            ? 'accent'
                            : task.priority === 'medium'
                              ? 'blue'
                              : 'navy'
                        }
                      >
                        {copy.priorities[task.priority]}
                      </Badge>
                      <Badge tone="teal">{copy.statuses[task.status]}</Badge>
                      {task.recurrence !== 'none' ? (
                        <Badge tone="navy">
                          {copy.recurrences[task.recurrence]}
                        </Badge>
                      ) : null}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => openEdit(task)}>
                      {copy.edit}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600 hover:bg-red-50"
                      onClick={() => setDeleting(task)}
                    >
                      {copy.remove}
                    </Button>
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-base font-bold text-campus-navy">
            {copy.progress}
          </h2>
          <p className="mt-1 text-xs leading-5 text-campus-navy/55">
            {copy.progressNote}
          </p>
          <ul className="mt-3 space-y-1.5 text-sm text-campus-navy/75">
            <li>
              {copy.progressTasks
                .replace('{done}', String(progress.tasksDone))
                .replace('{total}', String(progress.tasksTotal))}
              {progress.tasksPercent === null
                ? ` · ${copy.noData}`
                : ` (${progress.tasksPercent}%)`}
            </li>
            <li>
              {copy.progressFocus
                .replace('{minutes}', String(progress.focusMinutes))
                .replace('{count}', String(progress.focusSessions))}
            </li>
            <li>
              {copy.progressCards
                .replace('{due}', String(progress.cardsDue))
                .replace('{total}', String(progress.cardsTotal))
                .replace('{reviews}', String(progress.cardsReviewed))}
            </li>
            <li>
              {copy.progressNotes.replace('{count}', String(progress.notesTotal))}
            </li>
          </ul>
          {progress.tasksPercent !== null ? (
            <div
              className="mt-3 h-2.5 overflow-hidden rounded-full bg-campus-navy/10"
              role="progressbar"
              aria-valuenow={progress.tasksPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-campus-teal"
                style={{ width: `${progress.tasksPercent}%` }}
              />
            </div>
          ) : null}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-bold text-campus-navy">
              {copy.goals}
            </h2>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setEditingGoal(null)
                setGoalEditorOpen(true)
              }}
            >
              {copy.addGoal}
            </Button>
          </div>
          {goals.length === 0 ? (
            <p className="mt-2 text-sm text-campus-navy/55">{copy.noGoals}</p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {goals.map((goal) => {
                const value = goalProgressValue(goal, {
                  tasks,
                  sessions,
                  reviews,
                  notes,
                })
                const percent = Math.min(
                  100,
                  Math.round((value / goal.target_value) * 100),
                )
                return (
                  <li key={goal.id} className="rounded-xl bg-campus-surface p-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-campus-navy">
                        {goal.title}
                      </span>
                      <Badge tone="blue">{copy.goalMetrics[goal.metric]}</Badge>
                      <span className="text-xs font-semibold text-campus-navy/55">
                        {copy.goalProgress
                          .replace('{value}', String(value))
                          .replace('{target}', String(goal.target_value))}{' '}
                        · {formatDate(goal.period_start, ctx.language)} →{' '}
                        {formatDate(goal.period_end, ctx.language)}
                      </span>
                      <span className="ms-auto flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditingGoal(goal)
                            setGoalDraft({
                              title: goal.title,
                              metric: goal.metric,
                              targetValue: goal.target_value,
                              periodStart: goal.period_start,
                              periodEnd: goal.period_end,
                              subjectId: goal.subject_id ?? '',
                            })
                            setGoalEditorOpen(true)
                          }}
                        >
                          {copy.edit}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => setDeletingGoal(goal)}
                        >
                          {copy.remove}
                        </Button>
                      </span>
                    </div>
                    <div
                      className="mt-2 h-2 overflow-hidden rounded-full bg-campus-navy/10"
                      role="progressbar"
                      aria-valuenow={percent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="h-full rounded-full bg-campus-teal"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>

      <h2 className="mb-4 mt-8 text-lg font-bold text-campus-navy">
        {copy.pomodoro}
      </h2>
      <RealPomodoroPanel />

      <Modal
        open={editorOpen}
        title={editing ? copy.edit : copy.addTask}
        onClose={() => setEditorOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditorOpen(false)}>
              {copy.cancel}
            </Button>
            <Button onClick={() => void save()}>{copy.save}</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FormField
              label={copy.taskTitle}
              value={draft.title}
              onChange={(event) =>
                setDraft({ ...draft, title: event.target.value })
              }
            />
          </div>
          <div className="sm:col-span-2">
            <TextareaField
              label={copy.taskDescription}
              value={draft.description}
              onChange={(event) =>
                setDraft({ ...draft, description: event.target.value })
              }
            />
          </div>
          <SubjectChapterFields
            ctx={ctx}
            subjects={subjects}
            chapters={[]}
            subjectId={draft.subjectId}
            chapterId=""
            onSubject={(value) => setDraft({ ...draft, subjectId: value })}
            onChapter={() => undefined}
            withChapter={false}
          />
          <SelectField
            label={copy.priority}
            value={draft.priority}
            onChange={(event) =>
              setDraft({
                ...draft,
                priority: event.target.value as StudyTaskPriority,
              })
            }
            options={(
              Object.entries(copy.priorities) as [StudyTaskPriority, string][]
            ).map(([value, label]) => ({ value, label }))}
          />
          <SelectField
            label={copy.status}
            value={draft.status}
            onChange={(event) =>
              setDraft({
                ...draft,
                status: event.target.value as StudyTaskStatus,
              })
            }
            options={(
              Object.entries(copy.statuses) as [StudyTaskStatus, string][]
            ).map(([value, label]) => ({ value, label }))}
          />
          <FormField
            label={copy.dueAt}
            type="datetime-local"
            value={draft.dueAt}
            onChange={(event) =>
              setDraft({ ...draft, dueAt: event.target.value })
            }
          />
          <FormField
            label={copy.reminderAt}
            type="datetime-local"
            value={draft.reminderAt}
            hint={copy.reminderNote}
            onChange={(event) =>
              setDraft({ ...draft, reminderAt: event.target.value })
            }
          />
          <SelectField
            label={copy.recurrence}
            value={draft.recurrence}
            onChange={(event) =>
              setDraft({
                ...draft,
                recurrence: event.target.value as StudyTaskRecurrence,
              })
            }
            options={(
              Object.entries(copy.recurrences) as [
                StudyTaskRecurrence,
                string,
              ][]
            ).map(([value, label]) => ({ value, label }))}
          />
          <FormField
            label={copy.recurrenceUntil}
            type="date"
            value={draft.recurrenceUntil}
            onChange={(event) =>
              setDraft({ ...draft, recurrenceUntil: event.target.value })
            }
          />
        </div>
      </Modal>

      <Modal
        open={goalEditorOpen}
        title={editingGoal ? copy.edit : copy.addGoal}
        onClose={() => setGoalEditorOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setGoalEditorOpen(false)}>
              {copy.cancel}
            </Button>
            <Button onClick={() => void saveGoal()}>{copy.save}</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FormField
              label={copy.goalTitle}
              value={goalDraft.title}
              onChange={(event) =>
                setGoalDraft({ ...goalDraft, title: event.target.value })
              }
            />
          </div>
          <SelectField
            label={copy.goalMetric}
            value={goalDraft.metric}
            onChange={(event) =>
              setGoalDraft({
                ...goalDraft,
                metric: event.target.value as ProgressGoalMetric,
              })
            }
            options={(
              Object.entries(copy.goalMetrics) as [
                ProgressGoalMetric,
                string,
              ][]
            ).map(([value, label]) => ({ value, label }))}
          />
          <FormField
            label={copy.goalTarget}
            type="number"
            min={1}
            value={goalDraft.targetValue}
            onChange={(event) =>
              setGoalDraft({
                ...goalDraft,
                targetValue: Number(event.target.value),
              })
            }
          />
          <FormField
            label={copy.periodStart}
            type="date"
            value={goalDraft.periodStart}
            onChange={(event) =>
              setGoalDraft({ ...goalDraft, periodStart: event.target.value })
            }
          />
          <FormField
            label={copy.periodEnd}
            type="date"
            value={goalDraft.periodEnd}
            onChange={(event) =>
              setGoalDraft({ ...goalDraft, periodEnd: event.target.value })
            }
          />
          <SubjectChapterFields
            ctx={ctx}
            subjects={subjects}
            chapters={[]}
            subjectId={goalDraft.subjectId}
            chapterId=""
            onSubject={(value) =>
              setGoalDraft({ ...goalDraft, subjectId: value })
            }
            onChapter={() => undefined}
            withChapter={false}
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title={copy.deleteConfirmTitle}
        description={copy.deleteConfirmText}
        confirmLabel={copy.remove}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return
          void deleteTask(userId, deleting.id).then(async (result) => {
            setDeleting(null)
            if (result.error) setError(copy.genericError)
            else setNotice(copy.deleted)
            await load()
          })
        }}
      />
      <ConfirmDialog
        open={deletingGoal !== null}
        title={copy.deleteConfirmTitle}
        description={copy.deleteConfirmText}
        confirmLabel={copy.remove}
        onCancel={() => setDeletingGoal(null)}
        onConfirm={() => {
          if (!deletingGoal) return
          void deleteGoal(userId, deletingGoal.id).then(async (result) => {
            setDeletingGoal(null)
            if (result.error) setError(copy.genericError)
            else setNotice(copy.deleted)
            await load()
          })
        }}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Notes: CRUD, pin, search, tags, private attachments, .md export     */
/* ------------------------------------------------------------------ */

export function RealNotes() {
  const ctx = useCtx()
  const { userId, copy } = ctx
  const { subjects, chapters } = useSubjectsChapters(Boolean(userId))
  const [notes, setNotes] = useState<StudyNote[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('all')
  const [pinnedOnly, setPinnedOnly] = useState(false)
  const [selected, setSelected] = useState<StudyNote | null>(null)
  const [attachments, setAttachments] = useState<NoteAttachment[]>([])
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<StudyNote | null>(null)
  const [draft, setDraft] = useState({
    title: '',
    body: '',
    subjectId: '',
    chapterId: '',
    pinned: false,
    tags: '',
  })
  const [deleting, setDeleting] = useState<StudyNote | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const load = useCallback(async () => {
    if (!userId) return
    const result = await listMyNotes(userId)
    if (result.error) {
      setLoadError(true)
      setLoading(false)
      return
    }
    setLoadError(false)
    setNotes(result.data ?? [])
    setLoading(false)
  }, [userId])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!cancelled) await load()
    })()
    return () => {
      cancelled = true
    }
  }, [load])

  const loadAttachments = useCallback(
    async (noteId: string) => {
      if (!userId) return
      const result = await listNoteAttachments(userId, noteId)
      setAttachments(result.data ?? [])
    },
    [userId],
  )

  const filtered = useMemo(
    () => filterNotes(notes, query, subjectFilter, pinnedOnly),
    [notes, query, subjectFilter, pinnedOnly],
  )

  if (!userId) return <LoginGate copy={copy} />
  if (loading) return <DemoLoading variant="real" />
  if (loadError) return <DemoError variant="real" onRetry={() => void load()} />

  const subjectName = (id: string | null) =>
    id
      ? subjectLabel(
          subjects.find((subject) => subject.id === id),
          ctx.language,
        ) || copy.noSubject
      : copy.noSubject

  const openCreate = () => {
    setEditing(null)
    setDraft({
      title: '',
      body: '',
      subjectId: '',
      chapterId: '',
      pinned: false,
      tags: '',
    })
    setEditorOpen(true)
  }

  const openEdit = (note: StudyNote) => {
    setEditing(note)
    setDraft({
      title: note.title,
      body: note.body,
      subjectId: note.subject_id ?? '',
      chapterId: note.chapter_id ?? '',
      pinned: note.pinned,
      tags: note.tags.join(', '),
    })
    setEditorOpen(true)
  }

  const save = async () => {
    const input = {
      title: draft.title,
      body: draft.body,
      subjectId: draft.subjectId || null,
      chapterId: draft.chapterId || null,
      pinned: draft.pinned,
      tags: draft.tags.split(','),
    }
    const result = editing
      ? await updateNote(userId, editing.id, input)
      : await createNote(userId, input)
    if (result.error) {
      setError(copy.required)
      return
    }
    setEditorOpen(false)
    setNotice(copy.saved)
    if (selected && result.data && selected.id === result.data.id)
      setSelected(result.data)
    await load()
  }

  const togglePin = async (note: StudyNote) => {
    const result = await setNotePinned(userId, note.id, !note.pinned)
    if (result.error) {
      setError(copy.genericError)
      return
    }
    if (selected?.id === note.id && result.data) setSelected(result.data)
    await load()
  }

  const selectNote = (note: StudyNote) => {
    setSelected(note)
    void loadAttachments(note.id)
  }

  const onAttach = async (file: File) => {
    if (!selected) return
    if (validateNoteAttachmentFile(file).length > 0) {
      setError(copy.attachmentInvalid)
      return
    }
    const result = await uploadNoteAttachment(userId, selected.id, file)
    if (result.error) {
      setError(copy.genericError)
      return
    }
    setNotice(copy.saved)
    await loadAttachments(selected.id)
  }

  const openAttachment = async (attachment: NoteAttachment) => {
    const result = await signedNoteAttachmentUrl(attachment.storage_path)
    if (result.error || !result.data) {
      setError(copy.genericError)
      return
    }
    window.open(result.data, '_blank', 'noopener,noreferrer')
  }

  const subjectNameById = new Map(
    subjects.map((subject) => [
      subject.id,
      subjectLabel(subject, ctx.language),
    ]),
  )

  return (
    <div>
      <PrivacyNote ctx={ctx} />
      <Notice text={notice} />
      <ErrorNote text={error} />
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <div className="min-w-52 flex-1">
          <FormField
            label={copy.searchPlaceholder}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={copy.searchPlaceholder}
          />
        </div>
        <div className="w-56">
          <SelectField
            label={copy.subject}
            value={subjectFilter}
            onChange={(event) => setSubjectFilter(event.target.value)}
            options={[
              { value: 'all', label: copy.allSubjects },
              ...subjects.map((subject) => ({
                value: subject.id,
                label: subjectLabel(subject, ctx.language),
              })),
            ]}
          />
        </div>
        <label className="flex items-center gap-2 pb-2.5 text-sm font-semibold text-campus-navy">
          <input
            type="checkbox"
            checked={pinnedOnly}
            onChange={(event) => setPinnedOnly(event.target.checked)}
            className="size-4 accent-campus-teal"
          />
          {copy.pinnedOnly}
        </label>
        <Button variant="outline" onClick={() =>
          downloadMarkdown('mes-notes', notesToMarkdown(notes, subjectNameById))
        }>
          {copy.exportAllMarkdown}
        </Button>
        <Button onClick={openCreate}>{copy.addNote}</Button>
      </div>

      {notes.length === 0 ? (
        <DemoEmpty title={copy.emptyNotesTitle} description={copy.emptyNotesText} />
      ) : filtered.length === 0 ? (
        <DemoEmpty title={copy.noResults} description={copy.noResults} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <ul className="space-y-2.5">
            {filtered.map((note) => (
              <li key={note.id}>
                <Card
                  className={cn(
                    'p-4',
                    selected?.id === note.id && 'border-campus-teal/50',
                  )}
                >
                  <button
                    type="button"
                    className="block w-full text-start"
                    onClick={() => selectNote(note)}
                  >
                    <span className="font-semibold text-campus-navy">
                      {note.title}
                    </span>
                    {note.pinned ? (
                      <span className="ms-2">
                        <Badge tone="accent">{copy.pinned}</Badge>
                      </span>
                    ) : null}
                    <span className="mt-1 line-clamp-2 block text-sm leading-6 text-campus-navy/60">
                      {note.body}
                    </span>
                    <span className="mt-1 block text-xs font-semibold text-campus-navy/50">
                      {subjectName(note.subject_id)} ·{' '}
                      {copy.updatedOn.replace(
                        '{date}',
                        formatDate(note.updated_at, ctx.language),
                      )}
                      {note.tags.length > 0
                        ? ` · ${note.tags.join(', ')}`
                        : ''}
                    </span>
                  </button>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void togglePin(note)}
                    >
                      {note.pinned ? copy.unpin : copy.pin}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => openEdit(note)}
                    >
                      {copy.edit}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600 hover:bg-red-50"
                      onClick={() => setDeleting(note)}
                    >
                      {copy.remove}
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>

          <div>
            {selected ? (
              <Card className="p-5">
                <h2 className="text-lg font-bold text-campus-navy">
                  {selected.title}
                </h2>
                <p className="mt-1 text-xs font-semibold text-campus-navy/50">
                  {subjectName(selected.subject_id)}
                  {selected.chapter_id
                    ? ` · ${chapterLabel(chapters.find((c) => c.id === selected.chapter_id), ctx.language)}`
                    : ''}
                </p>
                <pre className="mt-4 whitespace-pre-wrap font-sans text-sm leading-7 text-campus-navy/80">
                  {selected.body}
                </pre>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      downloadMarkdown(
                        selected.title,
                        noteToMarkdown(
                          selected,
                          subjectName(selected.subject_id),
                        ),
                      )
                    }
                  >
                    {copy.exportMarkdown}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {copy.attachFile}
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md,application/pdf,image/*,text/plain,text/markdown"
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      if (file) void onAttach(file)
                      event.target.value = ''
                    }}
                  />
                </div>
                <p className="mt-2 text-xs leading-5 text-campus-navy/50">
                  {copy.attachmentNote}
                </p>
                <h3 className="mt-5 text-sm font-bold text-campus-navy">
                  {copy.attachments}
                </h3>
                {attachments.length === 0 ? (
                  <p className="mt-1 text-sm text-campus-navy/55">
                    {copy.noAttachments}
                  </p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {attachments.map((attachment) => (
                      <li
                        key={attachment.id}
                        className="flex flex-wrap items-center gap-2 rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
                      >
                        <span className="min-w-0 flex-1 truncate font-semibold text-campus-navy">
                          {attachment.file_name ?? attachment.storage_path}
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void openAttachment(attachment)}
                        >
                          {copy.openAttachment}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => {
                            void deleteNoteAttachment(userId, attachment).then(
                              async (result) => {
                                if (result.error) setError(copy.genericError)
                                else setNotice(copy.deleted)
                                await loadAttachments(selected.id)
                              },
                            )
                          }}
                        >
                          {copy.remove}
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            ) : (
              <DemoEmpty
                title={copy.notesTitle}
                description={copy.emptyNotesText}
              />
            )}
          </div>
        </div>
      )}

      <Modal
        open={editorOpen}
        title={editing ? copy.edit : copy.addNote}
        onClose={() => setEditorOpen(false)}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditorOpen(false)}>
              {copy.cancel}
            </Button>
            <Button onClick={() => void save()}>{copy.save}</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FormField
              label={copy.noteTitle}
              value={draft.title}
              onChange={(event) =>
                setDraft({ ...draft, title: event.target.value })
              }
            />
          </div>
          <div className="sm:col-span-2">
            <TextareaField
              label={copy.noteBody}
              hint={copy.noteBodyHint}
              rows={10}
              value={draft.body}
              onChange={(event) =>
                setDraft({ ...draft, body: event.target.value })
              }
            />
          </div>
          <SubjectChapterFields
            ctx={ctx}
            subjects={subjects}
            chapters={chapters}
            subjectId={draft.subjectId}
            chapterId={draft.chapterId}
            onSubject={(value) => setDraft({ ...draft, subjectId: value })}
            onChapter={(value) => setDraft({ ...draft, chapterId: value })}
          />
          <FormField
            label={copy.tags}
            value={draft.tags}
            onChange={(event) =>
              setDraft({ ...draft, tags: event.target.value })
            }
          />
          <label className="flex items-center gap-2 text-sm font-semibold text-campus-navy">
            <input
              type="checkbox"
              checked={draft.pinned}
              onChange={(event) =>
                setDraft({ ...draft, pinned: event.target.checked })
              }
              className="size-4 accent-campus-teal"
            />
            {copy.pinned}
          </label>
        </div>
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title={copy.deleteConfirmTitle}
        description={copy.deleteConfirmText}
        confirmLabel={copy.remove}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return
          void deleteNote(userId, deleting.id).then(async (result) => {
            setDeleting(null)
            if (result.error) setError(copy.genericError)
            else {
              setNotice(copy.deleted)
              if (selected?.id === deleting.id) setSelected(null)
            }
            await load()
          })
        }}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Flashcards: decks/cards CRUD + SRS study queue                       */
/* ------------------------------------------------------------------ */

const SRS_GRADES: SrsGrade[] = ['again', 'hard', 'good', 'easy']

export function RealFlashcards() {
  const ctx = useCtx()
  const { userId, copy } = ctx
  const { subjects, chapters } = useSubjectsChapters(Boolean(userId))
  const [decks, setDecks] = useState<FlashcardDeck[]>([])
  const [cards, setCards] = useState<Flashcard[]>([])
  const [reviewsCount, setReviewsCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('all')
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null)
  const [deckEditorOpen, setDeckEditorOpen] = useState(false)
  const [editingDeck, setEditingDeck] = useState<FlashcardDeck | null>(null)
  const [deckDraft, setDeckDraft] = useState({
    title: '',
    description: '',
    subjectId: '',
    chapterId: '',
  })
  const [cardEditorOpen, setCardEditorOpen] = useState(false)
  const [editingCard, setEditingCard] = useState<Flashcard | null>(null)
  const [cardDraft, setCardDraft] = useState({ front: '', back: '' })
  const [deletingDeck, setDeletingDeck] = useState<FlashcardDeck | null>(null)
  const [deletingCard, setDeletingCard] = useState<Flashcard | null>(null)
  const [shuffle, setShuffle] = useState(false)
  const [dueOnly, setDueOnly] = useState(true)
  const [studyQueue, setStudyQueue] = useState<string[]>([])
  const [studyIndex, setStudyIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [studyActive, setStudyActive] = useState(false)
  const [studyFinished, setStudyFinished] = useState(false)
  const [sessionReviews, setSessionReviews] = useState(0)
  const [lastInterval, setLastInterval] = useState<number | null>(null)
  const reviewIdRef = useRef<string>(uuid())

  const load = useCallback(async () => {
    if (!userId) return
    const [decksR, cardsR, reviewsR] = await Promise.all([
      listMyDecks(userId),
      listMyCards(userId),
      listMyReviews(userId),
    ])
    if (decksR.error) {
      setLoadError(true)
      setLoading(false)
      return
    }
    setLoadError(false)
    setDecks(decksR.data ?? [])
    setCards(cardsR.data ?? [])
    setReviewsCount((reviewsR.data ?? []).length)
    setLoading(false)
  }, [userId])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!cancelled) await load()
    })()
    return () => {
      cancelled = true
    }
  }, [load])

  const [now] = useState(() => new Date())
  const deckCards = useMemo(
    () =>
      cards
        .filter((card) => card.deck_id === selectedDeckId)
        .sort(
          (a, b) =>
            a.position - b.position || a.created_at.localeCompare(b.created_at),
        ),
    [cards, selectedDeckId],
  )
  const filteredDecks = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return decks.filter((deck) => {
      if (subjectFilter !== 'all' && deck.subject_id !== subjectFilter)
        return false
      if (!normalized) return true
      const inCards = cards.some(
        (card) =>
          card.deck_id === deck.id &&
          `${card.front} ${card.back}`.toLowerCase().includes(normalized),
      )
      return deck.title.toLowerCase().includes(normalized) || inCards
    })
  }, [decks, cards, query, subjectFilter])

  if (!userId) return <LoginGate copy={copy} />
  if (loading) return <DemoLoading variant="real" />
  if (loadError) return <DemoError variant="real" onRetry={() => void load()} />

  const subjectName = (id: string | null) =>
    id
      ? subjectLabel(
          subjects.find((subject) => subject.id === id),
          ctx.language,
        ) || copy.noSubject
      : copy.noSubject

  const saveDeck = async () => {
    const input = {
      title: deckDraft.title,
      description: deckDraft.description || null,
      subjectId: deckDraft.subjectId || null,
      chapterId: deckDraft.chapterId || null,
    }
    const result = editingDeck
      ? await updateDeck(userId, editingDeck.id, input)
      : await createDeck(userId, input)
    if (result.error) {
      setError(copy.required)
      return
    }
    setDeckEditorOpen(false)
    setNotice(copy.saved)
    if (result.data) setSelectedDeckId(result.data.id)
    await load()
  }

  const saveCard = async () => {
    if (!selectedDeckId) return
    const input = {
      front: cardDraft.front,
      back: cardDraft.back,
      subjectId: editingCard?.subject_id ?? null,
      position: editingCard?.position ?? deckCards.length,
    }
    const result = editingCard
      ? await updateCard(userId, editingCard.id, input)
      : await createCard(userId, selectedDeckId, input)
    if (result.error) {
      setError(copy.required)
      return
    }
    setCardEditorOpen(false)
    setNotice(copy.saved)
    await load()
  }

  const startStudy = () => {
    const queue = buildStudyQueue(deckCards, {
      now: new Date(),
      shuffle,
      dueOnly,
    })
    if (queue.length === 0) return
    setStudyQueue(queue.map((card) => card.id))
    setStudyIndex(0)
    setFlipped(false)
    setSessionReviews(0)
    setLastInterval(null)
    setStudyFinished(false)
    setStudyActive(true)
    reviewIdRef.current = uuid()
  }

  const studyCard = studyActive
    ? (cards.find((card) => card.id === studyQueue[studyIndex]) ?? null)
    : null

  const grade = async (value: SrsGrade) => {
    if (!studyCard) return
    const quality = SRS_GRADE_QUALITY[value]
    // Preview only; the RPC applies the exact same rules server-side.
    setLastInterval(applySrsReview(cardSrsState(studyCard), quality).intervalDays)
    const result = await reviewCard(
      studyCard.id,
      quality,
      reviewIdRef.current,
    )
    if (result.error || !result.data) {
      setError(copy.genericError)
      return
    }
    setCards((current) =>
      current.map((card) =>
        card.id === result.data?.id ? (result.data as Flashcard) : card,
      ),
    )
    setReviewsCount((count) => count + 1)
    setSessionReviews((count) => count + 1)
    setFlipped(false)
    reviewIdRef.current = uuid()
    if (studyIndex + 1 >= studyQueue.length) {
      setStudyFinished(true)
      setStudyActive(false)
      await load()
    } else {
      setStudyIndex((index) => index + 1)
    }
  }

  return (
    <div>
      <PrivacyNote ctx={ctx} />
      <Notice text={notice} />
      <ErrorNote text={error} />
      <p className="mb-5 text-sm leading-6 text-campus-navy/60">
        {copy.srsNote}{' '}
        {copy.reviewedCount.replace('{count}', String(reviewsCount))}
      </p>
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <div className="min-w-52 flex-1">
          <FormField
            label={copy.searchPlaceholder}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={copy.searchPlaceholder}
          />
        </div>
        <div className="w-56">
          <SelectField
            label={copy.subject}
            value={subjectFilter}
            onChange={(event) => setSubjectFilter(event.target.value)}
            options={[
              { value: 'all', label: copy.allSubjects },
              ...subjects.map((subject) => ({
                value: subject.id,
                label: subjectLabel(subject, ctx.language),
              })),
            ]}
          />
        </div>
        <Button
          onClick={() => {
            setEditingDeck(null)
            setDeckDraft({
              title: '',
              description: '',
              subjectId: '',
              chapterId: '',
            })
            setDeckEditorOpen(true)
          }}
        >
          {copy.addDeck}
        </Button>
      </div>

      {decks.length === 0 ? (
        <DemoEmpty title={copy.emptyDecksTitle} description={copy.emptyDecksText} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <ul className="space-y-2.5">
            {filteredDecks.map((deck) => {
              const own = cards.filter((card) => card.deck_id === deck.id)
              const due = own.filter((card) => isCardDue(card, now)).length
              return (
                <li key={deck.id}>
                  <Card
                    className={cn(
                      'p-4',
                      selectedDeckId === deck.id && 'border-campus-teal/50',
                    )}
                  >
                    <button
                      type="button"
                      className="block w-full text-start"
                      onClick={() => setSelectedDeckId(deck.id)}
                    >
                      <span className="font-semibold text-campus-navy">
                        {deck.title}
                      </span>
                      <span className="mt-1 block text-xs font-semibold text-campus-navy/50">
                        {subjectName(deck.subject_id)} ·{' '}
                        {copy.cardsCount.replace(
                          '{count}',
                          String(own.length),
                        )}{' '}
                        · {copy.dueCount.replace('{count}', String(due))}
                      </span>
                      {deck.description ? (
                        <span className="mt-1 block text-sm leading-6 text-campus-navy/60">
                          {deck.description}
                        </span>
                      ) : null}
                    </button>
                    <div className="mt-2 flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setEditingDeck(deck)
                          setDeckDraft({
                            title: deck.title,
                            description: deck.description ?? '',
                            subjectId: deck.subject_id ?? '',
                            chapterId: deck.chapter_id ?? '',
                          })
                          setDeckEditorOpen(true)
                        }}
                      >
                        {copy.edit}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-600 hover:bg-red-50"
                        onClick={() => setDeletingDeck(deck)}
                      >
                        {copy.remove}
                      </Button>
                    </div>
                  </Card>
                </li>
              )
            })}
          </ul>

          <div>
            {!selectedDeckId ? (
              <DemoEmpty title={copy.flashcardsTitle} description={copy.selectDeck} />
            ) : studyActive && studyCard ? (
              <Card className="p-6 text-center">
                <p className="text-xs font-bold uppercase tracking-wide text-campus-navy/45">
                  {studyIndex + 1} / {studyQueue.length}
                </p>
                <p className="mt-4 text-xl font-bold leading-8 text-campus-navy">
                  {studyCard.front}
                </p>
                {flipped ? (
                  <>
                    <p className="mt-4 rounded-xl bg-campus-surface p-4 text-base leading-7 text-campus-navy/80">
                      {studyCard.back}
                    </p>
                    <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {SRS_GRADES.map((value) => (
                        <Button
                          key={value}
                          variant={value === 'again' ? 'outline' : 'primary'}
                          onClick={() => void grade(value)}
                        >
                          <span>
                            {copy.grades[value]}
                            <span className="block text-[11px] font-medium opacity-75">
                              {copy.gradeHints[value]}
                            </span>
                          </span>
                        </Button>
                      ))}
                    </div>
                  </>
                ) : (
                  <Button className="mt-6" onClick={() => setFlipped(true)}>
                    {copy.showAnswer}
                  </Button>
                )}
                {lastInterval !== null ? (
                  <p className="mt-4 text-xs font-semibold text-campus-navy/55">
                    {copy.nextReviewIn.replace('{days}', String(lastInterval))}
                  </p>
                ) : null}
                <Button
                  size="sm"
                  variant="ghost"
                  className="mt-4"
                  onClick={() => setStudyActive(false)}
                >
                  {copy.stopStudy}
                </Button>
              </Card>
            ) : (
              <Card className="p-5">
                {studyFinished ? (
                  <p
                    role="status"
                    className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"
                  >
                    {copy.studyFinished.replace(
                      '{count}',
                      String(sessionReviews),
                    )}
                  </p>
                ) : null}
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 text-sm font-semibold text-campus-navy">
                    <input
                      type="checkbox"
                      checked={dueOnly}
                      onChange={(event) => setDueOnly(event.target.checked)}
                      className="size-4 accent-campus-teal"
                    />
                    {copy.studyDueOnly}
                  </label>
                  <label className="flex items-center gap-2 text-sm font-semibold text-campus-navy">
                    <input
                      type="checkbox"
                      checked={shuffle}
                      onChange={(event) => setShuffle(event.target.checked)}
                      className="size-4 accent-campus-teal"
                    />
                    {copy.shuffle}
                  </label>
                  <span className="ms-auto flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditingCard(null)
                        setCardDraft({ front: '', back: '' })
                        setCardEditorOpen(true)
                      }}
                    >
                      {copy.addCard}
                    </Button>
                    <Button size="sm" onClick={startStudy}>
                      {copy.study}
                    </Button>
                  </span>
                </div>
                {deckCards.length === 0 ? (
                  <p className="mt-4 text-sm text-campus-navy/55">
                    {copy.noCards}
                  </p>
                ) : (
                  <ul className="mt-4 space-y-2">
                    {deckCards.map((card) => (
                      <li
                        key={card.id}
                        className="rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
                      >
                        <p className="font-semibold text-campus-navy">
                          {card.front}
                        </p>
                        <p className="mt-0.5 text-campus-navy/60">{card.back}</p>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-campus-navy/50">
                          <span>
                            {isCardDue(card, now)
                              ? copy.dueCount.replace('{count}', '1')
                              : formatDate(card.due_at, ctx.language)}
                          </span>
                          <span>
                            EF {Number(card.ease_factor).toFixed(2)} ·{' '}
                            {card.interval_days}j · ×{card.repetitions}
                          </span>
                          <span className="ms-auto flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setEditingCard(card)
                                setCardDraft({
                                  front: card.front,
                                  back: card.back,
                                })
                                setCardEditorOpen(true)
                              }}
                            >
                              {copy.edit}
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-red-600 hover:bg-red-50"
                              onClick={() => setDeletingCard(card)}
                            >
                              {copy.remove}
                            </Button>
                          </span>
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            )}
          </div>
        </div>
      )}

      <Modal
        open={deckEditorOpen}
        title={editingDeck ? copy.edit : copy.addDeck}
        onClose={() => setDeckEditorOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeckEditorOpen(false)}>
              {copy.cancel}
            </Button>
            <Button onClick={() => void saveDeck()}>{copy.save}</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FormField
              label={copy.deckTitle}
              value={deckDraft.title}
              onChange={(event) =>
                setDeckDraft({ ...deckDraft, title: event.target.value })
              }
            />
          </div>
          <div className="sm:col-span-2">
            <TextareaField
              label={copy.deckDescription}
              value={deckDraft.description}
              onChange={(event) =>
                setDeckDraft({ ...deckDraft, description: event.target.value })
              }
            />
          </div>
          <SubjectChapterFields
            ctx={ctx}
            subjects={subjects}
            chapters={chapters}
            subjectId={deckDraft.subjectId}
            chapterId={deckDraft.chapterId}
            onSubject={(value) =>
              setDeckDraft({ ...deckDraft, subjectId: value })
            }
            onChapter={(value) =>
              setDeckDraft({ ...deckDraft, chapterId: value })
            }
          />
        </div>
      </Modal>

      <Modal
        open={cardEditorOpen}
        title={editingCard ? copy.edit : copy.addCard}
        onClose={() => setCardEditorOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setCardEditorOpen(false)}>
              {copy.cancel}
            </Button>
            <Button onClick={() => void saveCard()}>{copy.save}</Button>
          </>
        }
      >
        <div className="grid gap-4">
          <TextareaField
            label={copy.cardFront}
            value={cardDraft.front}
            onChange={(event) =>
              setCardDraft({ ...cardDraft, front: event.target.value })
            }
          />
          <TextareaField
            label={copy.cardBack}
            value={cardDraft.back}
            onChange={(event) =>
              setCardDraft({ ...cardDraft, back: event.target.value })
            }
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={deletingDeck !== null}
        title={copy.deleteConfirmTitle}
        description={copy.deleteConfirmText}
        confirmLabel={copy.remove}
        onCancel={() => setDeletingDeck(null)}
        onConfirm={() => {
          if (!deletingDeck) return
          void deleteDeck(userId, deletingDeck.id).then(async (result) => {
            setDeletingDeck(null)
            if (result.error) setError(copy.genericError)
            else {
              setNotice(copy.deleted)
              if (selectedDeckId === deletingDeck.id)
                setSelectedDeckId(null)
            }
            await load()
          })
        }}
      />
      <ConfirmDialog
        open={deletingCard !== null}
        title={copy.deleteConfirmTitle}
        description={copy.deleteConfirmText}
        confirmLabel={copy.remove}
        onCancel={() => setDeletingCard(null)}
        onConfirm={() => {
          if (!deletingCard) return
          void deleteCard(userId, deletingCard.id).then(async (result) => {
            setDeletingCard(null)
            if (result.error) setError(copy.genericError)
            else setNotice(copy.deleted)
            await load()
          })
        }}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Calendar: month/week/list over derived real items + own reminders   */
/* ------------------------------------------------------------------ */

function startOfWeekMonday(date: Date): Date {
  const copyDate = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  copyDate.setDate(copyDate.getDate() - ((copyDate.getDay() + 6) % 7))
  return copyDate
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

function dateIsoLocal(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

const SOURCE_TONES: Record<
  DerivedCalendarItem['source'],
  'blue' | 'teal' | 'accent' | 'navy'
> = {
  task: 'navy',
  session: 'teal',
  timetable_entry: 'blue',
  exam_paper: 'accent',
  announcement: 'blue',
}

export function RealCalendar() {
  const ctx = useCtx()
  const { userId, copy } = ctx
  const [view, setView] = useState<'month' | 'week' | 'list'>('month')
  const [cursor, setCursor] = useState<Date>(() => new Date())
  const [items, setItems] = useState<DerivedCalendarItem[]>([])
  const [reminders, setReminders] = useState<CalendarReminder[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [todayIso] = useState(() => dateIsoLocal(new Date()))
  const [sourceFilter, setSourceFilter] = useState<
    DerivedCalendarItem['source'] | 'all'
  >('all')

  const range = useMemo(() => {
    if (view === 'month') {
      const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
      const start = startOfWeekMonday(first)
      return { from: start, to: addDays(start, 41) }
    }
    if (view === 'week') {
      const start = startOfWeekMonday(cursor)
      return { from: start, to: addDays(start, 6) }
    }
    const start = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate())
    return { from: start, to: addDays(start, 30) }
  }, [view, cursor])

  const load = useCallback(async () => {
    if (!userId) return
    const [sourcesR, remindersR] = await Promise.all([
      listDerivedCalendarSources(userId),
      listMyCalendarReminders(userId),
    ])
    if (sourcesR.error || !sourcesR.data) {
      setLoadError(true)
      setLoading(false)
      return
    }
    setLoadError(false)
    setItems(
      mergeDerivedCalendarItems(sourcesR.data, range.from, range.to),
    )
    setReminders(remindersR.data ?? [])
    setLoading(false)
  }, [userId, range])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!cancelled) await load()
    })()
    return () => {
      cancelled = true
    }
  }, [load])

  const visible = useMemo(
    () =>
      sourceFilter === 'all'
        ? items
        : items.filter((item) => item.source === sourceFilter),
    [items, sourceFilter],
  )
  const byDate = useMemo(() => {
    const map = new Map<string, DerivedCalendarItem[]>()
    for (const item of visible) {
      const key = item.startsAt.slice(0, 10)
      const list = map.get(key) ?? []
      list.push(item)
      map.set(key, list)
    }
    return map
  }, [visible])

  if (!userId) return <LoginGate copy={copy} />
  if (loading) return <DemoLoading variant="real" />
  if (loadError) return <DemoError variant="real" onRetry={() => void load()} />

  const shift = (direction: 1 | -1) => {
    if (view === 'month') {
      setCursor(
        new Date(cursor.getFullYear(), cursor.getMonth() + direction, 1),
      )
    } else if (view === 'week') {
      setCursor(addDays(cursor, direction * 7))
    } else {
      setCursor(addDays(cursor, direction * 30))
    }
  }

  const periodLabel = new Intl.DateTimeFormat(
    ctx.language === 'ar' ? 'ar-TN' : 'fr-FR',
    { month: 'long', year: 'numeric' },
  ).format(cursor)

  const addReminder = async (item: DerivedCalendarItem) => {
    if (item.source === 'session') return
    const remindAt = new Date(
      Date.parse(item.startsAt) - 60 * 60 * 1000,
    ).toISOString()
    const result = await createCalendarReminder(
      userId,
      item.source,
      item.sourceId,
      remindAt,
    )
    if (result.error) {
      setError(
        result.error.includes('duplicate') ||
          result.error.includes('unique')
          ? copy.reminderExists
          : copy.genericError,
      )
      return
    }
    setNotice(copy.reminderSet)
    await load()
  }

  const renderItem = (item: DerivedCalendarItem, showDate = false) => (
    <li
      key={item.id}
      className="rounded-xl border border-campus-navy/10 bg-campus-white p-3.5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={SOURCE_TONES[item.source]}>
          {copy.sources[item.source]}
        </Badge>
        <span className="text-xs font-semibold text-campus-navy/50">
          {item.allDay
            ? `${copy.allDay} · ${formatDate(item.startsAt, ctx.language)}`
            : formatDateTime(item.startsAt, ctx.language)}
          {showDate ? '' : ''}
          {item.location ? ` · ${item.location}` : ''}
        </span>
      </div>
      <p className="mt-2 text-sm font-bold text-campus-navy">
        {ctx.language === 'ar' ? item.titleAr : item.titleFr}
      </p>
      {item.source !== 'task' && item.source !== 'session' ? (
        <p className="mt-1 text-xs leading-5 text-campus-navy/50">
          {copy.derivedReadOnly}
        </p>
      ) : null}
      <div className="mt-2 flex flex-wrap gap-2">
        <Link
          to={item.href}
          className="text-xs font-bold text-campus-blue hover:text-campus-navy"
        >
          {copy.openSource} →
        </Link>
        {item.source !== 'session' ? (
          <button
            type="button"
            className="text-xs font-bold text-campus-teal hover:text-campus-navy"
            onClick={() => void addReminder(item)}
          >
            {copy.addReminder}
          </button>
        ) : null}
      </div>
    </li>
  )

  const cells: Date[] =
    view === 'month'
      ? Array.from({ length: 42 }, (_, index) => addDays(range.from, index))
      : view === 'week'
        ? Array.from({ length: 7 }, (_, index) => addDays(range.from, index))
        : []
  const weekdayShort = (date: Date) =>
    new Intl.DateTimeFormat(ctx.language === 'ar' ? 'ar-TN' : 'fr-FR', {
      weekday: 'short',
    }).format(date)

  return (
    <div>
      <PrivacyNote ctx={ctx} />
      <Notice text={notice} />
      <ErrorNote text={error} />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="flex gap-1" role="tablist" aria-label={copy.calendarTitle}>
          {(['month', 'week', 'list'] as const).map((candidate) => (
            <button
              key={candidate}
              type="button"
              role="tab"
              aria-selected={view === candidate}
              onClick={() => setView(candidate)}
              className={
                view === candidate
                  ? 'rounded-full bg-campus-navy px-3.5 py-1.5 text-xs font-bold text-white'
                  : 'rounded-full border border-campus-navy/15 bg-campus-white px-3.5 py-1.5 text-xs font-semibold text-campus-navy/70 hover:bg-campus-navy/5'
              }
            >
              {copy.views[candidate]}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => shift(-1)}>
            {copy.previous}
          </Button>
          <span className="min-w-36 text-center text-sm font-bold capitalize text-campus-navy">
            {periodLabel}
          </span>
          <Button size="sm" variant="outline" onClick={() => shift(1)}>
            {copy.next}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setCursor(new Date())}
          >
            {copy.today}
          </Button>
        </div>
        <div className="ms-auto w-56">
          <SelectField
            label={copy.calendarTitle}
            value={sourceFilter}
            onChange={(event) =>
              setSourceFilter(
                event.target.value as DerivedCalendarItem['source'] | 'all',
              )
            }
            options={[
              { value: 'all', label: copy.dueFilters.all },
              ...Object.entries(copy.sources).map(([value, label]) => ({
                value,
                label,
              })),
            ]}
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <DemoEmpty
          title={copy.emptyCalendarTitle}
          description={copy.emptyCalendarText}
        />
      ) : view === 'list' ? (
        <ul className="space-y-2.5">
          {visible.map((item) => renderItem(item, true))}
        </ul>
      ) : (
        <div className="overflow-x-auto">
          <div className="grid min-w-[640px] grid-cols-7 gap-1.5">
            {cells.slice(0, 7).map((date) => (
              <p
                key={`head-${dateIsoLocal(date)}`}
                className="px-1 pb-1 text-center text-xs font-bold capitalize text-campus-navy/50"
              >
                {weekdayShort(date)}
              </p>
            ))}
            {cells.map((date) => {
              const key = dateIsoLocal(date)
              const dayItems = byDate.get(key) ?? []
              const inMonth =
                view !== 'month' || date.getMonth() === cursor.getMonth()
              return (
                <div
                  key={key}
                  className={cn(
                    'min-h-24 rounded-xl border p-2',
                    key === todayIso
                      ? 'border-campus-teal/60 bg-campus-teal/5'
                      : 'border-campus-navy/10 bg-campus-white',
                    !inMonth && 'opacity-45',
                  )}
                >
                  <p className="text-xs font-bold text-campus-navy/60">
                    {date.getDate()}
                  </p>
                  <ul className="mt-1 space-y-1">
                    {dayItems.slice(0, 3).map((item) => (
                      <li key={item.id}>
                        <Link
                          to={item.href}
                          className="block truncate rounded-md bg-campus-surface px-1.5 py-1 text-[11px] font-semibold text-campus-navy hover:bg-campus-blue/10"
                          title={
                            ctx.language === 'ar' ? item.titleAr : item.titleFr
                          }
                        >
                          {ctx.language === 'ar' ? item.titleAr : item.titleFr}
                        </Link>
                      </li>
                    ))}
                    {dayItems.length > 3 ? (
                      <li className="px-1 text-[11px] font-semibold text-campus-navy/50">
                        +{dayItems.length - 3}
                      </li>
                    ) : null}
                  </ul>
                </div>
              )
            })}
          </div>
          <ul className="mt-5 space-y-2.5">
            {visible.slice(0, 20).map((item) => renderItem(item, true))}
          </ul>
        </div>
      )}

      <Card className="mt-8 p-5">
        <h2 className="text-base font-bold text-campus-navy">
          {copy.myReminders}
        </h2>
        <p className="mt-1 text-xs leading-5 text-campus-navy/55">
          {copy.reminderPendingNote}
        </p>
        {reminders.length === 0 ? (
          <p className="mt-2 text-sm text-campus-navy/55">{copy.noReminders}</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {reminders.map((reminder) => (
              <li
                key={reminder.id}
                className="flex flex-wrap items-center gap-2 rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
              >
                <Badge tone="blue">{copy.sources[reminder.source_type]}</Badge>
                <span className="font-semibold text-campus-navy">
                  {formatDateTime(reminder.remind_at, ctx.language)}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="ms-auto text-red-600 hover:bg-red-50"
                  onClick={() => {
                    void deleteCalendarReminder(userId, reminder.id).then(
                      async (result) => {
                        if (result.error) setError(copy.genericError)
                        else setNotice(copy.deleted)
                        await load()
                      },
                    )
                  }}
                >
                  {copy.remove}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Dashboard widgets (real mode) + summary hook                        */
/* ------------------------------------------------------------------ */

function WidgetEmpty({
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

function useOwnData<T>(
  loader: (userId: string) => Promise<{ data: T | null; error: string | null }>,
  fallback: T,
) {
  const ctx = useCtx()
  const [data, setData] = useState<T>(fallback)
  const [loading, setLoading] = useState(true)
  const reload = useCallback(async () => {
    if (!ctx.userId) {
      setLoading(false)
      return
    }
    const result = await loader(ctx.userId)
    if (result.data !== null) setData(result.data)
    setLoading(false)
    // loader identity is the caller's responsibility (module functions)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx.userId])
  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!cancelled) await reload()
    })()
    return () => {
      cancelled = true
    }
  }, [reload])
  return { ctx, data, loading, reload }
}

export function RealTasksWidget() {
  const { ctx, data: tasks, reload } = useOwnData<StudyTask[]>(
    (userId) => listMyTasks(userId),
    [],
  )
  const { copy } = ctx
  const shown = [
    ...tasks.filter((task) => task.status !== 'done'),
    ...tasks.filter((task) => task.status === 'done'),
  ].slice(0, 4)
  return (
    <WidgetCard
      title={copy.widgetTasks}
      to="/modules/planner"
      linkLabel={copy.viewAll}
    >
      {!ctx.userId || shown.length === 0 ? (
        <WidgetEmpty
          message={copy.emptyTasksText}
          actionLabel={copy.addTask}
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
                  checked={task.status === 'done'}
                  aria-label={
                    task.status === 'done' ? copy.markUndone : copy.markDone
                  }
                  onChange={() => {
                    void completeTask(task.id, task.status !== 'done').then(
                      () => reload(),
                    )
                  }}
                  className="mt-0.5 size-4 shrink-0 accent-campus-teal"
                />
                <span
                  className={cn(
                    'min-w-0 flex-1 font-semibold leading-5 text-campus-navy',
                    task.status === 'done' &&
                      'text-campus-navy/45 line-through',
                  )}
                >
                  {task.title}
                </span>
              </div>
              <p className="mt-1 ps-7 text-xs font-semibold text-campus-navy/55">
                {task.due_at
                  ? formatDateTime(task.due_at, ctx.language)
                  : copy.noDueDate}
              </p>
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  )
}

export function RealNotesWidget() {
  const { ctx, data: notes } = useOwnData<StudyNote[]>(
    (userId) => listMyNotes(userId),
    [],
  )
  const { copy } = ctx
  return (
    <WidgetCard
      title={copy.widgetNotes}
      to="/modules/notes"
      linkLabel={copy.viewAll}
    >
      {!ctx.userId || notes.length === 0 ? (
        <WidgetEmpty
          message={copy.emptyNotesText}
          actionLabel={copy.addNote}
          to="/modules/notes"
        />
      ) : (
        <ul className="space-y-2">
          {notes.slice(0, 3).map((note) => (
            <li key={note.id}>
              <Link
                to="/modules/notes"
                className="block rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm font-semibold text-campus-navy hover:bg-campus-blue/5"
              >
                {note.title}
                {note.pinned ? (
                  <span className="ms-2">
                    <Badge tone="accent">{copy.pinned}</Badge>
                  </span>
                ) : null}
                <span className="mt-0.5 block text-xs font-normal text-campus-navy/50">
                  {formatDate(note.updated_at, ctx.language)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  )
}

export function RealFlashcardsWidget() {
  const ctx = useCtx()
  const [decks, setDecks] = useState<FlashcardDeck[]>([])
  const [cards, setCards] = useState<Flashcard[]>([])
  useEffect(() => {
    if (!ctx.userId) return
    let cancelled = false
    void (async () => {
      const [decksR, cardsR] = await Promise.all([
        listMyDecks(ctx.userId as string),
        listMyCards(ctx.userId as string),
      ])
      if (cancelled) return
      setDecks(decksR.data ?? [])
      setCards(cardsR.data ?? [])
    })()
    return () => {
      cancelled = true
    }
  }, [ctx.userId])
  const { copy } = ctx
  const due = cards.filter((card) => isCardDue(card, new Date())).length
  return (
    <WidgetCard
      title={copy.widgetFlashcards}
      to="/modules/flashcards"
      linkLabel={copy.viewAll}
    >
      {!ctx.userId || decks.length === 0 ? (
        <WidgetEmpty
          message={copy.emptyDecksText}
          actionLabel={copy.addDeck}
          to="/modules/flashcards"
        />
      ) : (
        <>
          <p className="text-sm text-campus-navy/65">
            {copy.cardsCount.replace('{count}', String(cards.length))} ·{' '}
            {copy.dueCount.replace('{count}', String(due))}
          </p>
          <ul className="mt-3 space-y-2">
            {decks.slice(0, 3).map((deck) => {
              const own = cards.filter((card) => card.deck_id === deck.id)
              const ownDue = own.filter((card) =>
                isCardDue(card, new Date()),
              ).length
              return (
                <li
                  key={deck.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
                >
                  <span className="min-w-0 truncate font-semibold text-campus-navy">
                    {deck.title}
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-campus-navy/55">
                    {copy.dueCount.replace('{count}', String(ownDue))} /{' '}
                    {own.length}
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

export function RealPomodoroWidget() {
  const { copy } = useCtx()
  return (
    <WidgetCard
      title={copy.widgetPomodoro}
      to="/modules/planner"
      linkLabel={copy.viewAll}
    >
      <RealPomodoroPanel compact />
    </WidgetCard>
  )
}

export function RealCalendarWidget() {
  const ctx = useCtx()
  const [items, setItems] = useState<DerivedCalendarItem[]>([])
  useEffect(() => {
    if (!ctx.userId) return
    let cancelled = false
    void (async () => {
      const result = await listDerivedCalendarSources(ctx.userId as string)
      if (cancelled || !result.data) return
      const from = new Date()
      setItems(
        mergeDerivedCalendarItems(
          result.data,
          from,
          addDays(from, 30),
        ).slice(0, 5),
      )
    })()
    return () => {
      cancelled = true
    }
  }, [ctx.userId])
  const { copy } = ctx
  return (
    <WidgetCard
      title={copy.widgetCalendar}
      to="/modules/calendrier"
      linkLabel={copy.viewAll}
    >
      {!ctx.userId || items.length === 0 ? (
        <WidgetEmpty
          message={copy.emptyCalendarText}
          actionLabel={copy.calendarTitle}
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
                {ctx.language === 'ar' ? item.titleAr : item.titleFr}
              </span>
              <span className="flex shrink-0 items-center gap-2">
                <Badge tone={SOURCE_TONES[item.source]}>
                  {copy.sources[item.source]}
                </Badge>
                <span className="text-xs font-semibold text-campus-navy/55">
                  {formatDate(item.startsAt, ctx.language)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  )
}

export function RealMonthCalendarWidget() {
  const ctx = useCtx()
  const [cursor, setCursor] = useState(() => {
    const nowDate = new Date()
    return new Date(nowDate.getFullYear(), nowDate.getMonth(), 1)
  })
  const [items, setItems] = useState<DerivedCalendarItem[]>([])
  useEffect(() => {
    if (!ctx.userId) return
    let cancelled = false
    void (async () => {
      const result = await listDerivedCalendarSources(ctx.userId as string)
      if (cancelled || !result.data) return
      const start = startOfWeekMonday(cursor)
      setItems(
        mergeDerivedCalendarItems(result.data, start, addDays(start, 41)),
      )
    })()
    return () => {
      cancelled = true
    }
  }, [ctx.userId, cursor])
  const { copy } = ctx
  const daysWithItems = new Set(items.map((item) => item.startsAt.slice(0, 10)))
  const start = startOfWeekMonday(cursor)
  const cells = Array.from({ length: 42 }, (_, index) => addDays(start, index))
  const [todayIso] = useState(() => dateIsoLocal(new Date()))
  const monthLabel = new Intl.DateTimeFormat(
    ctx.language === 'ar' ? 'ar-TN' : 'fr-FR',
    { month: 'long', year: 'numeric' },
  ).format(cursor)
  return (
    <WidgetCard
      title={copy.widgetCalendar}
      to="/modules/calendrier"
      linkLabel={copy.viewAll}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label={copy.previous}
          className="rounded-lg px-2 py-1 text-sm font-bold text-campus-blue hover:bg-campus-blue/10"
          onClick={() =>
            setCursor(
              new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1),
            )
          }
        >
          ←
        </button>
        <span className="text-sm font-bold capitalize text-campus-navy">
          {monthLabel}
        </span>
        <button
          type="button"
          aria-label={copy.next}
          className="rounded-lg px-2 py-1 text-sm font-bold text-campus-blue hover:bg-campus-blue/10"
          onClick={() =>
            setCursor(
              new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1),
            )
          }
        >
          →
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {cells.map((date) => {
          const key = dateIsoLocal(date)
          return (
            <span
              key={key}
              className={cn(
                'relative rounded-lg py-1.5 text-xs font-semibold',
                key === todayIso
                  ? 'bg-campus-teal text-white'
                  : 'text-campus-navy/65',
                date.getMonth() !== cursor.getMonth() && 'opacity-40',
              )}
            >
              {date.getDate()}
              {daysWithItems.has(key) ? (
                <span className="absolute inset-x-0 -bottom-0.5 mx-auto size-1 rounded-full bg-campus-accent" />
              ) : null}
            </span>
          )
        })}
      </div>
    </WidgetCard>
  )
}

export function RealProgressWidget() {
  const ctx = useCtx()
  const [progress, setProgress] = useState<{
    tasksDone: number
    tasksTotal: number
    focusMinutes: number
    focusSessions: number
    cardsDue: number
    cardsTotal: number
    reviews: number
    notesTotal: number
  } | null>(null)
  useEffect(() => {
    if (!ctx.userId) return
    let cancelled = false
    void (async () => {
      const result = await getMyProductivityProgress()
      if (cancelled || !result.data) return
      setProgress({
        tasksDone: result.data.tasks_done,
        tasksTotal: result.data.tasks_total,
        focusMinutes: result.data.focus_minutes_total,
        focusSessions: result.data.focus_sessions_completed,
        cardsDue: result.data.cards_due,
        cardsTotal: result.data.cards_total,
        reviews: result.data.cards_reviewed_total,
        notesTotal: result.data.notes_total,
      })
    })()
    return () => {
      cancelled = true
    }
  }, [ctx.userId])
  const { copy } = ctx
  const percent =
    progress && progress.tasksTotal > 0
      ? Math.round((progress.tasksDone / progress.tasksTotal) * 100)
      : null
  return (
    <WidgetCard
      title={copy.widgetProgress}
      to="/modules/planner"
      linkLabel={copy.viewAll}
    >
      {!ctx.userId || !progress ? (
        <WidgetEmpty
          message={copy.noData}
          actionLabel={copy.addTask}
          to="/modules/planner"
        />
      ) : (
        <>
          <ul className="space-y-1.5 text-sm text-campus-navy/70">
            <li>
              {copy.progressTasks
                .replace('{done}', String(progress.tasksDone))
                .replace('{total}', String(progress.tasksTotal))}
            </li>
            <li>
              {copy.progressFocus
                .replace('{minutes}', String(progress.focusMinutes))
                .replace('{count}', String(progress.focusSessions))}
            </li>
            <li>
              {copy.progressCards
                .replace('{due}', String(progress.cardsDue))
                .replace('{total}', String(progress.cardsTotal))
                .replace('{reviews}', String(progress.reviews))}
            </li>
            <li>
              {copy.progressNotes.replace(
                '{count}',
                String(progress.notesTotal),
              )}
            </li>
          </ul>
          {percent !== null ? (
            <div
              className="mt-3 h-2.5 overflow-hidden rounded-full bg-campus-navy/10"
              role="progressbar"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-campus-teal"
                style={{ width: `${percent}%` }}
              />
            </div>
          ) : null}
          <p className="mt-3 text-xs leading-5 text-campus-navy/45">
            {copy.progressNote}
          </p>
        </>
      )}
    </WidgetCard>
  )
}

export function RealUpcomingWidget() {
  const ctx = useCtx()
  const [items, setItems] = useState<DerivedCalendarItem[]>([])
  useEffect(() => {
    if (!ctx.userId) return
    let cancelled = false
    void (async () => {
      const result = await listDerivedCalendarSources(ctx.userId as string)
      if (cancelled || !result.data) return
      const from = new Date()
      setItems(
        mergeDerivedCalendarItems(result.data, from, addDays(from, 30)).slice(
          0,
          3,
        ),
      )
    })()
    return () => {
      cancelled = true
    }
  }, [ctx.userId])
  const { copy } = ctx
  return (
    <WidgetCard
      title={copy.upcoming}
      to="/modules/calendrier"
      linkLabel={copy.viewAll}
    >
      {!ctx.userId || items.length === 0 ? (
        <WidgetEmpty
          message={copy.emptyCalendarText}
          actionLabel={copy.calendarTitle}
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
                {ctx.language === 'ar' ? item.titleAr : item.titleFr}
              </span>
              <span className="flex shrink-0 items-center gap-2">
                <Badge tone={SOURCE_TONES[item.source]}>
                  {copy.sources[item.source]}
                </Badge>
                <span className="text-xs font-semibold text-campus-navy/55">
                  {formatDate(item.startsAt, ctx.language)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  )
}
