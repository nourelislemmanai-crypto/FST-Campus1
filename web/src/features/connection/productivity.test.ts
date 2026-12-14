/**
 * Lot F unit tests (node:test, mocked Supabase client).
 * Run: npm run test:connection (all suites) or npm run test:productivity.
 *
 * Prove client-side logic — cutover, SM-2 simplified SRS fixed cases
 * (5 cards, same as SQL 16), owner filters on every query/update/
 * delete, validation, task/session payload + idempotency args, note
 * attachment path/signed URL, derived-calendar mapping (published
 * only, read-only), progress calculations by source, Markdown export,
 * error propagation — without real credentials. RLS/triggers
 * (owner-only, admin 0 rows, storage paths, reminder producer closed)
 * are verified only against the real project (GUIDE-CUTOVER Lot F).
 */
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { resolveModuleSource } from './cutoverCore.ts'
import {
  SRS_GRADE_QUALITY,
  applySrsReview,
  buildCardPayload,
  buildCompleteTaskArgs,
  buildDeckPayload,
  buildGoalPayload,
  buildNoteAttachmentPayload,
  buildNotePayload,
  buildPomodoroSettingsPayload,
  buildReviewCardArgs,
  buildStartSessionArgs,
  buildStudyQueue,
  buildTaskPayload,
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
  expandTimetableEntries,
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
  listMyTasks,
  listNoteAttachments,
  mergeDerivedCalendarItems,
  nextPomodoroPhase,
  normalizeTags,
  noteAttachmentStoragePath,
  noteToMarkdown,
  notesToMarkdown,
  plannedSecondsForPhase,
  reviewCard,
  safeAttachmentFileName,
  saveMyPomodoroSettings,
  sessionElapsedSeconds,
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
  validateCardInput,
  validateDeckInput,
  validateGoalInput,
  validateNoteAttachmentFile,
  validateNoteInput,
  validatePomodoroSettings,
  validateTaskInput,
  type TaskInput,
} from './productivityService.ts'
import type { DbClient } from './client.ts'
import type {
  AcademicSubject,
  ExamPaper,
  Flashcard,
  PomodoroSession,
  StudyNote,
  StudyTask,
  TimetableEntry,
  UserProgressGoal,
} from '../../types/database.ts'

/* ------------------------------------------------------------------ */
/* Mock Supabase client                                                */
/* ------------------------------------------------------------------ */

interface RecordedCall {
  table: string
  op: string
  args: unknown[]
}

class MockQuery {
  table: string
  result: { data: unknown; error: { message: string } | null }
  calls: RecordedCall[]

  constructor(
    table: string,
    result: { data: unknown; error: { message: string } | null },
    calls: RecordedCall[],
  ) {
    this.table = table
    this.result = result
    this.calls = calls
  }

  private record(op: string, args: unknown[]) {
    this.calls.push({ table: this.table, op, args })
    return this
  }

  select(...args: unknown[]) {
    return this.record('select', args)
  }
  insert(...args: unknown[]) {
    return this.record('insert', args)
  }
  update(...args: unknown[]) {
    return this.record('update', args)
  }
  upsert(...args: unknown[]) {
    return this.record('upsert', args)
  }
  delete(...args: unknown[]) {
    return this.record('delete', args)
  }
  eq(...args: unknown[]) {
    return this.record('eq', args)
  }
  order(...args: unknown[]) {
    return this.record('order', args)
  }
  limit(...args: unknown[]) {
    return this.record('limit', args)
  }
  single() {
    this.record('single', [])
    return Promise.resolve(this.result)
  }
  then(
    resolve: (value: { data: unknown; error: unknown }) => void,
    reject?: (reason: unknown) => void,
  ) {
    return Promise.resolve(this.result).then(resolve, reject)
  }
}

function mockClient(
  options: {
    results?: Record<
      string,
      { data: unknown; error: { message: string } | null }
    >
    rpcResult?: { data: unknown; error: { message: string } | null }
    storageError?: { message: string } | null
  } = {},
) {
  const calls: RecordedCall[] = []
  const rpcCalls: { fn: string; args: unknown }[] = []
  const storageCalls: { op: string; args: unknown[] }[] = []
  const client = {
    from(table: string) {
      return new MockQuery(
        table,
        options.results?.[table] ?? { data: [], error: null },
        calls,
      )
    },
    rpc(fn: string, args: unknown) {
      rpcCalls.push({ fn, args })
      return Promise.resolve(
        options.rpcResult ?? { data: null, error: null },
      )
    },
    functions: {
      invoke() {
        return Promise.resolve({ data: null, error: null })
      },
    },
    storage: {
      from(bucket: string) {
        storageCalls.push({ op: 'from', args: [bucket] })
        return {
          upload(...args: unknown[]) {
            storageCalls.push({ op: 'upload', args })
            return Promise.resolve({
              data: { path: args[0] },
              error: options.storageError ?? null,
            })
          },
          remove(...args: unknown[]) {
            storageCalls.push({ op: 'remove', args })
            return Promise.resolve({ data: [], error: null })
          },
          createSignedUrl(...args: unknown[]) {
            storageCalls.push({ op: 'createSignedUrl', args })
            return Promise.resolve({
              data: { signedUrl: 'https://example.test/signed' },
              error: options.storageError ?? null,
            })
          },
        }
      },
    },
    channel() {
      return { on: () => ({}), subscribe: () => ({}) }
    },
    removeChannel() {
      return Promise.resolve('ok')
    },
  }
  return {
    client: client as unknown as DbClient,
    calls,
    rpcCalls,
    storageCalls,
  }
}

const ME = '11111111-1111-1111-1111-111111111111'
const NOTE = '22222222-2222-2222-2222-222222222222'
const DECK = '33333333-3333-3333-3333-333333333333'
const SUBJECT = '44444444-4444-4444-4444-444444444444'

function ownerFilters(calls: RecordedCall[], table: string) {
  return calls.filter(
    (call) =>
      call.table === table &&
      call.op === 'eq' &&
      call.args[0] === 'user_id' &&
      call.args[1] === ME,
  )
}

function task(overrides: Partial<StudyTask> = {}): StudyTask {
  return {
    id: 'task-1',
    user_id: ME,
    subject_id: null,
    title: 'Réviser',
    description: null,
    priority: 'medium',
    status: 'todo',
    due_at: null,
    reminder_at: null,
    reminder_sent_at: null,
    recurrence: 'none',
    recurrence_until: null,
    completed_at: null,
    spawned_next_task_id: null,
    created_at: '2026-12-14T08:00:00Z',
    updated_at: '2026-12-14T08:00:00Z',
    ...overrides,
  }
}

function card(overrides: Partial<Flashcard> = {}): Flashcard {
  return {
    id: 'card-1',
    deck_id: DECK,
    user_id: ME,
    subject_id: null,
    front: 'Q',
    back: 'A',
    position: 0,
    ease_factor: 2.5,
    interval_days: 0,
    repetitions: 0,
    lapses: 0,
    due_at: '2026-12-14T08:00:00Z',
    last_reviewed_at: null,
    created_at: '2026-12-14T08:00:00Z',
    updated_at: '2026-12-14T08:00:00Z',
    ...overrides,
  }
}

function session(overrides: Partial<PomodoroSession> = {}): PomodoroSession {
  return {
    id: 'session-1',
    user_id: ME,
    session_type: 'focus',
    status: 'running',
    subject_id: null,
    task_id: null,
    deck_id: null,
    planned_seconds: 1500,
    accumulated_seconds: 0,
    started_at: '2026-12-14T08:00:00Z',
    resumed_at: '2026-12-14T08:00:00Z',
    ended_at: null,
    client_session_id: 'client-1',
    created_at: '2026-12-14T08:00:00Z',
    updated_at: '2026-12-14T08:00:00Z',
    ...overrides,
  }
}

function note(overrides: Partial<StudyNote> = {}): StudyNote {
  return {
    id: NOTE,
    user_id: ME,
    subject_id: null,
    chapter_id: null,
    title: 'Note',
    body: 'Corps',
    pinned: false,
    tags: [],
    created_at: '2026-12-14T08:00:00Z',
    updated_at: '2026-12-14T08:00:00Z',
    ...overrides,
  }
}

const taskInput: TaskInput = {
  title: '  Réviser le chapitre 1  ',
  description: null,
  subjectId: SUBJECT,
  priority: 'high',
  status: 'todo',
  dueAt: '2026-12-20T09:00:00.000Z',
  reminderAt: '2026-12-19T09:00:00.000Z',
  recurrence: 'weekly',
  recurrenceUntil: '2027-01-31',
}

/* ------------------------------------------------------------------ */

describe('cutover (Lot F)', () => {
  test('productivity declared supabase: real when configured', () => {
    const source = resolveModuleSource('productivity', 'configured', false)
    assert.equal(source.effective, 'supabase')
    assert.equal(source.notYetConnected, false)
  })

  test('productivity demo only inside explicit Demo Mode', () => {
    assert.equal(
      resolveModuleSource('productivity', 'missing', true).effective,
      'demo',
    )
    assert.equal(
      resolveModuleSource('productivity', 'missing', false).effective,
      'unavailable',
    )
    assert.equal(
      resolveModuleSource('productivity', 'secret_key', true).effective,
      'unavailable',
    )
  })

  test('lot G cut over clubs/services/lostFound/internships/campusMap', () => {
    for (const module of [
      'clubs',
      'services',
      'lostFound',
      'internships',
      'campusMap',
    ] as const) {
      const source = resolveModuleSource(module, 'configured', false)
      assert.equal(source.effective, 'supabase')
      assert.equal(source.notYetConnected, false)
    }
  })
})

describe('SRS SM-2 simplified — fixed cases (SQL 16)', () => {
  test('C1 new card q4 -> EF 2.50 r1 i1', () => {
    assert.deepEqual(
      applySrsReview(
        { easeFactor: 2.5, intervalDays: 0, repetitions: 0, lapses: 0 },
        4,
      ),
      { easeFactor: 2.5, intervalDays: 1, repetitions: 1, lapses: 0 },
    )
  })

  test('C2 q4 again -> EF 2.50 r2 i6', () => {
    assert.deepEqual(
      applySrsReview(
        { easeFactor: 2.5, intervalDays: 1, repetitions: 1, lapses: 0 },
        4,
      ),
      { easeFactor: 2.5, intervalDays: 6, repetitions: 2, lapses: 0 },
    )
  })

  test('C3 q5 -> EF 2.60 r3 i16', () => {
    assert.deepEqual(
      applySrsReview(
        { easeFactor: 2.5, intervalDays: 6, repetitions: 2, lapses: 0 },
        5,
      ),
      { easeFactor: 2.6, intervalDays: 16, repetitions: 3, lapses: 0 },
    )
  })

  test('C4 q3 -> EF 2.46 r4 i39', () => {
    assert.deepEqual(
      applySrsReview(
        { easeFactor: 2.6, intervalDays: 16, repetitions: 3, lapses: 0 },
        3,
      ),
      { easeFactor: 2.46, intervalDays: 39, repetitions: 4, lapses: 0 },
    )
  })

  test('C5 q1 -> EF floor 1.30 r0 i1 lapses+1', () => {
    assert.deepEqual(
      applySrsReview(
        { easeFactor: 1.4, intervalDays: 39, repetitions: 4, lapses: 0 },
        1,
      ),
      { easeFactor: 1.3, intervalDays: 1, repetitions: 0, lapses: 1 },
    )
  })

  test('failing a new card is not a lapse; q0 drops EF by 0.8', () => {
    const failed = applySrsReview(
      { easeFactor: 2.5, intervalDays: 0, repetitions: 0, lapses: 0 },
      0,
    )
    assert.equal(failed.lapses, 0)
    assert.equal(failed.easeFactor, 1.7)
    assert.equal(failed.intervalDays, 1)
  })

  test('grade mapping again/hard/good/easy = 1/3/4/5', () => {
    assert.deepEqual(SRS_GRADE_QUALITY, {
      again: 1,
      hard: 3,
      good: 4,
      easy: 5,
    })
  })

  test('interval capped at 365 days', () => {
    const result = applySrsReview(
      { easeFactor: 2.5, intervalDays: 300, repetitions: 9, lapses: 0 },
      5,
    )
    assert.equal(result.intervalDays, 365)
  })

  test('study queue: due first, dueOnly, deterministic shuffle', () => {
    const now = new Date('2026-12-14T12:00:00Z')
    const dueOld = card({ id: 'due-old', due_at: '2026-12-10T08:00:00Z' })
    const dueNew = card({ id: 'due-new', due_at: '2026-12-14T08:00:00Z' })
    const future = card({
      id: 'future',
      due_at: '2026-12-20T08:00:00Z',
      position: 0,
    })
    assert.equal(isCardDue(dueOld, now), true)
    assert.equal(isCardDue(future, now), false)
    assert.deepEqual(
      buildStudyQueue([future, dueNew, dueOld], { now }).map((c) => c.id),
      ['due-old', 'due-new', 'future'],
    )
    assert.deepEqual(
      buildStudyQueue([future, dueNew], { now, dueOnly: true }).map(
        (c) => c.id,
      ),
      ['due-new'],
    )
    const shuffled = buildStudyQueue([dueOld, dueNew, future], {
      now,
      shuffle: true,
      rng: () => 0,
    })
    assert.deepEqual(
      shuffled.map((c) => c.id).sort(),
      ['due-new', 'due-old', 'future'],
    )
  })
})

describe('validation + payloads', () => {
  test('task validation mirrors SQL checks', () => {
    assert.deepEqual(validateTaskInput(taskInput), [])
    assert.ok(
      validateTaskInput({ ...taskInput, title: '   ' }).includes('title'),
    )
    assert.ok(
      validateTaskInput({
        ...taskInput,
        reminderAt: '2026-12-21T09:00:00.000Z',
      }).includes('reminderAfterDue'),
    )
    assert.ok(
      validateTaskInput({ ...taskInput, dueAt: null }).includes(
        'recurrenceNeedsDue',
      ),
    )
  })

  test('task payload is owner-stamped, trimmed, single-language', () => {
    const payload = buildTaskPayload(ME, taskInput)
    assert.equal(payload.user_id, ME)
    assert.equal(payload.title, 'Réviser le chapitre 1')
    assert.equal(payload.recurrence, 'weekly')
    assert.equal(
      buildTaskPayload(ME, { ...taskInput, recurrence: 'none' })
        .recurrence_until,
      null,
    )
  })

  test('note validation + tag normalization', () => {
    assert.deepEqual(normalizeTags([' Algo ', 'algo', '', 'TD']), [
      'Algo',
      'TD',
    ])
    assert.deepEqual(
      validateNoteInput({
        title: 'N',
        body: 'B',
        subjectId: null,
        chapterId: null,
        pinned: false,
        tags: ['a'],
      }),
      [],
    )
    assert.ok(
      validateNoteInput({
        title: '',
        body: '',
        subjectId: null,
        chapterId: null,
        pinned: false,
        tags: Array.from({ length: 21 }, (_, i) => `t${i}`),
      }).includes('tags'),
    )
    const payload = buildNotePayload(ME, {
      title: ' T ',
      body: '# Markdown',
      subjectId: null,
      chapterId: null,
      pinned: true,
      tags: [' a ', 'A'],
    })
    assert.equal(payload.user_id, ME)
    assert.deepEqual(payload.tags, ['a'])
  })

  test('deck/card/goal/settings validation + payloads', () => {
    assert.deepEqual(
      validateDeckInput({
        title: 'D',
        description: null,
        subjectId: null,
        chapterId: null,
      }),
      [],
    )
    assert.ok(
      validateCardInput({ front: '', back: 'A', subjectId: null, position: 0 })
        .includes('front'),
    )
    assert.equal(
      buildDeckPayload(ME, {
        title: ' D ',
        description: null,
        subjectId: null,
        chapterId: null,
      }).user_id,
      ME,
    )
    assert.equal(
      buildCardPayload(ME, DECK, {
        front: ' Q ',
        back: ' A ',
        subjectId: null,
        position: 2,
      }).deck_id,
      DECK,
    )
    assert.deepEqual(
      validatePomodoroSettings({
        focusMinutes: 25,
        shortBreakMinutes: 5,
        longBreakMinutes: 15,
        cyclesBeforeLongBreak: 4,
      }),
      [],
    )
    assert.ok(
      validatePomodoroSettings({
        focusMinutes: 0,
        shortBreakMinutes: 5,
        longBreakMinutes: 15,
        cyclesBeforeLongBreak: 4,
      }).includes('focusMinutes'),
    )
    assert.equal(
      buildPomodoroSettingsPayload(ME, {
        focusMinutes: 25,
        shortBreakMinutes: 5,
        longBreakMinutes: 15,
        cyclesBeforeLongBreak: 4,
      }).focus_minutes,
      25,
    )
    assert.ok(
      validateGoalInput({
        title: 'G',
        metric: 'tasks_completed',
        targetValue: 0,
        periodStart: '2026-12-01',
        periodEnd: '2026-12-31',
        subjectId: null,
      }).includes('targetValue'),
    )
    assert.equal(
      buildGoalPayload(ME, {
        title: 'G',
        metric: 'focus_minutes',
        targetValue: 300,
        periodStart: '2026-12-01',
        periodEnd: '2026-12-31',
        subjectId: null,
      }).user_id,
      ME,
    )
  })
})

describe('owner filters on every operation', () => {
  test('tasks list/create/update/delete filter own user_id', async () => {
    const { client, calls } = mockClient({
      results: {
        study_tasks: { data: task(), error: null },
      },
    })
    await listMyTasks(ME, client)
    await createTask(ME, taskInput, client)
    await updateTask(ME, 'task-1', taskInput, client)
    await deleteTask(ME, 'task-1', client)
    assert.ok(ownerFilters(calls, 'study_tasks').length >= 3)
    const insert = calls.find(
      (call) => call.table === 'study_tasks' && call.op === 'insert',
    )
    assert.ok(insert)
    assert.equal((insert.args[0] as { user_id: string }).user_id, ME)
    const update = calls.find(
      (call) => call.table === 'study_tasks' && call.op === 'update',
    )
    assert.ok(update)
    assert.equal(
      'user_id' in (update.args[0] as Record<string, unknown>),
      false,
    )
  })

  test('notes/decks/cards/goals/reminders filter own user_id', async () => {
    const { client, calls } = mockClient({
      results: {
        study_notes: { data: note(), error: null },
        flashcard_decks: { data: { id: DECK }, error: null },
        flashcards: { data: card(), error: null },
        user_progress_goals: { data: { id: 'goal-1' }, error: null },
        calendar_reminders: { data: { id: 'rem-1' }, error: null },
      },
    })
    await listMyNotes(ME, client)
    await createNote(
      ME,
      {
        title: 'N',
        body: 'B',
        subjectId: null,
        chapterId: null,
        pinned: false,
        tags: [],
      },
      client,
    )
    await updateNote(
      ME,
      NOTE,
      {
        title: 'N',
        body: 'B',
        subjectId: null,
        chapterId: null,
        pinned: false,
        tags: [],
      },
      client,
    )
    await setNotePinned(ME, NOTE, true, client)
    await deleteNote(ME, NOTE, client)
    await listMyDecks(ME, client)
    await createDeck(
      ME,
      { title: 'D', description: null, subjectId: null, chapterId: null },
      client,
    )
    await updateDeck(
      ME,
      DECK,
      { title: 'D', description: null, subjectId: null, chapterId: null },
      client,
    )
    await deleteDeck(ME, DECK, client)
    await listMyCards(ME, DECK, client)
    await createCard(
      ME,
      DECK,
      { front: 'Q', back: 'A', subjectId: null, position: 0 },
      client,
    )
    await updateCard(
      ME,
      'card-1',
      { front: 'Q', back: 'A', subjectId: null, position: 0 },
      client,
    )
    await deleteCard(ME, 'card-1', client)
    await listMyGoals(ME, client)
    await createGoal(
      ME,
      {
        title: 'G',
        metric: 'tasks_completed',
        targetValue: 5,
        periodStart: '2026-12-01',
        periodEnd: '2026-12-31',
        subjectId: null,
      },
      client,
    )
    await updateGoal(
      ME,
      'goal-1',
      {
        title: 'G',
        metric: 'tasks_completed',
        targetValue: 5,
        periodStart: '2026-12-01',
        periodEnd: '2026-12-31',
        subjectId: null,
      },
      client,
    )
    await deleteGoal(ME, 'goal-1', client)
    await listMyCalendarReminders(ME, client)
    await createCalendarReminder(
      ME,
      'exam_paper',
      'exam-1',
      '2026-12-20T08:00:00.000Z',
      client,
    )
    await deleteCalendarReminder(ME, 'rem-1', client)
    for (const [table, minimum] of [
      ['study_notes', 4],
      ['flashcard_decks', 3],
      ['flashcards', 3],
      ['user_progress_goals', 3],
      // list + delete filter user_id; create stamps it in the payload.
      ['calendar_reminders', 2],
    ] as const) {
      assert.ok(
        ownerFilters(calls, table).length >= minimum,
        `${table} owner filters`,
      )
    }
    const reminderInsert = calls.find(
      (call) => call.table === 'calendar_reminders' && call.op === 'insert',
    )
    assert.ok(reminderInsert)
    assert.equal(
      (reminderInsert.args[0] as { user_id: string }).user_id,
      ME,
    )
    // Card update never writes SRS columns directly.
    const cardUpdate = calls.find(
      (call) => call.table === 'flashcards' && call.op === 'update',
    )
    const payload = cardUpdate?.args[0] as Record<string, unknown>
    assert.equal('ease_factor' in payload, false)
    assert.equal('due_at' in payload, false)
  })

  test('pomodoro settings/sessions/reviews filter own user_id', async () => {
    const { client, calls } = mockClient({
      results: {
        pomodoro_settings: { data: [], error: null },
        pomodoro_sessions: { data: [], error: null },
        flashcard_reviews: { data: [], error: null },
      },
    })
    await getMyPomodoroSettings(ME, client)
    await saveMyPomodoroSettings(
      ME,
      {
        focusMinutes: 25,
        shortBreakMinutes: 5,
        longBreakMinutes: 15,
        cyclesBeforeLongBreak: 4,
      },
      client,
    )
    await listMyPomodoroSessions(ME, 10, client)
    await deletePomodoroSession(ME, 'session-1', client)
    await listMyReviews(ME, 10, client)
    assert.ok(ownerFilters(calls, 'pomodoro_settings').length >= 1)
    assert.ok(ownerFilters(calls, 'pomodoro_sessions').length >= 2)
    assert.ok(ownerFilters(calls, 'flashcard_reviews').length >= 1)
    const upsert = calls.find((call) => call.op === 'upsert')
    assert.ok(upsert)
    assert.equal((upsert.args[0] as { user_id: string }).user_id, ME)
  })
})

describe('RPC args + idempotency logic', () => {
  test('complete task args + RPC name', async () => {
    assert.deepEqual(buildCompleteTaskArgs('task-1', true), {
      p_task_id: 'task-1',
      p_completed: true,
    })
    const { client, rpcCalls } = mockClient({
      rpcResult: { data: task({ status: 'done' }), error: null },
    })
    const result = await completeTask('task-1', true, client)
    assert.equal(result.data?.status, 'done')
    assert.deepEqual(rpcCalls, [
      {
        fn: 'complete_study_task',
        args: { p_task_id: 'task-1', p_completed: true },
      },
    ])
  })

  test('review args carry client_review_id; bad quality refused locally', async () => {
    assert.deepEqual(buildReviewCardArgs('card-1', 4, 'rev-1'), {
      p_card_id: 'card-1',
      p_quality: 4,
      p_client_review_id: 'rev-1',
    })
    const { client, rpcCalls } = mockClient({
      rpcResult: { data: card(), error: null },
    })
    await reviewCard('card-1', 4, 'rev-1', client)
    assert.equal(rpcCalls[0]?.fn, 'review_flashcard')
    const refused = await reviewCard('card-1', 9, 'rev-2', client)
    assert.equal(refused.error, 'validation:quality')
    assert.equal(rpcCalls.length, 1)
  })

  test('start session args carry client_session_id + links', async () => {
    const args = buildStartSessionArgs({
      clientSessionId: 'client-1',
      sessionType: 'focus',
      plannedSeconds: 1500,
      subjectId: SUBJECT,
      taskId: 'task-1',
      deckId: null,
    })
    assert.equal(args.p_client_session_id, 'client-1')
    assert.equal(args.p_task_id, 'task-1')
    const { client, rpcCalls } = mockClient({
      rpcResult: { data: session(), error: null },
    })
    await startPomodoroSession(
      {
        clientSessionId: 'client-1',
        sessionType: 'focus',
        plannedSeconds: 1500,
        subjectId: null,
        taskId: null,
        deckId: null,
      },
      client,
    )
    assert.equal(rpcCalls[0]?.fn, 'start_pomodoro_session')
    const refused = await startPomodoroSession(
      {
        clientSessionId: 'client-2',
        sessionType: 'focus',
        plannedSeconds: 10,
        subjectId: null,
        taskId: null,
        deckId: null,
      },
      client,
    )
    assert.equal(refused.error, 'validation:plannedSeconds')
    await setPomodoroSessionState('session-1', 'pause', client)
    assert.equal(rpcCalls[1]?.fn, 'set_pomodoro_session_state')
    assert.deepEqual(rpcCalls[1]?.args, {
      p_session_id: 'session-1',
      p_action: 'pause',
    })
  })

  test('progress RPC is own-only (no user parameter)', async () => {
    const { client, rpcCalls } = mockClient({
      rpcResult: {
        data: { tasks_total: 3, tasks_done: 1 },
        error: null,
      },
    })
    const result = await getMyProductivityProgress(client)
    assert.equal(result.data?.tasks_total, 3)
    assert.deepEqual(rpcCalls, [
      { fn: 'my_productivity_progress', args: undefined },
    ])
  })
})

describe('pomodoro timing logic', () => {
  test('remaining excludes paused time and caps at planned', () => {
    const running = session()
    assert.equal(
      sessionRemainingSeconds(
        running,
        new Date('2026-12-14T08:10:00Z'),
      ),
      900,
    )
    const paused = session({
      status: 'paused',
      accumulated_seconds: 600,
      resumed_at: null,
    })
    assert.equal(
      sessionElapsedSeconds(paused, new Date('2026-12-14T09:00:00Z')),
      600,
    )
    assert.equal(
      sessionRemainingSeconds(
        running,
        new Date('2026-12-14T10:00:00Z'),
      ),
      0,
    )
  })

  test('next phase: long break after 4th focus, never auto-starts', () => {
    assert.deepEqual(nextPomodoroPhase('focus', 0, 4), {
      next: 'short_break',
      focusInCycle: 1,
    })
    assert.deepEqual(nextPomodoroPhase('focus', 3, 4), {
      next: 'long_break',
      focusInCycle: 0,
    })
    assert.deepEqual(nextPomodoroPhase('short_break', 1, 4), {
      next: 'focus',
      focusInCycle: 1,
    })
    assert.equal(
      plannedSecondsForPhase('focus', {
        focusMinutes: 25,
        shortBreakMinutes: 5,
        longBreakMinutes: 15,
        cyclesBeforeLongBreak: 4,
      }),
      1500,
    )
  })
})

describe('note attachments', () => {
  test('path is owner/note/file with ASCII-safe name', () => {
    assert.equal(safeAttachmentFileName('révision finale.pdf'), 'revision-finale.pdf')
    assert.equal(
      noteAttachmentStoragePath(ME, NOTE, 'révision finale.pdf'),
      `${ME}/${NOTE}/revision-finale.pdf`,
    )
    const payload = buildNoteAttachmentPayload(
      ME,
      NOTE,
      `${ME}/${NOTE}/a.pdf`,
      { name: 'a.pdf', size: 10, type: 'application/pdf' },
    )
    assert.equal(payload.user_id, ME)
    assert.equal(payload.note_id, NOTE)
  })

  test('file validation: type + 10 Mo', () => {
    assert.deepEqual(
      validateNoteAttachmentFile({
        name: 'a.pdf',
        size: 100,
        type: 'application/pdf',
      }),
      [],
    )
    assert.ok(
      validateNoteAttachmentFile({
        name: 'a.exe',
        size: 100,
        type: 'application/octet-stream',
      }).includes('fileType'),
    )
    assert.ok(
      validateNoteAttachmentFile({
        name: 'a.pdf',
        size: 20_000_000,
        type: 'application/pdf',
      }).includes('fileSize'),
    )
  })

  test('upload then metadata; signed URL TTL 900; delete own', async () => {
    const { client, calls, storageCalls } = mockClient({
      results: {
        note_attachments: {
          data: { id: 'att-1', storage_path: `${ME}/${NOTE}/a.pdf` },
          error: null,
        },
      },
    })
    const file = {
      name: 'a.pdf',
      size: 100,
      type: 'application/pdf',
    } as Blob & { name: string; size: number; type: string }
    const uploaded = await uploadNoteAttachment(ME, NOTE, file, client)
    assert.equal(uploaded.error, null)
    assert.ok(
      storageCalls.some(
        (call) =>
          call.op === 'from' && call.args[0] === 'note-attachments',
      ),
    )
    assert.ok(
      storageCalls.some(
        (call) =>
          call.op === 'upload' &&
          call.args[0] === `${ME}/${NOTE}/a.pdf`,
      ),
    )
    await listNoteAttachments(ME, NOTE, client)
    assert.ok(ownerFilters(calls, 'note_attachments').length >= 1)
    const signed = await signedNoteAttachmentUrl(
      `${ME}/${NOTE}/a.pdf`,
      client,
    )
    assert.equal(signed.data, 'https://example.test/signed')
    assert.ok(
      storageCalls.some(
        (call) =>
          call.op === 'createSignedUrl' && call.args[1] === 900,
      ),
    )
    await deleteNoteAttachment(
      ME,
      {
        id: 'att-1',
        note_id: NOTE,
        user_id: ME,
        storage_path: `${ME}/${NOTE}/a.pdf`,
        file_name: 'a.pdf',
        file_size_bytes: 100,
        mime_type: 'application/pdf',
        created_at: '2026-12-14T08:00:00Z',
      },
      client,
    )
    assert.ok(ownerFilters(calls, 'note_attachments').length >= 2)
  })

  test('metadata failure removes the uploaded object', async () => {
    const { client, storageCalls } = mockClient({
      results: {
        note_attachments: {
          data: null,
          error: { message: 'insert failed' },
        },
      },
    })
    const file = {
      name: 'a.pdf',
      size: 100,
      type: 'application/pdf',
    } as Blob & { name: string; size: number; type: string }
    const result = await uploadNoteAttachment(ME, NOTE, file, client)
    assert.equal(result.error, 'insert failed')
    assert.ok(storageCalls.some((call) => call.op === 'remove'))
  })
})

describe('derived calendar mapping', () => {
  const subject: AcademicSubject = {
    id: SUBJECT,
    department_id: 'dept-1',
    level_id: null,
    semester: 1,
    academic_year: null,
    code: 'ALGO',
    name_fr: 'Algorithmique',
    name_ar: 'الخوارزميات',
    description_fr: null,
    description_ar: null,
    credits: null,
    is_active: true,
    created_by: null,
    created_at: '2026-12-14T08:00:00Z',
    updated_at: '2026-12-14T08:00:00Z',
  }

  function timetable(
    overrides: Partial<TimetableEntry> = {},
  ): TimetableEntry {
    return {
      id: 'tt-1',
      group_id: 'group-1',
      subject_id: SUBJECT,
      teacher_id: null,
      weekday: 1,
      start_time: '08:00:00',
      end_time: '10:00:00',
      room: 'A1',
      entry_type: 'cours',
      semester: 1,
      academic_year: null,
      status: 'published',
      published_by: null,
      published_at: '2026-12-01T08:00:00Z',
      created_by: null,
      created_at: '2026-12-01T08:00:00Z',
      updated_at: '2026-12-01T08:00:00Z',
      ...overrides,
    }
  }

  test('timetable expands Mondays only; drafts excluded', () => {
    // 2026-12-14 is a Monday; range covers two Mondays.
    const items = expandTimetableEntries(
      [timetable(), timetable({ id: 'tt-draft', status: 'draft' })],
      new Map([[SUBJECT, subject]]),
      new Date(2026, 11, 14),
      new Date(2026, 11, 27),
    )
    assert.equal(items.length, 2)
    assert.equal(items[0]?.startsAt, '2026-12-14T08:00:00')
    assert.equal(items[1]?.startsAt, '2026-12-21T08:00:00')
    assert.equal(items[0]?.readOnly, true)
    assert.equal(items[0]?.href, '/modules/timetable')
    assert.equal(items[0]?.titleFr, 'Algorithmique')
    assert.equal(items[0]?.location, 'A1')
  })

  test('merge: own tasks/sessions + published exam/announcement only', () => {
    const exam: ExamPaper = {
      id: 'exam-1',
      subject_id: SUBJECT,
      title_fr: 'Examen Algorithmique',
      title_ar: 'امتحان الخوارزميات',
      session_label: null,
      academic_year: null,
      semester: 1,
      exam_date: '2026-12-18',
      source_note: null,
      version: 1,
      status: 'published',
      withdrawn_reason: null,
      created_by: null,
      published_by: null,
      published_at: '2026-12-01T08:00:00Z',
      created_at: '2026-12-01T08:00:00Z',
      updated_at: '2026-12-01T08:00:00Z',
    }
    const items = mergeDerivedCalendarItems(
      {
        tasks: [
          task({ id: 't1', due_at: '2026-12-15T09:00:00' }),
          task({ id: 't2', due_at: null }),
        ],
        sessions: [session()],
        timetableEntries: [timetable()],
        subjects: [subject],
        exams: [exam, { ...exam, id: 'exam-draft', status: 'draft' }],
        announcements: [
          {
            id: 'ann-1',
            title_fr: 'Annonce',
            title_ar: 'إعلان',
            body_fr: 'B',
            body_ar: 'ب',
            audience: 'all',
            department_id: null,
            level_id: null,
            group_id: null,
            is_published: true,
            published_at: '2026-12-14T10:00:00',
            created_by: null,
            created_at: '2026-12-14T10:00:00Z',
            updated_at: '2026-12-14T10:00:00Z',
          },
          {
            id: 'ann-draft',
            title_fr: 'Brouillon',
            title_ar: 'مسودة',
            body_fr: 'B',
            body_ar: 'ب',
            audience: 'all',
            is_published: false,
            published_at: null,
            created_by: null,
            department_id: null,
            level_id: null,
            group_id: null,
            created_at: '2026-12-14T10:00:00Z',
            updated_at: '2026-12-14T10:00:00Z',
          },
        ],
      },
      new Date(2026, 11, 14),
      new Date(2026, 11, 20),
    )
    const sources = items.map((item) => item.source)
    assert.ok(sources.includes('task'))
    assert.ok(sources.includes('session'))
    assert.ok(sources.includes('timetable_entry'))
    assert.ok(sources.includes('exam_paper'))
    assert.ok(sources.includes('announcement'))
    assert.equal(
      items.filter((item) => item.source === 'exam_paper').length,
      1,
    )
    assert.ok(items.every((item) => item.readOnly === true))
    const sorted = [...items].sort((a, b) =>
      a.startsAt.localeCompare(b.startsAt),
    )
    assert.deepEqual(
      items.map((item) => item.id),
      sorted.map((item) => item.id),
    )
  })

  test('derived sources query published official rows + own rows', async () => {
    const { client, calls } = mockClient()
    const result = await listDerivedCalendarSources(ME, client)
    assert.equal(result.error, null)
    const publishedFilters = calls.filter(
      (call) =>
        call.op === 'eq' &&
        ((call.args[0] === 'status' && call.args[1] === 'published') ||
          (call.args[0] === 'is_published' && call.args[1] === true) ||
          (call.args[0] === 'is_active' && call.args[1] === true)),
    )
    assert.ok(publishedFilters.length >= 3)
    assert.ok(ownerFilters(calls, 'study_tasks').length >= 1)
    assert.ok(ownerFilters(calls, 'pomodoro_sessions').length >= 1)
  })
})

describe('filters, progress, goals, export', () => {
  test('task filters: status/priority/due/query + sort', () => {
    const now = new Date('2026-12-14T12:00:00Z')
    const tasks = [
      task({
        id: 'overdue',
        title: 'Ancienne',
        due_at: '2026-12-10T09:00:00Z',
        priority: 'high',
      }),
      task({
        id: 'today',
        title: 'Algo TD',
        due_at: '2026-12-14T18:00:00Z',
      }),
      task({ id: 'done', title: 'Faite', status: 'done' }),
      task({ id: 'nodue', title: 'Libre', due_at: null }),
    ]
    assert.deepEqual(
      filterTasks(
        tasks,
        {
          query: '',
          status: 'all',
          priority: 'all',
          subjectId: 'all',
          due: 'overdue',
        },
        now,
      ).map((t) => t.id),
      ['overdue'],
    )
    assert.deepEqual(
      filterTasks(
        tasks,
        {
          query: 'algo',
          status: 'all',
          priority: 'all',
          subjectId: 'all',
          due: 'all',
        },
        now,
      ).map((t) => t.id),
      ['today'],
    )
    assert.deepEqual(
      filterTasks(
        tasks,
        {
          query: '',
          status: 'all',
          priority: 'all',
          subjectId: 'all',
          due: 'no_due',
        },
        now,
      ).map((t) => t.id),
      ['done', 'nodue'],
    )
  })

  test('note filters: pinned first, search covers tags', () => {
    const notes = [
      note({ id: 'n1', title: 'A', updated_at: '2026-12-14T09:00:00Z' }),
      note({
        id: 'n2',
        title: 'B',
        pinned: true,
        tags: ['algo'],
        updated_at: '2026-12-13T09:00:00Z',
      }),
    ]
    assert.deepEqual(
      filterNotes(notes, '', 'all', false).map((n) => n.id),
      ['n2', 'n1'],
    )
    assert.deepEqual(
      filterNotes(notes, 'algo', 'all', false).map((n) => n.id),
      ['n2'],
    )
    assert.deepEqual(
      filterNotes(notes, '', 'all', true).map((n) => n.id),
      ['n2'],
    )
  })

  test('progress by source: separated, null percent without data', () => {
    const empty = computeProgressBySource({
      tasks: [],
      sessions: [],
      cards: [],
      reviewsCount: 0,
      notes: [],
      now: new Date('2026-12-14T12:00:00Z'),
    })
    assert.equal(empty.tasksPercent, null)
    const progress = computeProgressBySource({
      tasks: [
        task({ id: 'a', status: 'done' }),
        task({ id: 'b', status: 'todo' }),
      ],
      sessions: [
        session({
          status: 'completed',
          accumulated_seconds: 1500,
          ended_at: '2026-12-14T08:25:00Z',
        }),
        session({
          id: 'break',
          session_type: 'short_break',
          status: 'completed',
          accumulated_seconds: 300,
          ended_at: '2026-12-14T08:30:00Z',
        }),
      ],
      cards: [
        card({ id: 'due', due_at: '2026-12-14T08:00:00Z' }),
        card({ id: 'future', due_at: '2026-12-20T08:00:00Z' }),
      ],
      reviewsCount: 7,
      notes: [note()],
      now: new Date('2026-12-14T12:00:00Z'),
    })
    assert.equal(progress.tasksPercent, 50)
    assert.equal(progress.focusMinutes, 25)
    assert.equal(progress.focusSessions, 1)
    assert.equal(progress.cardsDue, 1)
    assert.equal(progress.cardsReviewed, 7)
    assert.equal(progress.notesTotal, 1)
  })

  test('goal progress counts real rows inside the period only', () => {
    const goal: UserProgressGoal = {
      id: 'goal-1',
      user_id: ME,
      subject_id: null,
      title: 'G',
      metric: 'tasks_completed',
      target_value: 10,
      period_start: '2026-12-01',
      period_end: '2026-12-31',
      created_at: '2026-12-01T08:00:00Z',
      updated_at: '2026-12-01T08:00:00Z',
    }
    const input = {
      tasks: [
        task({
          id: 'in',
          status: 'done',
          completed_at: '2026-12-10T09:00:00Z',
        }),
        task({
          id: 'out',
          status: 'done',
          completed_at: '2026-11-10T09:00:00Z',
        }),
        task({ id: 'open', status: 'todo' }),
      ],
      sessions: [
        session({
          status: 'completed',
          accumulated_seconds: 3600,
          ended_at: '2026-12-10T09:00:00Z',
        }),
      ],
      reviews: [{ reviewed_at: '2026-12-10T09:00:00Z' }],
      notes: [note({ created_at: '2026-12-05T09:00:00Z' })],
    }
    assert.equal(goalProgressValue(goal, input), 1)
    assert.equal(
      goalProgressValue({ ...goal, metric: 'focus_minutes' }, input),
      60,
    )
    assert.equal(
      goalProgressValue({ ...goal, metric: 'cards_reviewed' }, input),
      1,
    )
    assert.equal(
      goalProgressValue({ ...goal, metric: 'notes_created' }, input),
      1,
    )
  })

  test('markdown export contains own note content + metadata', () => {
    const markdown = noteToMarkdown(
      note({ title: 'Algo', body: '# Tri\n\nContenu', tags: ['td'] }),
      'Algorithmique',
    )
    assert.ok(markdown.startsWith('# Algo'))
    assert.ok(markdown.includes('Algorithmique'))
    assert.ok(markdown.includes('Contenu'))
    const all = notesToMarkdown([note({ title: 'A' }), note({ title: 'B' })])
    assert.ok(all.includes('# A'))
    assert.ok(all.includes('# B'))
    assert.ok(all.includes('---'))
  })
})

describe('error propagation + unconfigured guard', () => {
  test('backend errors propagate as machine codes', async () => {
    const { client } = mockClient({
      results: {
        study_tasks: {
          data: null,
          error: { message: 'permission denied' },
        },
      },
    })
    const result = await listMyTasks(ME, client)
    assert.equal(result.data, null)
    assert.equal(result.error, 'permission denied')
  })

  test('validation errors never reach the backend', async () => {
    const { client, calls } = mockClient()
    const result = await createTask(
      ME,
      { ...taskInput, title: '' },
      client,
    )
    assert.equal(result.error, 'validation:title')
    assert.equal(calls.length, 0)
  })

  test('services refuse without a client instead of touching Supabase', async () => {
    // No injected client and no VITE_ config under node:test.
    const result = await listMyTasks(ME)
    assert.equal(result.error, 'not_configured')
    const rpc = await completeTask('task-1', true)
    assert.equal(rpc.error, 'not_configured')
  })
})
