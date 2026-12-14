/**
 * Lot B unit tests (node:test, mocked Supabase client).
 * Run: npm run test:connection (connection + academic + grades suites).
 *
 * Prove client-side logic — permission gates, validation mirrors,
 * score/absent rules, transition payloads, own-row student filters,
 * teacher-own and admin-queue filters, provisional-average honesty,
 * error propagation — without real credentials. RLS/triggers are
 * verified only against the real project (GUIDE-CUTOVER smoke tests).
 */
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { resolveModuleSource } from './cutoverCore.ts'
import {
  ADMIN_REVIEW_STATUSES,
  allowedTransitions,
  buildAssessmentPayload,
  buildEntryPayload,
  buildTransitionPayload,
  canCreateAssessment,
  canEditEntries,
  canReviewGrades,
  canViewGradeAudit,
  createAssessment,
  gradeRoster,
  isOwnerEditable,
  listAdminAssessments,
  listGradeAudit,
  listStudentResults,
  listTeacherAssessments,
  provisionalAverage,
  summarizeAssessments,
  transitionAssessment,
  transitionNeedsReason,
  upsertEntries,
  upsertEntryNote,
  validateAssessmentInput,
  validateEntryInput,
  validateReason,
  type AssessmentInput,
} from './gradesService.ts'
import type { DbClient } from './client.ts'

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
  in(...args: unknown[]) {
    return this.record('in', args)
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
  results: Record<
    string,
    { data: unknown; error: { message: string } | null }
  > = {},
  rpcResult: { data: unknown; error: { message: string } | null } = {
    data: [],
    error: null,
  },
) {
  const calls: RecordedCall[] = []
  const rpcCalls: { fn: string; args: unknown }[] = []
  const client = {
    from(table: string) {
      return new MockQuery(
        table,
        results[table] ?? { data: [], error: null },
        calls,
      )
    },
    rpc(fn: string, args: unknown) {
      rpcCalls.push({ fn, args })
      return Promise.resolve(rpcResult)
    },
    functions: {
      invoke() {
        return Promise.resolve({ data: null, error: null })
      },
    },
    storage: {
      from() {
        return {}
      },
    },
  }
  return { client: client as unknown as DbClient, calls, rpcCalls }
}

const validInput: AssessmentInput = {
  subjectId: 'subject-1',
  departmentId: null,
  levelId: null,
  groupId: 'group-1',
  titleFr: 'DS Algorithmique',
  titleAr: 'فرض الخوارزميات',
  assessmentType: 'ds',
  semester: 1,
  academicYear: '2026-2027',
  assessmentDate: null,
  maxScore: 20,
  coefficient: null,
}

/* ------------------------------------------------------------------ */

describe('cutover', () => {
  test('results is cut over to supabase in real profile', () => {
    const source = resolveModuleSource('results', 'configured', false)
    assert.equal(source.effective, 'supabase')
    assert.equal(source.notYetConnected, false)
  })
  test('results falls back to labelled demo only in Demo Mode', () => {
    assert.equal(resolveModuleSource('results', 'missing', true).effective, 'demo')
    assert.equal(
      resolveModuleSource('results', 'missing', false).effective,
      'unavailable',
    )
  })
})

describe('permission gates', () => {
  test('only admin with publish_grades reviews', () => {
    assert.equal(canReviewGrades('admin', ['publish_grades']), true)
    assert.equal(canReviewGrades('admin', ['manage_users']), false)
    assert.equal(canReviewGrades('teacher', ['publish_grades']), false)
    assert.equal(canReviewGrades('student', []), false)
    assert.equal(canReviewGrades(null, []), false)
  })
  test('audit visible to view_audit_logs or publish_grades admins', () => {
    assert.equal(canViewGradeAudit('admin', ['view_audit_logs']), true)
    assert.equal(canViewGradeAudit('admin', ['publish_grades']), true)
    assert.equal(canViewGradeAudit('admin', []), false)
    assert.equal(canViewGradeAudit('teacher', ['view_audit_logs']), false)
  })
  test('teacher creates only for taught subjects; reviewer admin too', () => {
    assert.equal(canCreateAssessment('teacher', [], ['s1'], 's1'), true)
    assert.equal(canCreateAssessment('teacher', [], ['s1'], 's2'), false)
    assert.equal(
      canCreateAssessment('admin', ['publish_grades'], [], 's2'),
      true,
    )
    assert.equal(canCreateAssessment('admin', [], [], 's2'), false)
    assert.equal(canCreateAssessment('student', [], ['s1'], 's1'), false)
  })
  test('entries editable: owner draft/rejected, admin correcting only', () => {
    const own = { status: 'draft' as const, teacher_id: 't1' }
    assert.equal(canEditEntries(own, 't1', 'teacher', []), true)
    assert.equal(
      canEditEntries({ ...own, status: 'submitted' }, 't1', 'teacher', []),
      false,
    )
    assert.equal(
      canEditEntries({ ...own, status: 'published' }, 't1', 'teacher', []),
      false,
    )
    assert.equal(canEditEntries(own, 't2', 'teacher', []), false)
    assert.equal(
      canEditEntries(
        { status: 'correcting', teacher_id: 't1' },
        'a1',
        'admin',
        ['publish_grades'],
      ),
      true,
    )
    assert.equal(
      canEditEntries({ status: 'correcting', teacher_id: 't1' }, 'a1', 'admin', []),
      false,
    )
    assert.equal(
      canEditEntries(
        { status: 'correcting', teacher_id: 't1' },
        't1',
        'teacher',
        [],
      ),
      false,
    )
  })
  test('owner editable statuses', () => {
    assert.equal(isOwnerEditable('draft'), true)
    assert.equal(isOwnerEditable('rejected'), true)
    assert.equal(isOwnerEditable('published'), false)
  })
})

describe('workflow transitions', () => {
  test('owner can only submit from draft/rejected', () => {
    assert.deepEqual(allowedTransitions('draft', 'owner'), ['submitted'])
    assert.deepEqual(allowedTransitions('rejected', 'owner'), ['submitted'])
    assert.deepEqual(allowedTransitions('submitted', 'owner'), [])
    assert.deepEqual(allowedTransitions('published', 'owner'), [])
  })
  test('reviewer transitions match the SQL circuit', () => {
    assert.deepEqual(allowedTransitions('submitted', 'reviewer'), [
      'under_review',
      'approved',
      'rejected',
    ])
    assert.deepEqual(allowedTransitions('under_review', 'reviewer'), [
      'approved',
      'rejected',
    ])
    assert.deepEqual(allowedTransitions('approved', 'reviewer'), ['published'])
    assert.deepEqual(allowedTransitions('published', 'reviewer'), ['correcting'])
    assert.deepEqual(allowedTransitions('correcting', 'reviewer'), ['published'])
    assert.deepEqual(allowedTransitions('draft', 'reviewer'), [])
    assert.deepEqual(allowedTransitions('rejected', 'reviewer'), [])
  })
  test('rejection and correction require a reason', () => {
    assert.equal(transitionNeedsReason('rejected'), true)
    assert.equal(transitionNeedsReason('correcting'), true)
    assert.equal(transitionNeedsReason('published'), false)
    assert.equal(validateReason('  '), 'reason')
    assert.equal(validateReason('ab'), 'reason')
    assert.equal(validateReason('Barème à corriger'), null)
  })
  test('transition payloads carry only status + mandatory reason', () => {
    assert.deepEqual(buildTransitionPayload('submitted'), {
      status: 'submitted',
    })
    assert.deepEqual(buildTransitionPayload('rejected', '  Motif  '), {
      status: 'rejected',
      rejection_reason: 'Motif',
    })
    assert.deepEqual(buildTransitionPayload('correcting', 'Erreur saisie'), {
      status: 'correcting',
      correction_reason: 'Erreur saisie',
    })
    assert.deepEqual(buildTransitionPayload('published', 'ignored'), {
      status: 'published',
    })
  })
})

describe('assessment validation and payload', () => {
  test('valid input passes; payload is a draft with explicit scale', () => {
    assert.deepEqual(validateAssessmentInput(validInput), [])
    const payload = buildAssessmentPayload(validInput, 'teacher-1')
    assert.equal(payload.status, 'draft')
    assert.equal(payload.teacher_id, 'teacher-1')
    assert.equal(payload.max_score, 20)
    assert.equal(payload.coefficient, null)
    assert.equal(payload.group_id, 'group-1')
  })
  test('targeting is mandatory', () => {
    const errors = validateAssessmentInput({
      ...validInput,
      groupId: null,
      levelId: null,
      departmentId: null,
    })
    assert.ok(errors.includes('target'))
  })
  test('bilingual titles, scale and coefficient are checked', () => {
    const errors = validateAssessmentInput({
      ...validInput,
      titleFr: 'x',
      titleAr: '',
      maxScore: 0,
      coefficient: -1,
      semester: 3,
      academicYear: '2026/2027',
    })
    for (const key of [
      'titleFr',
      'titleAr',
      'maxScore',
      'coefficient',
      'semester',
      'academicYear',
    ]) {
      assert.ok(errors.includes(key), key)
    }
  })
  test('createAssessment refuses invalid input without calling backend', async () => {
    const { client, calls } = mockClient()
    const result = await createAssessment(
      { ...validInput, groupId: null },
      'teacher-1',
      client,
    )
    assert.match(result.error ?? '', /validation:/)
    assert.equal(calls.length, 0)
  })
})

describe('entry validation (score / absent)', () => {
  test('score within scale passes, comma decimal accepted', () => {
    assert.equal(
      validateEntryInput(
        { studentId: 's1', scoreText: '12,5', isAbsent: false },
        20,
      ),
      null,
    )
    assert.deepEqual(
      buildEntryPayload('a1', {
        studentId: 's1',
        scoreText: '12,5',
        isAbsent: false,
      }),
      {
        assessment_id: 'a1',
        student_id: 's1',
        score: 12.5,
        is_absent: false,
      },
    )
  })
  test('absent XOR score', () => {
    assert.equal(
      validateEntryInput({ studentId: 's1', scoreText: '', isAbsent: true }, 20),
      null,
    )
    assert.equal(
      validateEntryInput(
        { studentId: 's1', scoreText: '10', isAbsent: true },
        20,
      ),
      'absentWithScore',
    )
    assert.deepEqual(
      buildEntryPayload('a1', { studentId: 's1', scoreText: '', isAbsent: true }),
      { assessment_id: 'a1', student_id: 's1', score: null, is_absent: true },
    )
  })
  test('out-of-scale and non-numeric scores are refused', () => {
    assert.equal(
      validateEntryInput({ studentId: 's1', scoreText: '21', isAbsent: false }, 20),
      'scoreAboveMax',
    )
    assert.equal(
      validateEntryInput({ studentId: 's1', scoreText: '-1', isAbsent: false }, 20),
      'scoreNegative',
    )
    assert.equal(
      validateEntryInput({ studentId: 's1', scoreText: 'abc', isAbsent: false }, 20),
      'scoreNotNumber',
    )
    assert.equal(
      validateEntryInput({ studentId: 's1', scoreText: '', isAbsent: false }, 20),
      null,
    )
  })
  test('upsertEntries skips empty cells and conflicts on assessment+student', async () => {
    const { client, calls } = mockClient({
      grade_entries: { data: [{ id: 'e1' }], error: null },
    })
    const result = await upsertEntries(
      'a1',
      [
        { studentId: 's1', scoreText: '10', isAbsent: false },
        { studentId: 's2', scoreText: '', isAbsent: false },
        { studentId: 's3', scoreText: '', isAbsent: true },
      ],
      20,
      client,
    )
    assert.equal(result.error, null)
    const upsert = calls.find((call) => call.op === 'upsert')
    assert.ok(upsert)
    const rows = upsert.args[0] as unknown[]
    assert.equal(rows.length, 2)
    assert.deepEqual(upsert.args[1], {
      onConflict: 'assessment_id,student_id',
    })
  })
  test('upsertEntries refuses an invalid row before any call', async () => {
    const { client, calls } = mockClient()
    const result = await upsertEntries(
      'a1',
      [{ studentId: 's1', scoreText: '25', isAbsent: false }],
      20,
      client,
    )
    assert.equal(result.error, 'validation:scoreAboveMax')
    assert.equal(calls.length, 0)
  })
})

describe('query filters', () => {
  test('teacher list filters on own teacher_id', async () => {
    const { client, calls } = mockClient()
    await listTeacherAssessments('teacher-1', client)
    assert.ok(
      calls.some(
        (call) =>
          call.table === 'grade_assessments' &&
          call.op === 'eq' &&
          call.args[0] === 'teacher_id' &&
          call.args[1] === 'teacher-1',
      ),
    )
  })
  test('admin queue excludes drafts', async () => {
    const { client, calls } = mockClient()
    await listAdminAssessments(client)
    const filter = calls.find((call) => call.op === 'in')
    assert.ok(filter)
    assert.equal(filter.args[0], 'status')
    assert.deepEqual(filter.args[1], ADMIN_REVIEW_STATUSES)
    assert.ok(!ADMIN_REVIEW_STATUSES.includes('draft'))
  })
  test('student results filter own rows and published only', async () => {
    const { client, calls } = mockClient({
      grade_entries: {
        data: [
          {
            id: 'e1',
            assessment_id: 'a1',
            student_id: 'student-1',
            score: 14,
            is_absent: false,
            grade_assessments: { id: 'a1', status: 'published' },
          },
        ],
        error: null,
      },
    })
    const result = await listStudentResults('student-1', client)
    assert.equal(result.error, null)
    assert.equal(result.data?.length, 1)
    assert.equal(result.data?.[0].entry.id, 'e1')
    assert.equal(result.data?.[0].assessment.id, 'a1')
    const eqs = calls.filter((call) => call.op === 'eq')
    assert.ok(
      eqs.some(
        (call) => call.args[0] === 'student_id' && call.args[1] === 'student-1',
      ),
    )
    assert.ok(
      eqs.some(
        (call) =>
          call.args[0] === 'grade_assessments.status' &&
          call.args[1] === 'published',
      ),
    )
  })
  test('roster goes through the grade_roster RPC', async () => {
    const { client, rpcCalls } = mockClient(
      {},
      {
        data: [{ student_id: 's1', full_name: 'Test', student_number: null }],
        error: null,
      },
    )
    const result = await gradeRoster('a1', client)
    assert.equal(result.data?.length, 1)
    assert.deepEqual(rpcCalls, [
      { fn: 'grade_roster', args: { p_assessment_id: 'a1' } },
    ])
  })
  test('audit list is ordered, limited and optionally scoped', async () => {
    const { client, calls } = mockClient()
    await listGradeAudit('a1', client)
    assert.ok(calls.some((call) => call.op === 'limit'))
    assert.ok(
      calls.some(
        (call) => call.op === 'eq' && call.args[0] === 'assessment_id',
      ),
    )
  })
})

describe('transitions and notes writes', () => {
  test('transitionAssessment sends status+reason payload', async () => {
    const { client, calls } = mockClient({
      grade_assessments: { data: { id: 'a1', status: 'rejected' }, error: null },
    })
    const result = await transitionAssessment(
      'a1',
      'rejected',
      'Notes incomplètes',
      client,
    )
    assert.equal(result.error, null)
    const update = calls.find((call) => call.op === 'update')
    assert.deepEqual(update?.args[0], {
      status: 'rejected',
      rejection_reason: 'Notes incomplètes',
    })
  })
  test('transitionAssessment refuses a missing mandatory reason', async () => {
    const { client, calls } = mockClient()
    const result = await transitionAssessment('a1', 'correcting', ' ', client)
    assert.equal(result.error, 'validation:reason')
    assert.equal(calls.length, 0)
  })
  test('empty private note deletes the note row', async () => {
    const { client, calls } = mockClient()
    const result = await upsertEntryNote('e1', '  ', client)
    assert.equal(result.error, null)
    assert.ok(
      calls.some(
        (call) => call.table === 'grade_entry_notes' && call.op === 'delete',
      ),
    )
  })
})

describe('provisional average honesty', () => {
  test('complete explicit configuration computes a /20 weighted average', () => {
    const average = provisionalAverage([
      { score: 15, isAbsent: false, maxScore: 20, coefficient: 1 },
      { score: 8, isAbsent: false, maxScore: 10, coefficient: 3 },
    ])
    // (15*1 + 16*3) / 4 = 15.75
    assert.equal(average, 15.75)
  })
  test('missing coefficient, absence or empty set returns null', () => {
    assert.equal(
      provisionalAverage([
        { score: 15, isAbsent: false, maxScore: 20, coefficient: null },
      ]),
      null,
    )
    assert.equal(
      provisionalAverage([
        { score: null, isAbsent: true, maxScore: 20, coefficient: 1 },
      ]),
      null,
    )
    assert.equal(provisionalAverage([]), null)
  })
})

describe('dashboard summary and error propagation', () => {
  test('summarizeAssessments counts by workflow bucket', () => {
    const summary = summarizeAssessments([
      { status: 'draft' },
      { status: 'rejected' },
      { status: 'submitted' },
      { status: 'under_review' },
      { status: 'approved' },
      { status: 'published' },
      { status: 'correcting' },
    ])
    assert.deepEqual(summary, {
      drafts: 2,
      pendingReview: 3,
      published: 1,
      correcting: 1,
      total: 7,
    })
  })
  test('backend errors propagate as ServiceResult errors', async () => {
    const { client } = mockClient({
      grade_assessments: { data: null, error: { message: 'rls denied' } },
    })
    const result = await listTeacherAssessments('teacher-1', client)
    assert.equal(result.data, null)
    assert.equal(result.error, 'rls denied')
  })
  test('student query error propagates', async () => {
    const { client } = mockClient({
      grade_entries: { data: null, error: { message: 'boom' } },
    })
    const result = await listStudentResults('student-1', client)
    assert.equal(result.error, 'boom')
  })
})
