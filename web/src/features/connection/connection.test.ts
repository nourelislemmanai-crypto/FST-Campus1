/**
 * Connection-layer unit tests (node:test, mocked Supabase client).
 * Run: npm run test:connection
 *
 * These prove the client-side logic — cutover resolution, permission
 * gates, validation, payloads, own-row filters, assistant parsing —
 * without real credentials. RLS enforcement itself can only be
 * verified against the real project (user smoke test).
 */
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { resolveModuleSource } from './cutoverCore.ts'
import {
  buildAnnouncementPayload,
  canManageAnnouncements,
  createRealAnnouncement,
  deleteRealAnnouncement,
  listRealAnnouncements,
  updateRealAnnouncement,
  validateAnnouncementInput,
  type AnnouncementInput,
} from './announcementsService.ts'
import {
  canManageStructure,
  createDepartment,
  deleteGroup,
  listAcademicStructure,
  validateDepartmentInput,
  validateGroupInput,
  validateLevelInput,
} from './structureService.ts'
import {
  deleteMyNotification,
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from './notificationsService.ts'
import {
  askAssistant,
  buildAssistantRequest,
  parseAssistantResponse,
} from './assistantService.ts'
import { toAuthErrorCode } from '../auth/authErrors.ts'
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
  delete(...args: unknown[]) {
    return this.record('delete', args)
  }
  eq(...args: unknown[]) {
    return this.record('eq', args)
  }
  order(...args: unknown[]) {
    return this.record('order', args)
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
  results: Record<string, { data: unknown; error: { message: string } | null }>,
  extras: {
    rpcResult?: { data: unknown; error: { message: string } | null }
    invokeResult?: { data: unknown; error: { message: string } | null }
  } = {},
) {
  const calls: RecordedCall[] = []
  const rpcCalls: { fn: string; args: unknown }[] = []
  const invokeCalls: { fn: string; body: unknown }[] = []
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
      return Promise.resolve(
        extras.rpcResult ?? { data: null, error: null },
      )
    },
    functions: {
      invoke(fn: string, options: { body: unknown }) {
        invokeCalls.push({ fn, body: options.body })
        return Promise.resolve(
          extras.invokeResult ?? { data: null, error: null },
        )
      },
    },
  }
  return {
    client: client as unknown as DbClient,
    calls,
    rpcCalls,
    invokeCalls,
  }
}

const validAnnouncement: AnnouncementInput = {
  titleFr: 'Rentrée universitaire',
  titleAr: 'الدخول الجامعي',
  bodyFr: 'Texte officiel de test.',
  bodyAr: 'نص رسمي للاختبار.',
  audience: 'student',
  departmentId: null,
  levelId: null,
  groupId: null,
  isPublished: true,
}

/* ------------------------------------------------------------------ */

describe('cutover resolution (D-NEW-01)', () => {
  test('declared supabase + configured -> real', () => {
    const source = resolveModuleSource('announcements', 'configured', false)
    assert.equal(source.effective, 'supabase')
    assert.equal(source.notYetConnected, false)
  })

  test('declared supabase + missing + demo mode -> labelled demo', () => {
    const source = resolveModuleSource('announcements', 'missing', true)
    assert.equal(source.effective, 'demo')
  })

  test('declared supabase + missing + no demo -> unavailable, never fake real', () => {
    const source = resolveModuleSource('announcements', 'missing', false)
    assert.equal(source.effective, 'unavailable')
  })

  test('secret key config -> unavailable for every module', () => {
    assert.equal(
      resolveModuleSource('auth', 'secret_key', true).effective,
      'unavailable',
    )
    assert.equal(
      resolveModuleSource('community', 'secret_key', false).effective,
      'unavailable',
    )
  })

  // Lot G: clubs/services/lostFound/internships/campusMap cut over to
  // Supabase (SQL 17) — no module remains declared demo.
  test('lot G modules + configured -> supabase, no warning flag', () => {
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

  test('lot G modules + demo mode -> labelled demo store', () => {
    const source = resolveModuleSource('clubs', 'missing', true)
    assert.equal(source.effective, 'demo')
    assert.equal(source.notYetConnected, false)
  })

  test('lot G modules + not configured, no demo -> unavailable', () => {
    const source = resolveModuleSource('services', 'missing', false)
    assert.equal(source.effective, 'unavailable')
  })
})

describe('permission gates (UI mirror of RLS)', () => {
  test('announcements: admin + permission only', () => {
    assert.equal(canManageAnnouncements('admin', ['manage_announcements']), true)
    assert.equal(canManageAnnouncements('admin', []), false)
    assert.equal(canManageAnnouncements('teacher', ['manage_announcements']), false)
    assert.equal(canManageAnnouncements('student', ['manage_announcements']), false)
    assert.equal(canManageAnnouncements(null, ['manage_announcements']), false)
  })

  test('structure: admin + manage_academic_structure only', () => {
    assert.equal(
      canManageStructure('admin', ['manage_academic_structure']),
      true,
    )
    assert.equal(canManageStructure('admin', ['manage_announcements']), false)
    assert.equal(
      canManageStructure('teacher', ['manage_academic_structure']),
      false,
    )
  })
})

describe('announcements service', () => {
  test('validation mirrors schema checks', () => {
    assert.deepEqual(validateAnnouncementInput(validAnnouncement), [])
    assert.ok(
      validateAnnouncementInput({ ...validAnnouncement, titleFr: 'ab' }).includes(
        'titleFr',
      ),
    )
    assert.ok(
      validateAnnouncementInput({ ...validAnnouncement, bodyAr: '' }).includes(
        'bodyAr',
      ),
    )
  })

  test('payload: published_at set on publish, cleared on draft, kept on edit', () => {
    const published = buildAnnouncementPayload(
      validAnnouncement,
      null,
      '2026-12-08T10:00:00.000Z',
    )
    assert.equal(published.published_at, '2026-12-08T10:00:00.000Z')
    assert.equal(published.is_published, true)

    const draft = buildAnnouncementPayload(
      { ...validAnnouncement, isPublished: false },
      '2026-12-01T10:00:00.000Z',
    )
    assert.equal(draft.published_at, null)

    const edited = buildAnnouncementPayload(
      validAnnouncement,
      '2026-12-01T10:00:00.000Z',
      '2026-12-08T10:00:00.000Z',
    )
    assert.equal(edited.published_at, '2026-12-01T10:00:00.000Z')
  })

  test('list returns rows, propagates backend error', async () => {
    const okMock = mockClient({
      academic_announcements: { data: [{ id: 'a1' }], error: null },
    })
    const listed = await listRealAnnouncements(okMock.client)
    assert.equal(listed.error, null)
    assert.equal(listed.data?.length, 1)

    const errMock = mockClient({
      academic_announcements: {
        data: null,
        error: { message: 'permission denied' },
      },
    })
    const failed = await listRealAnnouncements(errMock.client)
    assert.equal(failed.data, null)
    assert.equal(failed.error, 'permission denied')
  })

  test('create sends trimmed payload; invalid input never reaches backend', async () => {
    const mock = mockClient({
      academic_announcements: { data: { id: 'a2' }, error: null },
    })
    const created = await createRealAnnouncement(
      { ...validAnnouncement, titleFr: '  Rentrée universitaire  ' },
      mock.client,
    )
    assert.equal(created.error, null)
    const insert = mock.calls.find((call) => call.op === 'insert')
    assert.ok(insert)
    assert.equal(
      ((insert as RecordedCall).args[0] as { title_fr: string }).title_fr,
      'Rentrée universitaire',
    )

    const invalid = await createRealAnnouncement(
      { ...validAnnouncement, titleAr: '' },
      mock.client,
    )
    assert.match(invalid.error ?? '', /^validation:/)
    assert.equal(
      mock.calls.filter((call) => call.op === 'insert').length,
      1,
      'no second insert for invalid input',
    )
  })

  test('update and delete target the row id', async () => {
    const mock = mockClient({
      academic_announcements: { data: { id: 'a1' }, error: null },
    })
    await updateRealAnnouncement('a1', validAnnouncement, null, mock.client)
    await deleteRealAnnouncement('a1', mock.client)
    const eqIds = mock.calls
      .filter((call) => call.op === 'eq')
      .map((call) => call.args)
    assert.deepEqual(eqIds, [
      ['id', 'a1'],
      ['id', 'a1'],
    ])
  })
})

describe('academic structure service', () => {
  test('validation: codes, names, rank, group parents', () => {
    assert.deepEqual(
      validateDepartmentInput({
        code: 'MI',
        nameFr: 'Mathématiques et Informatique',
        nameAr: 'الرياضيات والإعلامية',
        isActive: true,
      }),
      [],
    )
    assert.ok(
      validateDepartmentInput({
        code: 'mi!',
        nameFr: 'x',
        nameAr: '',
        isActive: true,
      }).length >= 2,
    )
    assert.ok(
      validateLevelInput({
        code: 'L1',
        nameFr: 'Licence 1',
        nameAr: 'إجازة 1',
        rank: 0,
        isActive: true,
      }).includes('rank'),
    )
    assert.ok(
      validateGroupInput({
        code: 'G1',
        nameFr: '',
        nameAr: '',
        departmentId: '',
        levelId: '',
        isActive: true,
      }).includes('departmentId'),
    )
  })

  test('list aggregates the three tables; one failure fails the result', async () => {
    const mock = mockClient({
      academic_departments: { data: [{ id: 'd1' }], error: null },
      academic_levels: { data: [{ id: 'l1' }], error: null },
      academic_groups: { data: [], error: null },
    })
    const result = await listAcademicStructure(mock.client)
    assert.equal(result.error, null)
    assert.equal(result.data?.departments.length, 1)
    assert.equal(result.data?.groups.length, 0)

    const failing = mockClient({
      academic_levels: { data: null, error: { message: 'boom' } },
    })
    const failed = await listAcademicStructure(failing.client)
    assert.equal(failed.error, 'boom')
    assert.equal(failed.data, null)
  })

  test('create/delete hit the right tables', async () => {
    const mock = mockClient({
      academic_departments: { data: { id: 'd1' }, error: null },
      academic_groups: { data: null, error: null },
    })
    await createDepartment(
      { code: 'MI', nameFr: 'Maths Info', nameAr: 'رياضيات', isActive: true },
      mock.client,
    )
    await deleteGroup('g1', mock.client)
    assert.ok(
      mock.calls.some(
        (call) => call.table === 'academic_departments' && call.op === 'insert',
      ),
    )
    assert.ok(
      mock.calls.some(
        (call) => call.table === 'academic_groups' && call.op === 'delete',
      ),
    )
  })
})

describe('notifications service (own rows only)', () => {
  test('list filters by caller user_id', async () => {
    const mock = mockClient({
      notifications: { data: [{ id: 'n1' }], error: null },
    })
    const result = await listMyNotifications('user-1', mock.client)
    assert.equal(result.error, null)
    assert.deepEqual(
      mock.calls.filter((call) => call.op === 'eq').map((call) => call.args),
      [['user_id', 'user-1']],
    )
  })

  test('mark read uses the RPC; falls back to own-row update', async () => {
    const rpcOk = mockClient({})
    const first = await markNotificationRead('user-1', 'n1', rpcOk.client)
    assert.equal(first.error, null)
    assert.deepEqual(rpcOk.rpcCalls, [
      { fn: 'mark_notification_read', args: { notification_id: 'n1' } },
    ])

    const rpcFail = mockClient(
      { notifications: { data: null, error: null } },
      { rpcResult: { data: null, error: { message: 'no rpc' } } },
    )
    const second = await markNotificationRead('user-1', 'n1', rpcFail.client)
    assert.equal(second.error, null)
    assert.deepEqual(
      rpcFail.calls.filter((call) => call.op === 'eq').map((call) => call.args),
      [
        ['id', 'n1'],
        ['user_id', 'user-1'],
      ],
    )
  })

  test('mark all and delete stay scoped to the caller', async () => {
    const mock = mockClient({ notifications: { data: null, error: null } })
    await markAllNotificationsRead('user-1', mock.client)
    await deleteMyNotification('user-1', 'n9', mock.client)
    const eqArgs = mock.calls
      .filter((call) => call.op === 'eq')
      .map((call) => call.args)
    assert.deepEqual(eqArgs, [
      ['user_id', 'user-1'],
      ['is_read', false],
      ['id', 'n9'],
      ['user_id', 'user-1'],
    ])
  })
})

describe('assistant client', () => {
  test('parse: sourced answer keeps sources and mode', () => {
    const parsed = parseAssistantResponse({
      answer: 'Trois départements…',
      sources: [
        { title: 'Départements FST', reference: 'doc-1', label: 'Officiel — source' },
      ],
      language: 'fr',
      needs_clarification: false,
      mode: 'rag',
    })
    assert.equal(parsed?.mode, 'rag')
    assert.equal(parsed?.sources.length, 1)
    assert.equal(parsed?.sources[0]?.title, 'Départements FST')
  })

  test('parse: invalid payloads rejected, unknown mode degrades', () => {
    assert.equal(parseAssistantResponse(null), null)
    assert.equal(parseAssistantResponse({ answer: '' }), null)
    assert.equal(parseAssistantResponse('text'), null)
    const parsed = parseAssistantResponse({ answer: 'x', mode: 'weird' })
    assert.equal(parsed?.mode, 'degraded')
    assert.deepEqual(parsed?.sources, [])
  })

  test('request builder truncates question and history', () => {
    const history = Array.from({ length: 15 }, (_, index) => ({
      role: 'user' as const,
      content: `m${index}`,
    }))
    const request = buildAssistantRequest('  ' + 'q'.repeat(3000), history, 'ar')
    assert.equal(request.question.length, 2000)
    assert.equal(request.history.length, 10)
    assert.equal(request.history[0]?.content, 'm5')
    assert.equal(request.language, 'ar')
  })

  test('ask: invoke success, transport error, empty question', async () => {
    const okMock = mockClient(
      {},
      {
        invokeResult: {
          data: {
            answer: 'Réponse',
            sources: [],
            language: 'fr',
            needs_clarification: false,
            mode: 'general',
          },
          error: null,
        },
      },
    )
    const answer = await askAssistant('Question ?', [], 'fr', okMock.client)
    assert.equal(answer.error, null)
    assert.equal(answer.data?.mode, 'general')
    assert.equal(okMock.invokeCalls[0]?.fn, 'assistant')

    const errMock = mockClient(
      {},
      { invokeResult: { data: null, error: { message: 'Function not found' } } },
    )
    const failed = await askAssistant('Question ?', [], 'fr', errMock.client)
    assert.equal(failed.data, null)
    assert.equal(failed.error, 'Function not found')

    const empty = await askAssistant('   ', [], 'fr', okMock.client)
    assert.equal(empty.error, 'empty_question')
    assert.equal(okMock.invokeCalls.length, 1, 'empty question never sent')
  })
})

describe('auth error mapping', () => {
  test('known codes and message fallbacks', () => {
    const make = (code: string, message: string, name = 'AuthApiError') =>
      ({ code, message, name }) as never
    assert.equal(
      toAuthErrorCode(make('invalid_credentials', 'x')),
      'invalid_credentials',
    )
    assert.equal(
      toAuthErrorCode(make('', 'Invalid login credentials')),
      'invalid_credentials',
    )
    assert.equal(
      toAuthErrorCode(make('', 'Email not confirmed')),
      'email_not_confirmed',
    )
    assert.equal(
      toAuthErrorCode(make('', 'User already registered')),
      'user_already_exists',
    )
    assert.equal(toAuthErrorCode(make('', 'something else')), 'unknown')
  })
})
