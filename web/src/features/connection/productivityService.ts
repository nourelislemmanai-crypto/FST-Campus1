import type {
  AcademicAnnouncement,
  AcademicSubject,
  CalendarReminder,
  CalendarReminderSource,
  ExamPaper,
  Flashcard,
  FlashcardDeck,
  NoteAttachment,
  PomodoroSession,
  PomodoroSessionType,
  PomodoroSettings,
  ProductivityProgress,
  ProgressGoalMetric,
  StudyNote,
  StudyTask,
  StudyTaskPriority,
  StudyTaskRecurrence,
  StudyTaskStatus,
  SubjectChapter,
  TimetableEntry,
  UserProgressGoal,
} from '../../types/database'
import {
  backendError,
  notConfigured,
  ok,
  resolveClient,
  type DbClient,
  type ServiceResult,
} from './client.ts'

/**
 * Real productivity / revision services (Lot F, SQL 16): study tasks,
 * study notes + private attachments, flashcard decks/cards with SM-2
 * simplified SRS, Pomodoro settings/sessions, derived-calendar
 * reminders and personal progress goals.
 *
 * Everything here is strictly owner-only: every query/update/delete
 * filters `user_id = <signed-in user>` in addition to RLS, so another
 * user — and the admin — only ever sees their own rows. Personal
 * content is single-language (the author's), never bilingual fields.
 * SRS state, session state and reminder-sent markers move only through
 * the SQL RPCs; the pure mirrors below exist for display and tests.
 */

export const NOTE_ATTACHMENTS_BUCKET = 'note-attachments'
export const NOTE_SIGNED_URL_TTL_SECONDS = 900
export const MAX_NOTE_ATTACHMENT_BYTES = 10485760
export const NOTE_ATTACHMENT_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'text/plain',
  'text/markdown',
] as const

export const DEFAULT_POMODORO_SETTINGS = {
  focus_minutes: 25,
  short_break_minutes: 5,
  long_break_minutes: 15,
  cycles_before_long_break: 4,
} as const

/* ------------------------------------------------------------------ */
/* SRS — SM-2 simplified, exact rules (mirror of SQL 16 header)        */
/* ------------------------------------------------------------------ */

export type SrsGrade = 'again' | 'hard' | 'good' | 'easy'

export const SRS_GRADE_QUALITY: Record<SrsGrade, number> = {
  again: 1,
  hard: 3,
  good: 4,
  easy: 5,
}

export interface SrsState {
  easeFactor: number
  intervalDays: number
  repetitions: number
  lapses: number
}

/**
 * One SM-2 simplified step. Fixed cases (SQL 16 + tests):
 * C1 EF2.50 r0 i0 q4 → EF2.50 r1 i1; C2 EF2.50 r1 i1 q4 → EF2.50 r2 i6;
 * C3 EF2.50 r2 i6 q5 → EF2.60 r3 i16; C4 EF2.60 r3 i16 q3 → EF2.46 r4 i39;
 * C5 EF1.40 r4 i39 q1 → EF1.30 (floor) r0 i1 lapses+1.
 */
export function applySrsReview(state: SrsState, quality: number): SrsState {
  const q = Math.min(5, Math.max(0, Math.round(quality)))
  const easeFactor = Math.max(
    1.3,
    Math.round(
      (state.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))) * 100,
    ) / 100,
  )
  if (q < 3) {
    return {
      easeFactor,
      intervalDays: 1,
      repetitions: 0,
      lapses: state.lapses + (state.repetitions > 0 ? 1 : 0),
    }
  }
  const repetitions = state.repetitions + 1
  const intervalDays =
    repetitions === 1
      ? 1
      : repetitions === 2
        ? 6
        : Math.min(365, Math.max(1, Math.round(state.intervalDays * easeFactor)))
  return { easeFactor, intervalDays, repetitions, lapses: state.lapses }
}

export function cardSrsState(card: Flashcard): SrsState {
  return {
    easeFactor: Number(card.ease_factor),
    intervalDays: card.interval_days,
    repetitions: card.repetitions,
    lapses: card.lapses,
  }
}

export function isCardDue(card: Flashcard, now: Date): boolean {
  return new Date(card.due_at).getTime() <= now.getTime()
}

/**
 * Study queue: due cards first (oldest due first), then the rest by
 * position. Optional shuffle uses an injected RNG for testability and
 * never mutates the input.
 */
export function buildStudyQueue(
  cards: Flashcard[],
  options: { now: Date; shuffle?: boolean; rng?: () => number; dueOnly?: boolean },
): Flashcard[] {
  const due = cards
    .filter((card) => isCardDue(card, options.now))
    .sort((a, b) => a.due_at.localeCompare(b.due_at))
  const rest = options.dueOnly
    ? []
    : cards
        .filter((card) => !isCardDue(card, options.now))
        .sort(
          (a, b) =>
            a.position - b.position || a.created_at.localeCompare(b.created_at),
        )
  const queue = [...due, ...rest]
  if (options.shuffle) {
    const rng = options.rng ?? Math.random
    for (let index = queue.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(rng() * (index + 1))
      const tmp = queue[index] as Flashcard
      queue[index] = queue[swap] as Flashcard
      queue[swap] = tmp
    }
  }
  return queue
}

/* ------------------------------------------------------------------ */
/* Validation + payload builders (mirrors of SQL checks)               */
/* ------------------------------------------------------------------ */

function trimmedLength(value: string): number {
  return value.trim().length
}

export interface TaskInput {
  title: string
  description: string | null
  subjectId: string | null
  priority: StudyTaskPriority
  status: StudyTaskStatus
  dueAt: string | null
  reminderAt: string | null
  recurrence: StudyTaskRecurrence
  recurrenceUntil: string | null
}

export function validateTaskInput(input: TaskInput): string[] {
  const errors: string[] = []
  if (trimmedLength(input.title) < 1 || trimmedLength(input.title) > 200)
    errors.push('title')
  if (input.description && input.description.length > 4000)
    errors.push('description')
  if (input.dueAt && Number.isNaN(Date.parse(input.dueAt))) errors.push('dueAt')
  if (input.reminderAt && Number.isNaN(Date.parse(input.reminderAt)))
    errors.push('reminderAt')
  if (
    input.reminderAt &&
    input.dueAt &&
    Date.parse(input.reminderAt) > Date.parse(input.dueAt)
  )
    errors.push('reminderAfterDue')
  if (input.recurrence !== 'none' && !input.dueAt)
    errors.push('recurrenceNeedsDue')
  if (
    input.recurrenceUntil &&
    input.dueAt &&
    input.recurrenceUntil < input.dueAt.slice(0, 10)
  )
    errors.push('recurrenceUntil')
  return errors
}

export function buildTaskPayload(userId: string, input: TaskInput) {
  return {
    user_id: userId,
    subject_id: input.subjectId,
    title: input.title.trim(),
    description: input.description?.trim() || null,
    priority: input.priority,
    status: input.status,
    due_at: input.dueAt,
    reminder_at: input.reminderAt,
    recurrence: input.recurrence,
    recurrence_until:
      input.recurrence === 'none' ? null : input.recurrenceUntil,
  }
}

export interface NoteInput {
  title: string
  body: string
  subjectId: string | null
  chapterId: string | null
  pinned: boolean
  tags: string[]
}

export function normalizeTags(tags: string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const raw of tags) {
    const tag = raw.trim()
    const key = tag.toLowerCase()
    if (!tag || seen.has(key)) continue
    seen.add(key)
    result.push(tag)
  }
  return result
}

export function validateNoteInput(input: NoteInput): string[] {
  const errors: string[] = []
  if (trimmedLength(input.title) < 1 || trimmedLength(input.title) > 200)
    errors.push('title')
  if (input.body.length > 50000) errors.push('body')
  const tags = normalizeTags(input.tags)
  if (tags.length > 20) errors.push('tags')
  if (tags.some((tag) => tag.length > 40)) errors.push('tagLength')
  return errors
}

export function buildNotePayload(userId: string, input: NoteInput) {
  return {
    user_id: userId,
    subject_id: input.subjectId,
    chapter_id: input.chapterId,
    title: input.title.trim(),
    body: input.body,
    pinned: input.pinned,
    tags: normalizeTags(input.tags),
  }
}

export interface DeckInput {
  title: string
  description: string | null
  subjectId: string | null
  chapterId: string | null
}

export function validateDeckInput(input: DeckInput): string[] {
  const errors: string[] = []
  if (trimmedLength(input.title) < 1 || trimmedLength(input.title) > 200)
    errors.push('title')
  if (input.description && input.description.length > 2000)
    errors.push('description')
  return errors
}

export function buildDeckPayload(userId: string, input: DeckInput) {
  return {
    user_id: userId,
    subject_id: input.subjectId,
    chapter_id: input.chapterId,
    title: input.title.trim(),
    description: input.description?.trim() || null,
  }
}

export interface CardInput {
  front: string
  back: string
  subjectId: string | null
  position: number
}

export function validateCardInput(input: CardInput): string[] {
  const errors: string[] = []
  if (trimmedLength(input.front) < 1 || trimmedLength(input.front) > 5000)
    errors.push('front')
  if (trimmedLength(input.back) < 1 || trimmedLength(input.back) > 5000)
    errors.push('back')
  if (!Number.isInteger(input.position) || input.position < 0)
    errors.push('position')
  return errors
}

export function buildCardPayload(
  userId: string,
  deckId: string,
  input: CardInput,
) {
  return {
    user_id: userId,
    deck_id: deckId,
    subject_id: input.subjectId,
    front: input.front.trim(),
    back: input.back.trim(),
    position: input.position,
  }
}

export interface PomodoroSettingsInput {
  focusMinutes: number
  shortBreakMinutes: number
  longBreakMinutes: number
  cyclesBeforeLongBreak: number
}

export function validatePomodoroSettings(
  input: PomodoroSettingsInput,
): string[] {
  const errors: string[] = []
  const inRange = (value: number, min: number, max: number) =>
    Number.isInteger(value) && value >= min && value <= max
  if (!inRange(input.focusMinutes, 1, 120)) errors.push('focusMinutes')
  if (!inRange(input.shortBreakMinutes, 1, 60))
    errors.push('shortBreakMinutes')
  if (!inRange(input.longBreakMinutes, 1, 60)) errors.push('longBreakMinutes')
  if (!inRange(input.cyclesBeforeLongBreak, 1, 12))
    errors.push('cyclesBeforeLongBreak')
  return errors
}

export function buildPomodoroSettingsPayload(
  userId: string,
  input: PomodoroSettingsInput,
) {
  return {
    user_id: userId,
    focus_minutes: input.focusMinutes,
    short_break_minutes: input.shortBreakMinutes,
    long_break_minutes: input.longBreakMinutes,
    cycles_before_long_break: input.cyclesBeforeLongBreak,
  }
}

export interface GoalInput {
  title: string
  metric: ProgressGoalMetric
  targetValue: number
  periodStart: string
  periodEnd: string
  subjectId: string | null
}

export function validateGoalInput(input: GoalInput): string[] {
  const errors: string[] = []
  if (trimmedLength(input.title) < 1 || trimmedLength(input.title) > 200)
    errors.push('title')
  if (!Number.isInteger(input.targetValue) || input.targetValue <= 0)
    errors.push('targetValue')
  if (!input.periodStart || !input.periodEnd || input.periodEnd < input.periodStart)
    errors.push('period')
  return errors
}

export function buildGoalPayload(userId: string, input: GoalInput) {
  return {
    user_id: userId,
    subject_id: input.subjectId,
    title: input.title.trim(),
    metric: input.metric,
    target_value: input.targetValue,
    period_start: input.periodStart,
    period_end: input.periodEnd,
  }
}

/* ------------------------------------------------------------------ */
/* Owner-only CRUD (every operation filters user_id, RLS on top)       */
/* ------------------------------------------------------------------ */

function validationError<T>(errors: string[]): ServiceResult<T> {
  return backendError(`validation:${errors.join(',')}`)
}

export async function listMyTasks(
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<StudyTask[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('study_tasks')
    .select('*')
    .eq('user_id', userId)
    .order('due_at', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: true })
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

export async function createTask(
  userId: string,
  input: TaskInput,
  client?: DbClient,
): Promise<ServiceResult<StudyTask>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateTaskInput(input)
  if (errors.length > 0) return validationError(errors)
  const { data, error } = await db
    .from('study_tasks')
    .insert(buildTaskPayload(userId, input))
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function updateTask(
  userId: string,
  id: string,
  input: TaskInput,
  client?: DbClient,
): Promise<ServiceResult<StudyTask>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateTaskInput(input)
  if (errors.length > 0) return validationError(errors)
  const { user_id: _owner, ...payload } = buildTaskPayload(userId, input)
  const { data, error } = await db
    .from('study_tasks')
    .update(payload)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function deleteTask(
  userId: string,
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('study_tasks')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
  if (error) return backendError(error.message)
  return ok(true)
}

export function buildCompleteTaskArgs(taskId: string, completed: boolean) {
  return { p_task_id: taskId, p_completed: completed }
}

/** Idempotent completion (recurrence spawns at most one next task). */
export async function completeTask(
  taskId: string,
  completed: boolean,
  client?: DbClient,
): Promise<ServiceResult<StudyTask>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc(
    'complete_study_task',
    buildCompleteTaskArgs(taskId, completed),
  )
  if (error) return backendError(error.message)
  return ok(data as StudyTask)
}

export async function listMyNotes(
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<StudyNote[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('study_notes')
    .select('*')
    .eq('user_id', userId)
    .order('pinned', { ascending: false })
    .order('updated_at', { ascending: false })
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

export async function createNote(
  userId: string,
  input: NoteInput,
  client?: DbClient,
): Promise<ServiceResult<StudyNote>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateNoteInput(input)
  if (errors.length > 0) return validationError(errors)
  const { data, error } = await db
    .from('study_notes')
    .insert(buildNotePayload(userId, input))
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function updateNote(
  userId: string,
  id: string,
  input: NoteInput,
  client?: DbClient,
): Promise<ServiceResult<StudyNote>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateNoteInput(input)
  if (errors.length > 0) return validationError(errors)
  const { user_id: _owner, ...payload } = buildNotePayload(userId, input)
  const { data, error } = await db
    .from('study_notes')
    .update(payload)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function setNotePinned(
  userId: string,
  id: string,
  pinned: boolean,
  client?: DbClient,
): Promise<ServiceResult<StudyNote>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('study_notes')
    .update({ pinned })
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function deleteNote(
  userId: string,
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('study_notes')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
  if (error) return backendError(error.message)
  return ok(true)
}

export async function listMyDecks(
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<FlashcardDeck[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('flashcard_decks')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

export async function createDeck(
  userId: string,
  input: DeckInput,
  client?: DbClient,
): Promise<ServiceResult<FlashcardDeck>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateDeckInput(input)
  if (errors.length > 0) return validationError(errors)
  const { data, error } = await db
    .from('flashcard_decks')
    .insert(buildDeckPayload(userId, input))
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function updateDeck(
  userId: string,
  id: string,
  input: DeckInput,
  client?: DbClient,
): Promise<ServiceResult<FlashcardDeck>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateDeckInput(input)
  if (errors.length > 0) return validationError(errors)
  const { user_id: _owner, ...payload } = buildDeckPayload(userId, input)
  const { data, error } = await db
    .from('flashcard_decks')
    .update(payload)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function deleteDeck(
  userId: string,
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('flashcard_decks')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
  if (error) return backendError(error.message)
  return ok(true)
}

export async function listMyCards(
  userId: string,
  deckId?: string,
  client?: DbClient,
): Promise<ServiceResult<Flashcard[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  let query = db.from('flashcards').select('*').eq('user_id', userId)
  if (deckId) query = query.eq('deck_id', deckId)
  const { data, error } = await query
    .order('position', { ascending: true })
    .order('created_at', { ascending: true })
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

export async function createCard(
  userId: string,
  deckId: string,
  input: CardInput,
  client?: DbClient,
): Promise<ServiceResult<Flashcard>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateCardInput(input)
  if (errors.length > 0) return validationError(errors)
  const { data, error } = await db
    .from('flashcards')
    .insert(buildCardPayload(userId, deckId, input))
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function updateCard(
  userId: string,
  id: string,
  input: CardInput,
  client?: DbClient,
): Promise<ServiceResult<Flashcard>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateCardInput(input)
  if (errors.length > 0) return validationError(errors)
  const { data, error } = await db
    .from('flashcards')
    .update({
      subject_id: input.subjectId,
      front: input.front.trim(),
      back: input.back.trim(),
      position: input.position,
    })
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function deleteCard(
  userId: string,
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('flashcards')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
  if (error) return backendError(error.message)
  return ok(true)
}

export function buildReviewCardArgs(
  cardId: string,
  quality: number,
  clientReviewId: string,
) {
  return {
    p_card_id: cardId,
    p_quality: quality,
    p_client_review_id: clientReviewId,
  }
}

/** SRS review through the RPC; replaying clientReviewId is a no-op. */
export async function reviewCard(
  cardId: string,
  quality: number,
  clientReviewId: string,
  client?: DbClient,
): Promise<ServiceResult<Flashcard>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (!Number.isInteger(quality) || quality < 0 || quality > 5)
    return validationError(['quality'])
  const { data, error } = await db.rpc(
    'review_flashcard',
    buildReviewCardArgs(cardId, quality, clientReviewId),
  )
  if (error) return backendError(error.message)
  return ok(data as Flashcard)
}

/* ------------------------------------------------------------------ */
/* Pomodoro settings + sessions (server-persisted, reload-safe)        */
/* ------------------------------------------------------------------ */

export async function getMyPomodoroSettings(
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<PomodoroSettings | null>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('pomodoro_settings')
    .select('*')
    .eq('user_id', userId)
  if (error) return backendError(error.message)
  return ok((data ?? [])[0] ?? null)
}

export async function saveMyPomodoroSettings(
  userId: string,
  input: PomodoroSettingsInput,
  client?: DbClient,
): Promise<ServiceResult<PomodoroSettings>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validatePomodoroSettings(input)
  if (errors.length > 0) return validationError(errors)
  const { data, error } = await db
    .from('pomodoro_settings')
    .upsert(buildPomodoroSettingsPayload(userId, input), {
      onConflict: 'user_id',
    })
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export interface StartSessionInput {
  clientSessionId: string
  sessionType: PomodoroSessionType
  plannedSeconds: number
  subjectId: string | null
  taskId: string | null
  deckId: string | null
}

export function buildStartSessionArgs(input: StartSessionInput) {
  return {
    p_client_session_id: input.clientSessionId,
    p_session_type: input.sessionType,
    p_planned_seconds: input.plannedSeconds,
    p_subject_id: input.subjectId,
    p_task_id: input.taskId,
    p_deck_id: input.deckId,
  }
}

export async function startPomodoroSession(
  input: StartSessionInput,
  client?: DbClient,
): Promise<ServiceResult<PomodoroSession>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (
    !Number.isInteger(input.plannedSeconds) ||
    input.plannedSeconds < 60 ||
    input.plannedSeconds > 43200
  )
    return validationError(['plannedSeconds'])
  const { data, error } = await db.rpc(
    'start_pomodoro_session',
    buildStartSessionArgs(input),
  )
  if (error) return backendError(error.message)
  return ok(data as PomodoroSession)
}

export type PomodoroSessionAction = 'pause' | 'resume' | 'complete' | 'abandon'

export async function setPomodoroSessionState(
  sessionId: string,
  action: PomodoroSessionAction,
  client?: DbClient,
): Promise<ServiceResult<PomodoroSession>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc('set_pomodoro_session_state', {
    p_session_id: sessionId,
    p_action: action,
  })
  if (error) return backendError(error.message)
  return ok(data as PomodoroSession)
}

export async function listMyPomodoroSessions(
  userId: string,
  limit = 50,
  client?: DbClient,
): Promise<ServiceResult<PomodoroSession[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('pomodoro_sessions')
    .select('*')
    .eq('user_id', userId)
    .order('started_at', { ascending: false })
    .limit(limit)
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

export async function deletePomodoroSession(
  userId: string,
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('pomodoro_sessions')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
  if (error) return backendError(error.message)
  return ok(true)
}

/** Elapsed seconds of a session at `now` (pause segments excluded). */
export function sessionElapsedSeconds(
  session: PomodoroSession,
  now: Date,
): number {
  let elapsed = session.accumulated_seconds
  if (session.status === 'running' && session.resumed_at) {
    elapsed += Math.max(
      0,
      Math.floor((now.getTime() - Date.parse(session.resumed_at)) / 1000),
    )
  }
  return Math.min(elapsed, session.planned_seconds)
}

export function sessionRemainingSeconds(
  session: PomodoroSession,
  now: Date,
): number {
  return Math.max(0, session.planned_seconds - sessionElapsedSeconds(session, now))
}

/**
 * Next Pomodoro phase after a completed one. The next phase is only
 * prepared — it never auto-starts (same honesty rule as the demo).
 */
export function nextPomodoroPhase(
  completed: PomodoroSessionType,
  focusInCycle: number,
  cyclesBeforeLongBreak: number,
): { next: PomodoroSessionType; focusInCycle: number } {
  if (completed !== 'focus') return { next: 'focus', focusInCycle }
  const done = focusInCycle + 1
  if (done >= cyclesBeforeLongBreak)
    return { next: 'long_break', focusInCycle: 0 }
  return { next: 'short_break', focusInCycle: done }
}

export function plannedSecondsForPhase(
  phase: PomodoroSessionType,
  settings: PomodoroSettingsInput,
): number {
  const minutes =
    phase === 'focus'
      ? settings.focusMinutes
      : phase === 'short_break'
        ? settings.shortBreakMinutes
        : settings.longBreakMinutes
  return minutes * 60
}

/* ------------------------------------------------------------------ */
/* Note attachments (private bucket, owner path, signed URLs)          */
/* ------------------------------------------------------------------ */

export function validateNoteAttachmentFile(file: {
  name: string
  size: number
  type: string
}): string[] {
  const errors: string[] = []
  const lower = file.name.toLowerCase()
  const typeOk =
    (NOTE_ATTACHMENT_MIME_TYPES as readonly string[]).includes(file.type) ||
    lower.endsWith('.pdf') ||
    lower.endsWith('.md') ||
    lower.endsWith('.txt')
  if (!typeOk) errors.push('fileType')
  if (file.size <= 0 || file.size > MAX_NOTE_ATTACHMENT_BYTES)
    errors.push('fileSize')
  return errors
}

/** Storage object name: ASCII-safe, extension kept. */
export function safeAttachmentFileName(name: string): string {
  const base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(-100)
  return base || 'attachment'
}

/** Imposed path: <user_id>/<note_id>/<file> (checked again in SQL). */
export function noteAttachmentStoragePath(
  userId: string,
  noteId: string,
  fileName: string,
): string {
  return `${userId}/${noteId}/${safeAttachmentFileName(fileName)}`
}

export function buildNoteAttachmentPayload(
  userId: string,
  noteId: string,
  storagePath: string,
  file: { name: string; size: number; type: string },
) {
  return {
    note_id: noteId,
    user_id: userId,
    storage_path: storagePath,
    file_name: file.name.slice(0, 255),
    file_size_bytes: file.size,
    mime_type: file.type || null,
  }
}

export async function listNoteAttachments(
  userId: string,
  noteId: string,
  client?: DbClient,
): Promise<ServiceResult<NoteAttachment[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('note_attachments')
    .select('*')
    .eq('user_id', userId)
    .eq('note_id', noteId)
    .order('created_at', { ascending: true })
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

export async function uploadNoteAttachment(
  userId: string,
  noteId: string,
  file: Blob & { name: string; size: number; type: string },
  client?: DbClient,
): Promise<ServiceResult<NoteAttachment>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateNoteAttachmentFile(file)
  if (errors.length > 0) return validationError(errors)
  const path = noteAttachmentStoragePath(userId, noteId, file.name)
  const { error: uploadError } = await db.storage
    .from(NOTE_ATTACHMENTS_BUCKET)
    .upload(path, file, { contentType: file.type || undefined, upsert: true })
  if (uploadError) return backendError(uploadError.message)
  const { data, error } = await db
    .from('note_attachments')
    .insert(buildNoteAttachmentPayload(userId, noteId, path, file))
    .select('*')
    .single()
  if (error) {
    // Best effort: never leave an orphan object without metadata.
    await db.storage.from(NOTE_ATTACHMENTS_BUCKET).remove([path])
    return backendError(error.message)
  }
  return ok(data)
}

export async function signedNoteAttachmentUrl(
  storagePath: string,
  client?: DbClient,
): Promise<ServiceResult<string>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.storage
    .from(NOTE_ATTACHMENTS_BUCKET)
    .createSignedUrl(storagePath, NOTE_SIGNED_URL_TTL_SECONDS)
  if (error || !data?.signedUrl)
    return backendError(error?.message ?? 'signed_url_failed')
  return ok(data.signedUrl)
}

export async function deleteNoteAttachment(
  userId: string,
  attachment: NoteAttachment,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('note_attachments')
    .delete()
    .eq('id', attachment.id)
    .eq('user_id', userId)
  if (error) return backendError(error.message)
  await db.storage
    .from(NOTE_ATTACHMENTS_BUCKET)
    .remove([attachment.storage_path])
  return ok(true)
}

/* ------------------------------------------------------------------ */
/* Calendar reminders + progress goals                                 */
/* ------------------------------------------------------------------ */

export async function listMyCalendarReminders(
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<CalendarReminder[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('calendar_reminders')
    .select('*')
    .eq('user_id', userId)
    .order('remind_at', { ascending: true })
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

export async function createCalendarReminder(
  userId: string,
  sourceType: CalendarReminderSource,
  sourceId: string,
  remindAt: string,
  client?: DbClient,
): Promise<ServiceResult<CalendarReminder>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (Number.isNaN(Date.parse(remindAt))) return validationError(['remindAt'])
  const { data, error } = await db
    .from('calendar_reminders')
    .insert({
      user_id: userId,
      source_type: sourceType,
      source_id: sourceId,
      remind_at: remindAt,
    })
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function deleteCalendarReminder(
  userId: string,
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('calendar_reminders')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
  if (error) return backendError(error.message)
  return ok(true)
}

export async function listMyGoals(
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<UserProgressGoal[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('user_progress_goals')
    .select('*')
    .eq('user_id', userId)
    .order('period_end', { ascending: false })
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

export async function createGoal(
  userId: string,
  input: GoalInput,
  client?: DbClient,
): Promise<ServiceResult<UserProgressGoal>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateGoalInput(input)
  if (errors.length > 0) return validationError(errors)
  const { data, error } = await db
    .from('user_progress_goals')
    .insert(buildGoalPayload(userId, input))
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function updateGoal(
  userId: string,
  id: string,
  input: GoalInput,
  client?: DbClient,
): Promise<ServiceResult<UserProgressGoal>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateGoalInput(input)
  if (errors.length > 0) return validationError(errors)
  const { user_id: _owner, ...payload } = buildGoalPayload(userId, input)
  const { data, error } = await db
    .from('user_progress_goals')
    .update(payload)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function deleteGoal(
  userId: string,
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('user_progress_goals')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
  if (error) return backendError(error.message)
  return ok(true)
}

export async function getMyProductivityProgress(
  client?: DbClient,
): Promise<ServiceResult<ProductivityProgress>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc('my_productivity_progress')
  if (error) return backendError(error.message)
  return ok(data as ProductivityProgress)
}

/* ------------------------------------------------------------------ */
/* Derived calendar: real sources only, read-only, source-linked       */
/* ------------------------------------------------------------------ */

export type DerivedCalendarSource =
  | 'task'
  | 'session'
  | 'timetable_entry'
  | 'exam_paper'
  | 'announcement'

export interface DerivedCalendarItem {
  id: string
  source: DerivedCalendarSource
  sourceId: string
  /** Single-language title for own content; official titles carry both. */
  titleFr: string
  titleAr: string
  startsAt: string
  endsAt: string | null
  allDay: boolean
  location: string | null
  href: string
  /** Derived items are never editable from the calendar. */
  readOnly: true
}

export function taskToCalendarItem(task: StudyTask): DerivedCalendarItem | null {
  if (!task.due_at) return null
  return {
    id: `task-${task.id}`,
    source: 'task',
    sourceId: task.id,
    titleFr: task.title,
    titleAr: task.title,
    startsAt: task.due_at,
    endsAt: null,
    allDay: false,
    location: null,
    href: '/modules/planner',
    readOnly: true,
  }
}

export function sessionToCalendarItem(
  session: PomodoroSession,
): DerivedCalendarItem {
  return {
    id: `session-${session.id}`,
    source: 'session',
    sourceId: session.id,
    titleFr:
      session.session_type === 'focus'
        ? 'Session de concentration'
        : session.session_type === 'short_break'
          ? 'Pause courte'
          : 'Pause longue',
    titleAr:
      session.session_type === 'focus'
        ? 'جلسة تركيز'
        : session.session_type === 'short_break'
          ? 'استراحة قصيرة'
          : 'استراحة طويلة',
    startsAt: session.started_at,
    endsAt: session.ended_at,
    allDay: false,
    location: null,
    href: '/modules/planner',
    readOnly: true,
  }
}

export function examToCalendarItem(
  exam: ExamPaper,
): DerivedCalendarItem | null {
  if (exam.status !== 'published' || !exam.exam_date) return null
  return {
    id: `exam-${exam.id}`,
    source: 'exam_paper',
    sourceId: exam.id,
    titleFr: exam.title_fr,
    titleAr: exam.title_ar,
    startsAt: `${exam.exam_date}T00:00:00`,
    endsAt: null,
    allDay: true,
    location: null,
    href: '/modules/exams',
    readOnly: true,
  }
}

export function announcementToCalendarItem(
  announcement: AcademicAnnouncement,
): DerivedCalendarItem | null {
  if (!announcement.is_published || !announcement.published_at) return null
  return {
    id: `announcement-${announcement.id}`,
    source: 'announcement',
    sourceId: announcement.id,
    titleFr: announcement.title_fr,
    titleAr: announcement.title_ar,
    startsAt: announcement.published_at,
    endsAt: null,
    allDay: false,
    location: null,
    href: '/annonces',
    readOnly: true,
  }
}

function localDateIso(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/** Monday=1 … Sunday=7, matching timetable_entries.weekday. */
export function isoWeekday(date: Date): number {
  return ((date.getDay() + 6) % 7) + 1
}

/**
 * Expand weekly published timetable entries over [from, to] (inclusive
 * local dates). Draft/withdrawn entries never produce calendar items;
 * no date is invented beyond the entry's weekday + times.
 */
export function expandTimetableEntries(
  entries: TimetableEntry[],
  subjectsById: Map<string, AcademicSubject>,
  from: Date,
  to: Date,
): DerivedCalendarItem[] {
  const items: DerivedCalendarItem[] = []
  const cursor = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  const last = new Date(to.getFullYear(), to.getMonth(), to.getDate())
  while (cursor <= last) {
    const weekday = isoWeekday(cursor)
    const dateIso = localDateIso(cursor)
    for (const entry of entries) {
      if (entry.status !== 'published' || entry.weekday !== weekday) continue
      const subject = subjectsById.get(entry.subject_id)
      const labelFr = subject ? subject.name_fr : entry.entry_type
      const labelAr = subject ? subject.name_ar : entry.entry_type
      items.push({
        id: `timetable-${entry.id}-${dateIso}`,
        source: 'timetable_entry',
        sourceId: entry.id,
        titleFr: labelFr,
        titleAr: labelAr,
        startsAt: `${dateIso}T${entry.start_time}`,
        endsAt: `${dateIso}T${entry.end_time}`,
        allDay: false,
        location: entry.room,
        href: '/modules/timetable',
        readOnly: true,
      })
    }
    cursor.setDate(cursor.getDate() + 1)
  }
  return items
}

export interface DerivedCalendarSources {
  tasks: StudyTask[]
  sessions: PomodoroSession[]
  timetableEntries: TimetableEntry[]
  subjects: AcademicSubject[]
  exams: ExamPaper[]
  announcements: AcademicAnnouncement[]
}

export function mergeDerivedCalendarItems(
  sources: DerivedCalendarSources,
  from: Date,
  to: Date,
): DerivedCalendarItem[] {
  const subjectsById = new Map(sources.subjects.map((s) => [s.id, s]))
  const fromMs = new Date(
    from.getFullYear(),
    from.getMonth(),
    from.getDate(),
  ).getTime()
  const toMs =
    new Date(to.getFullYear(), to.getMonth(), to.getDate()).getTime() +
    86_400_000
  const inRange = (item: DerivedCalendarItem) => {
    const at = Date.parse(item.startsAt)
    return at >= fromMs && at < toMs
  }
  return [
    ...sources.tasks
      .map(taskToCalendarItem)
      .filter((item): item is DerivedCalendarItem => item !== null),
    ...sources.sessions.map(sessionToCalendarItem),
    ...expandTimetableEntries(sources.timetableEntries, subjectsById, from, to),
    ...sources.exams
      .map(examToCalendarItem)
      .filter((item): item is DerivedCalendarItem => item !== null),
    ...sources.announcements
      .map(announcementToCalendarItem)
      .filter((item): item is DerivedCalendarItem => item !== null),
  ]
    .filter(inRange)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
}

/**
 * Published official sources for the derived calendar. Explicit
 * published filters on top of RLS; drafts never reach the calendar.
 */
export async function listDerivedCalendarSources(
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<DerivedCalendarSources>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const [tasks, sessions, timetable, subjects, exams, announcements] =
    await Promise.all([
      listMyTasks(userId, db),
      listMyPomodoroSessions(userId, 200, db),
      db
        .from('timetable_entries')
        .select('*')
        .eq('status', 'published')
        .order('weekday', { ascending: true }),
      db.from('academic_subjects').select('*').eq('is_active', true),
      db.from('exam_papers').select('*').eq('status', 'published'),
      db
        .from('academic_announcements')
        .select('*')
        .eq('is_published', true)
        .order('published_at', { ascending: false })
        .limit(100),
    ])
  if (tasks.error) return backendError(tasks.error)
  if (sessions.error) return backendError(sessions.error)
  if (timetable.error) return backendError(timetable.error.message)
  if (subjects.error) return backendError(subjects.error.message)
  if (exams.error) return backendError(exams.error.message)
  if (announcements.error) return backendError(announcements.error.message)
  return ok({
    tasks: tasks.data ?? [],
    sessions: sessions.data ?? [],
    timetableEntries: timetable.data ?? [],
    subjects: subjects.data ?? [],
    exams: exams.data ?? [],
    announcements: announcements.data ?? [],
  })
}

export async function listMySubjectsAndChapters(
  client?: DbClient,
): Promise<
  ServiceResult<{ subjects: AcademicSubject[]; chapters: SubjectChapter[] }>
> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const [subjects, chapters] = await Promise.all([
    db
      .from('academic_subjects')
      .select('*')
      .eq('is_active', true)
      .order('code', { ascending: true }),
    db
      .from('subject_chapters')
      .select('*')
      .eq('is_active', true)
      .order('position', { ascending: true }),
  ])
  if (subjects.error) return backendError(subjects.error.message)
  if (chapters.error) return backendError(chapters.error.message)
  return ok({ subjects: subjects.data ?? [], chapters: chapters.data ?? [] })
}

/* ------------------------------------------------------------------ */
/* Filters, progress calculations, Markdown export                     */
/* ------------------------------------------------------------------ */

export interface TaskFilters {
  query: string
  status: StudyTaskStatus | 'all'
  priority: StudyTaskPriority | 'all'
  subjectId: string | 'all'
  due: 'all' | 'today' | 'overdue' | 'upcoming' | 'no_due'
}

export function filterTasks(
  tasks: StudyTask[],
  filters: TaskFilters,
  now: Date,
): StudyTask[] {
  const query = filters.query.trim().toLowerCase()
  const todayIso = localDateIso(now)
  return tasks
    .filter((task) => {
      if (filters.status !== 'all' && task.status !== filters.status)
        return false
      if (filters.priority !== 'all' && task.priority !== filters.priority)
        return false
      if (filters.subjectId !== 'all' && task.subject_id !== filters.subjectId)
        return false
      if (filters.due === 'no_due' && task.due_at) return false
      if (filters.due === 'today' && task.due_at?.slice(0, 10) !== todayIso)
        return false
      if (
        filters.due === 'overdue' &&
        !(task.due_at && task.due_at < now.toISOString() && task.status !== 'done')
      )
        return false
      if (
        filters.due === 'upcoming' &&
        !(task.due_at && task.due_at > now.toISOString() && task.status !== 'done')
      )
        return false
      if (!query) return true
      return `${task.title} ${task.description ?? ''}`
        .toLowerCase()
        .includes(query)
    })
    .sort((a, b) => {
      const aDue = a.due_at ?? '9999-12-31'
      const bDue = b.due_at ?? '9999-12-31'
      return aDue.localeCompare(bDue) || a.created_at.localeCompare(b.created_at)
    })
}

export function filterNotes(
  notes: StudyNote[],
  query: string,
  subjectId: string | 'all',
  pinnedOnly: boolean,
): StudyNote[] {
  const normalized = query.trim().toLowerCase()
  return notes
    .filter((note) => {
      if (subjectId !== 'all' && note.subject_id !== subjectId) return false
      if (pinnedOnly && !note.pinned) return false
      if (!normalized) return true
      return `${note.title} ${note.body} ${note.tags.join(' ')}`
        .toLowerCase()
        .includes(normalized)
    })
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) ||
        b.updated_at.localeCompare(a.updated_at),
    )
}

/**
 * Progress from real rows, separated by source. No composite
 * percentage, no ranking, null percent when there is no data.
 */
export interface ProgressBySource {
  tasksDone: number
  tasksTotal: number
  tasksPercent: number | null
  focusMinutes: number
  focusSessions: number
  cardsDue: number
  cardsTotal: number
  cardsReviewed: number
  notesTotal: number
}

export function computeProgressBySource(input: {
  tasks: StudyTask[]
  sessions: PomodoroSession[]
  cards: Flashcard[]
  reviewsCount: number
  notes: StudyNote[]
  now: Date
}): ProgressBySource {
  const tasksDone = input.tasks.filter((task) => task.status === 'done').length
  const completedFocus = input.sessions.filter(
    (session) =>
      session.session_type === 'focus' && session.status === 'completed',
  )
  return {
    tasksDone,
    tasksTotal: input.tasks.length,
    tasksPercent:
      input.tasks.length === 0
        ? null
        : Math.round((tasksDone / input.tasks.length) * 100),
    focusMinutes: Math.floor(
      completedFocus.reduce(
        (sum, session) => sum + session.accumulated_seconds,
        0,
      ) / 60,
    ),
    focusSessions: completedFocus.length,
    cardsDue: input.cards.filter((card) => isCardDue(card, input.now)).length,
    cardsTotal: input.cards.length,
    cardsReviewed: input.reviewsCount,
    notesTotal: input.notes.length,
  }
}

/** Goal progress from real rows inside the goal period (inclusive). */
export function goalProgressValue(
  goal: UserProgressGoal,
  input: {
    tasks: StudyTask[]
    sessions: PomodoroSession[]
    reviews: { reviewed_at: string }[]
    notes: StudyNote[]
  },
): number {
  const inPeriod = (iso: string | null) =>
    iso !== null &&
    iso.slice(0, 10) >= goal.period_start &&
    iso.slice(0, 10) <= goal.period_end
  const subjectOk = (subjectId: string | null) =>
    goal.subject_id === null || subjectId === goal.subject_id
  switch (goal.metric) {
    case 'tasks_completed':
      return input.tasks.filter(
        (task) =>
          task.status === 'done' &&
          inPeriod(task.completed_at) &&
          subjectOk(task.subject_id),
      ).length
    case 'focus_minutes':
      return Math.floor(
        input.sessions
          .filter(
            (session) =>
              session.session_type === 'focus' &&
              session.status === 'completed' &&
              inPeriod(session.ended_at) &&
              subjectOk(session.subject_id),
          )
          .reduce((sum, session) => sum + session.accumulated_seconds, 0) / 60,
      )
    case 'cards_reviewed':
      return input.reviews.filter((review) => inPeriod(review.reviewed_at))
        .length
    case 'notes_created':
      return input.notes.filter(
        (note) => inPeriod(note.created_at) && subjectOk(note.subject_id),
      ).length
  }
}

/**
 * Markdown export of the owner's own note(s), generated client-side.
 * PDF export does not exist (no server renderer) and is never faked.
 */
export function noteToMarkdown(
  note: StudyNote,
  subjectName?: string | null,
): string {
  const lines = [`# ${note.title}`, '']
  if (subjectName) lines.push(`- Matière / المادة : ${subjectName}`)
  if (note.tags.length > 0) lines.push(`- Étiquettes : ${note.tags.join(', ')}`)
  lines.push(`- Modifiée le : ${note.updated_at.slice(0, 10)}`, '', note.body, '')
  return lines.join('\n')
}

export function notesToMarkdown(
  notes: StudyNote[],
  subjectNameById?: Map<string, string>,
): string {
  return notes
    .map((note) =>
      noteToMarkdown(
        note,
        note.subject_id ? subjectNameById?.get(note.subject_id) : null,
      ),
    )
    .join('\n---\n\n')
}

export async function listMyReviews(
  userId: string,
  limit = 500,
  client?: DbClient,
): Promise<
  ServiceResult<{ id: string; card_id: string; reviewed_at: string }[]>
> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('flashcard_reviews')
    .select('*')
    .eq('user_id', userId)
    .order('reviewed_at', { ascending: false })
    .limit(limit)
  if (error) return backendError(error.message)
  return ok(data ?? [])
}
