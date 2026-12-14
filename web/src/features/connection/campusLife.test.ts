/**
 * Lot G unit tests (node:test, mocked Supabase client).
 * Run: npm run test:connection (all suites) or npm run test:campus-life.
 *
 * Prove client-side logic — cutover, permission gates, validation,
 * payload builders, published-only / manager / own filters, membership
 * and registration RPC payloads, lost & found claim/resolve logic,
 * storage paths + signed URLs, global-search mapping without leaks,
 * dashboard aggregation, error propagation — without real credentials.
 * RLS/triggers (draft hiding, capacity, claim privacy, storage paths)
 * are verified only against the real project (GUIDE-CUTOVER Lot G).
 */
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { resolveModuleSource } from './cutoverCore.ts'
import {
  answerClubInvitation,
  buildCampusPlacePayload,
  buildClubEventPayload,
  buildClubPayload,
  buildInternshipPayload,
  buildLostFoundPayload,
  buildStudentServicePayload,
  canClaimLostItem,
  canManageServices,
  canModerateCampusLife,
  canResolveLostItem,
  cancelClubEventRegistration,
  claimLostFoundItem,
  clubLogoPath,
  createClub,
  decideMembership,
  getLostFoundClaim,
  getMyCampusLifeSummary,
  inviteClubMember,
  isClubManagerSummary,
  isInternshipOpen,
  leaveClub,
  listCampusPlaces,
  listClubEvents,
  listClubSummaries,
  listClubs,
  listInternships,
  listLostFoundItems,
  listStudentServices,
  lostFoundPhotoPath,
  mapCampusLifeSearchResults,
  moderateCampusLife,
  registerForClubEvent,
  reportCampusLife,
  requestJoinClub,
  resolveLostFoundItem,
  safeCampusFileName,
  searchCampusLife,
  setClubLogoPath,
  signedClubLogoUrl,
  signedLostFoundPhotoUrl,
  upcomingClubEvents,
  updateClubEvent,
  updateLostFoundItem,
  uploadClubLogo,
  uploadLostFoundPhoto,
  validateCampusImageFile,
  validateCampusPlaceInput,
  validateClubEventInput,
  validateClubInput,
  validateInternshipInput,
  validateLostFoundInput,
  validateStudentServiceInput,
  withdrawLostFoundClaim,
  type ClubInput,
} from './campusLifeService.ts'
import type { DbClient } from './client.ts'
import type {
  CampusPlace,
  Club,
  ClubEvent,
  Internship,
  LostFoundItem,
  StudentService,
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
  delete(...args: unknown[]) {
    return this.record('delete', args)
  }
  eq(...args: unknown[]) {
    return this.record('eq', args)
  }
  in(...args: unknown[]) {
    return this.record('in', args)
  }
  gte(...args: unknown[]) {
    return this.record('gte', args)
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
    rpcResults?: Record<
      string,
      { data: unknown; error: { message: string } | null }
    >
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
        options.rpcResults?.[fn] ?? { data: null, error: null },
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
const CLUB = '22222222-2222-2222-2222-222222222222'
const EVENT = '33333333-3333-3333-3333-333333333333'
const ITEM = '44444444-4444-4444-4444-444444444444'

function eqCalls(calls: RecordedCall[], table: string, column: string) {
  return calls.filter(
    (call) => call.table === table && call.op === 'eq' && call.args[0] === column,
  )
}

function club(overrides: Partial<Club> = {}): Club {
  return {
    id: CLUB,
    name_fr: 'Club Robotique',
    name_ar: 'نادي الروبوتيك',
    description_fr: 'Robotique et électronique',
    description_ar: 'الروبوتيك والإلكترونيك',
    category: 'tech',
    logo_path: null,
    contact_email: null,
    contact_phone: null,
    contact_url: null,
    meeting_info_fr: null,
    meeting_info_ar: null,
    source_url: null,
    source_date: null,
    status: 'published',
    published_at: '2026-12-14T08:00:00Z',
    created_by: ME,
    created_at: '2026-12-14T08:00:00Z',
    updated_at: '2026-12-14T08:00:00Z',
    ...overrides,
  }
}

function event(overrides: Partial<ClubEvent> = {}): ClubEvent {
  return {
    id: EVENT,
    club_id: CLUB,
    title_fr: 'Atelier Arduino',
    title_ar: 'ورشة أردوينو',
    description_fr: 'Atelier pratique',
    description_ar: 'ورشة تطبيقية',
    location_fr: null,
    location_ar: null,
    starts_at: '2026-12-20T09:00:00Z',
    ends_at: null,
    audience: 'all',
    capacity: 20,
    status: 'published',
    published_at: '2026-12-14T08:00:00Z',
    cancelled_at: null,
    created_by: ME,
    created_at: '2026-12-14T08:00:00Z',
    updated_at: '2026-12-14T08:00:00Z',
    ...overrides,
  }
}

function lostItem(overrides: Partial<LostFoundItem> = {}): LostFoundItem {
  return {
    id: ITEM,
    item_type: 'found',
    title_fr: 'Clés trouvées',
    title_ar: null,
    description_fr: 'Trousseau de clés',
    description_ar: null,
    category: 'keys',
    location_fr: null,
    location_ar: null,
    occurred_at: null,
    photo_path: null,
    reporter_id: '99999999-9999-9999-9999-999999999999',
    status: 'open',
    contact_preference: 'in_app',
    claimed_at: null,
    resolved_at: null,
    created_at: '2026-12-14T08:00:00Z',
    updated_at: '2026-12-14T08:00:00Z',
    ...overrides,
  }
}

function internship(overrides: Partial<Internship> = {}): Internship {
  return {
    id: '55555555-5555-5555-5555-555555555555',
    title_fr: 'Stage développement',
    title_ar: 'تدريب تطوير',
    organization_fr: 'Entreprise X',
    organization_ar: null,
    description_fr: 'Stage de fin d’études',
    description_ar: 'تدريب نهاية الدراسة',
    location_fr: null,
    location_ar: null,
    starts_on: null,
    ends_on: null,
    application_deadline: '2027-01-31',
    department_id: null,
    level_id: null,
    application_url: null,
    contact_email: null,
    source_url: null,
    source_date: null,
    status: 'published',
    published_at: '2026-12-14T08:00:00Z',
    created_by: ME,
    created_at: '2026-12-14T08:00:00Z',
    updated_at: '2026-12-14T08:00:00Z',
    ...overrides,
  }
}

function service(overrides: Partial<StudentService> = {}): StudentService {
  return {
    id: '66666666-6666-6666-6666-666666666666',
    name_fr: 'Bibliothèque',
    name_ar: 'المكتبة',
    description_fr: 'Service de prêt',
    description_ar: 'خدمة الإعارة',
    category: 'library',
    location_fr: null,
    location_ar: null,
    opening_hours_fr: null,
    opening_hours_ar: null,
    contact_email: null,
    contact_phone: null,
    contact_url: null,
    source_url: null,
    source_date: null,
    status: 'published',
    published_at: '2026-12-14T08:00:00Z',
    created_by: ME,
    created_at: '2026-12-14T08:00:00Z',
    updated_at: '2026-12-14T08:00:00Z',
    ...overrides,
  }
}

function place(overrides: Partial<CampusPlace> = {}): CampusPlace {
  return {
    id: '77777777-7777-7777-7777-777777777777',
    name_fr: 'Amphithéâtre A',
    name_ar: 'المدرج أ',
    description_fr: null,
    description_ar: null,
    category: 'room',
    building_fr: null,
    building_ar: null,
    floor: null,
    room: null,
    latitude: null,
    longitude: null,
    accessibility_fr: null,
    accessibility_ar: null,
    source_url: null,
    source_date: null,
    status: 'published',
    published_at: '2026-12-14T08:00:00Z',
    created_by: ME,
    created_at: '2026-12-14T08:00:00Z',
    updated_at: '2026-12-14T08:00:00Z',
    ...overrides,
  }
}

const clubInput: ClubInput = {
  nameFr: ' Club Test ',
  nameAr: 'نادي اختبار',
  descriptionFr: 'Description',
  descriptionAr: 'وصف',
  category: 'tech',
  contactEmail: '',
  sourceUrl: 'https://example.test/source',
  sourceDate: '2026-12-01',
  status: 'draft',
}

/* ------------------------------------------------------------------ */

describe('cutover + permission gates (UI mirror of RLS)', () => {
  test('lot G modules are declared supabase', () => {
    for (const module of [
      'clubs',
      'services',
      'lostFound',
      'internships',
      'campusMap',
    ] as const) {
      assert.equal(
        resolveModuleSource(module, 'configured', false).effective,
        'supabase',
      )
      assert.equal(
        resolveModuleSource(module, 'missing', false).effective,
        'unavailable',
      )
      assert.equal(
        resolveModuleSource(module, 'missing', true).effective,
        'demo',
      )
    }
  })

  test('manage_services: admin + permission only', () => {
    assert.equal(canManageServices('admin', ['manage_services']), true)
    assert.equal(canManageServices('admin', []), false)
    assert.equal(canManageServices('teacher', ['manage_services']), false)
    assert.equal(canManageServices('student', ['manage_services']), false)
    assert.equal(canManageServices(null, ['manage_services']), false)
  })

  test('moderate_content gate and club manager summary', () => {
    assert.equal(canModerateCampusLife('admin', ['moderate_content']), true)
    assert.equal(canModerateCampusLife('admin', ['manage_services']), false)
    assert.equal(
      isClubManagerSummary({
        club_id: CLUB,
        member_count: 3,
        my_role: 'manager',
        my_status: 'active',
      }),
      true,
    )
    assert.equal(
      isClubManagerSummary({
        club_id: CLUB,
        member_count: 3,
        my_role: 'manager',
        my_status: 'pending',
      }),
      false,
    )
    assert.equal(isClubManagerSummary(undefined), false)
  })
})

describe('validation', () => {
  test('club: bilingual required, email/url/source checks', () => {
    assert.equal(validateClubInput(clubInput, '2026-12-14'), null)
    assert.equal(
      validateClubInput({ ...clubInput, nameAr: ' ' }),
      'required_bilingual',
    )
    assert.equal(
      validateClubInput({ ...clubInput, contactEmail: 'not-an-email' }),
      'invalid_email',
    )
    assert.equal(
      validateClubInput({ ...clubInput, contactUrl: 'ftp://x' }),
      'invalid_url',
    )
    assert.equal(
      validateClubInput(
        { ...clubInput, sourceDate: '2027-01-01' },
        '2026-12-14',
      ),
      'source_date_future',
    )
  })

  test('event: dates and capacity', () => {
    const base = {
      clubId: CLUB,
      titleFr: 'Atelier',
      titleAr: 'ورشة',
      descriptionFr: 'Desc',
      descriptionAr: 'وصف',
      startsAt: '2026-12-20T09:00:00Z',
      audience: 'all' as const,
      status: 'draft' as const,
    }
    assert.equal(validateClubEventInput(base), null)
    assert.equal(
      validateClubEventInput({ ...base, endsAt: '2026-12-20T08:00:00Z' }),
      'end_before_start',
    )
    assert.equal(
      validateClubEventInput({ ...base, capacity: 0 }),
      'invalid_capacity',
    )
    assert.equal(
      validateClubEventInput({ ...base, capacity: 2.5 }),
      'invalid_capacity',
    )
    assert.equal(validateClubEventInput({ ...base, clubId: '' }), 'club_required')
  })

  test('lost & found: french title/description required, arabic optional', () => {
    const base = {
      itemType: 'lost' as const,
      titleFr: 'Portefeuille',
      descriptionFr: 'Portefeuille noir',
      category: 'other' as const,
      contactPreference: 'in_app' as const,
    }
    assert.equal(validateLostFoundInput(base), null)
    assert.equal(validateLostFoundInput({ ...base, titleFr: 'x' }), 'required')
    assert.equal(
      validateLostFoundInput({ ...base, occurredAt: 'not-a-date' }),
      'invalid_occurred_at',
    )
  })

  test('internship/service/place validation', () => {
    assert.equal(
      validateInternshipInput({
        titleFr: 'Stage',
        titleAr: 'تدريب',
        organizationFr: 'Org',
        descriptionFr: 'Desc',
        descriptionAr: 'وصف',
        startsOn: '2027-02-01',
        endsOn: '2027-01-01',
        status: 'draft',
      }),
      'end_before_start',
    )
    assert.equal(
      validateStudentServiceInput({
        nameFr: 'Service',
        nameAr: 'خدمة',
        descriptionFr: 'Desc',
        descriptionAr: 'وصف',
        category: 'other',
        status: 'draft',
      }),
      null,
    )
    const placeBase = {
      nameFr: 'Salle',
      nameAr: 'قاعة',
      category: 'room' as const,
      status: 'draft' as const,
    }
    assert.equal(validateCampusPlaceInput(placeBase), null)
    assert.equal(
      validateCampusPlaceInput({ ...placeBase, latitude: 35.0 }),
      'coordinates_pair',
    )
    assert.equal(
      validateCampusPlaceInput({
        ...placeBase,
        latitude: 91,
        longitude: 9,
      }),
      'invalid_latitude',
    )
    assert.equal(
      validateCampusPlaceInput({
        ...placeBase,
        latitude: 35.0,
        longitude: 9.4,
      }),
      null,
    )
  })

  test('image file validation', () => {
    assert.equal(
      validateCampusImageFile({ size: 1000, type: 'image/png' }),
      null,
    )
    assert.equal(
      validateCampusImageFile({ size: 1000, type: 'application/pdf' }),
      'invalid_image_type',
    )
    assert.equal(
      validateCampusImageFile({ size: 6 * 1024 * 1024, type: 'image/png' }),
      'invalid_image_size',
    )
  })
})

describe('payload builders', () => {
  test('club payload trims, nulls empties, carries created_by', () => {
    const payload = buildClubPayload(clubInput, ME)
    assert.equal(payload.name_fr, 'Club Test')
    assert.equal(payload.contact_email, null)
    assert.equal(payload.created_by, ME)
    assert.equal(payload.status, 'draft')
    assert.equal('created_by' in buildClubPayload(clubInput), false)
  })

  test('lost payload never carries a public email/phone', () => {
    const payload = buildLostFoundPayload(
      {
        itemType: 'found',
        titleFr: 'Clés',
        descriptionFr: 'Trousseau',
        category: 'keys',
        contactPreference: 'admin_relay',
      },
      ME,
      ITEM,
    )
    assert.equal(payload.id, ITEM)
    assert.equal(payload.reporter_id, ME)
    assert.equal(payload.contact_preference, 'admin_relay')
    assert.equal('contact_email' in payload, false)
    assert.equal('contact_phone' in payload, false)
    assert.equal('claimed_by' in payload, false)
  })

  test('event/internship/service/place payloads', () => {
    const eventPayload = buildClubEventPayload(
      {
        clubId: CLUB,
        titleFr: 'Atelier',
        titleAr: 'ورشة',
        descriptionFr: 'Desc',
        descriptionAr: 'وصف',
        startsAt: '2026-12-20T09:00:00Z',
        audience: 'members',
        capacity: null,
        status: 'published',
      },
      ME,
    )
    assert.equal(eventPayload.club_id, CLUB)
    assert.equal(eventPayload.capacity, null)

    const internshipPayload = buildInternshipPayload({
      titleFr: 'Stage',
      titleAr: 'تدريب',
      organizationFr: 'Org',
      descriptionFr: 'Desc',
      descriptionAr: 'وصف',
      departmentId: '',
      status: 'draft',
    })
    assert.equal(internshipPayload.department_id, null)

    const servicePayload = buildStudentServicePayload({
      nameFr: 'Service',
      nameAr: 'خدمة',
      descriptionFr: 'Desc',
      descriptionAr: 'وصف',
      category: 'library',
      openingHoursFr: '  ',
      status: 'draft',
    })
    assert.equal(servicePayload.opening_hours_fr, null)

    const placePayload = buildCampusPlacePayload({
      nameFr: 'Salle',
      nameAr: 'قاعة',
      category: 'room',
      latitude: null,
      longitude: null,
      status: 'draft',
    })
    assert.equal(placePayload.latitude, null)
    assert.equal(placePayload.longitude, null)
  })

  test('update event strips immutable club_id; update lost strips reporter', async () => {
    const { client, calls } = mockClient({
      results: {
        club_events: { data: event(), error: null },
        lost_found_items: { data: lostItem(), error: null },
      },
    })
    await updateClubEvent(
      EVENT,
      {
        clubId: CLUB,
        titleFr: 'Atelier',
        titleAr: 'ورشة',
        descriptionFr: 'Desc',
        descriptionAr: 'وصف',
        startsAt: '2026-12-20T09:00:00Z',
        audience: 'all',
        status: 'draft',
      },
      client,
    )
    const eventUpdate = calls.find(
      (call) => call.table === 'club_events' && call.op === 'update',
    )
    assert.equal(
      'club_id' in ((eventUpdate?.args[0] ?? {}) as Record<string, unknown>),
      false,
    )

    await updateLostFoundItem(
      ITEM,
      {
        itemType: 'found',
        titleFr: 'Clés',
        descriptionFr: 'Trousseau',
        category: 'keys',
        contactPreference: 'in_app',
      },
      client,
    )
    const lostUpdate = calls.find(
      (call) => call.table === 'lost_found_items' && call.op === 'update',
    )
    assert.equal(
      'reporter_id' in ((lostUpdate?.args[0] ?? {}) as Record<string, unknown>),
      false,
    )
  })
})

describe('published-only and own filters', () => {
  test('listClubs defaults to published + category + search', async () => {
    const { client, calls } = mockClient({
      results: {
        clubs: {
          data: [club(), club({ id: 'x', name_fr: 'Club Théâtre', name_ar: 'مسرح', description_fr: 'Théâtre', description_ar: 'مسرح' })],
          error: null,
        },
      },
    })
    const result = await listClubs(
      { category: 'tech', search: 'robotique' },
      client,
    )
    assert.equal(result.data?.length, 1)
    assert.deepEqual(
      eqCalls(calls, 'clubs', 'status').map((call) => call.args[1]),
      ['published'],
    )
    assert.deepEqual(
      eqCalls(calls, 'clubs', 'category').map((call) => call.args[1]),
      ['tech'],
    )
  })

  test('listClubs includeDrafts drops the status filter (manager view)', async () => {
    const { client, calls } = mockClient()
    await listClubs({ includeDrafts: true }, client)
    assert.equal(eqCalls(calls, 'clubs', 'status').length, 0)
  })

  test('listClubEvents upcoming + club filters', async () => {
    const { client, calls } = mockClient({
      results: { club_events: { data: [event()], error: null } },
    })
    const result = await listClubEvents(
      { clubId: CLUB, upcomingOnly: true, nowIso: '2026-12-14T00:00:00Z' },
      client,
    )
    assert.equal(result.data?.length, 1)
    assert.deepEqual(
      eqCalls(calls, 'club_events', 'status').map((call) => call.args[1]),
      ['published'],
    )
    assert.deepEqual(
      eqCalls(calls, 'club_events', 'club_id').map((call) => call.args[1]),
      [CLUB],
    )
    const gte = calls.find((call) => call.op === 'gte')
    assert.deepEqual(gte?.args, ['starts_at', '2026-12-14T00:00:00Z'])
  })

  test('listLostFoundItems: open/claimed, explicit columns, no claimed_by', async () => {
    const { client, calls } = mockClient({
      results: { lost_found_items: { data: [lostItem()], error: null } },
    })
    await listLostFoundItems({}, client)
    const select = calls.find(
      (call) => call.table === 'lost_found_items' && call.op === 'select',
    )
    assert.equal(String(select?.args[0]).includes('claimed_by'), false)
    const inCall = calls.find((call) => call.op === 'in')
    assert.deepEqual(inCall?.args, ['status', ['open', 'claimed']])
  })

  test('listLostFoundItems mine filters reporter', async () => {
    const { client, calls } = mockClient()
    await listLostFoundItems(
      { reporterId: ME, statuses: ['open', 'claimed', 'resolved', 'removed'] },
      client,
    )
    assert.deepEqual(
      eqCalls(calls, 'lost_found_items', 'reporter_id').map(
        (call) => call.args[1],
      ),
      [ME],
    )
  })

  test('listInternships openOnly hides past deadlines', async () => {
    const { client, calls } = mockClient({
      results: {
        internships: {
          data: [
            internship(),
            internship({
              id: 'old',
              application_deadline: '2026-01-01',
            }),
          ],
          error: null,
        },
      },
    })
    const result = await listInternships(
      { openOnly: true, todayIso: '2026-12-14' },
      client,
    )
    assert.equal(result.data?.length, 1)
    assert.deepEqual(
      eqCalls(calls, 'internships', 'status').map((call) => call.args[1]),
      ['published'],
    )
  })

  test('services and places default to published', async () => {
    const { client, calls } = mockClient({
      results: {
        student_services: { data: [service()], error: null },
        campus_places: { data: [place()], error: null },
      },
    })
    await listStudentServices({}, client)
    await listCampusPlaces({ category: 'room' }, client)
    assert.deepEqual(
      eqCalls(calls, 'student_services', 'status').map((call) => call.args[1]),
      ['published'],
    )
    assert.deepEqual(
      eqCalls(calls, 'campus_places', 'category').map((call) => call.args[1]),
      ['room'],
    )
  })
})

describe('membership and registration payloads', () => {
  test('request join inserts own pending member row', async () => {
    const { client, calls } = mockClient({
      results: { club_memberships: { data: { id: 'm1' }, error: null } },
    })
    await requestJoinClub(CLUB, ME, client)
    const insert = calls.find((call) => call.op === 'insert')
    assert.deepEqual(insert?.args[0], {
      club_id: CLUB,
      user_id: ME,
      role: 'member',
      status: 'pending',
    })
  })

  test('invite, decide, answer payloads', async () => {
    const { client, calls } = mockClient({
      results: { club_memberships: { data: { id: 'm1' }, error: null } },
    })
    await inviteClubMember(CLUB, 'user-2', 'manager', client)
    await decideMembership('m1', 'active', client)
    await answerClubInvitation('m1', false, client)
    const insert = calls.find((call) => call.op === 'insert')
    assert.deepEqual(insert?.args[0], {
      club_id: CLUB,
      user_id: 'user-2',
      role: 'manager',
      status: 'invited',
    })
    const updates = calls
      .filter((call) => call.op === 'update')
      .map((call) => call.args[0])
    assert.deepEqual(updates, [{ status: 'active' }, { status: 'rejected' }])
  })

  test('leave deletes only own membership row', async () => {
    const { client, calls } = mockClient()
    await leaveClub('m1', ME, client)
    assert.deepEqual(
      eqCalls(calls, 'club_memberships', 'user_id').map((call) => call.args[1]),
      [ME],
    )
    assert.deepEqual(
      eqCalls(calls, 'club_memberships', 'id').map((call) => call.args[1]),
      ['m1'],
    )
  })

  test('register/cancel go through RPCs with event id', async () => {
    const { client, rpcCalls } = mockClient({
      rpcResults: {
        register_for_club_event: {
          data: { id: 'r1', status: 'waitlisted' },
          error: null,
        },
        cancel_club_event_registration: {
          data: { id: 'r1', status: 'cancelled' },
          error: null,
        },
      },
    })
    const registered = await registerForClubEvent(EVENT, client)
    assert.equal(registered.data?.status, 'waitlisted')
    await cancelClubEventRegistration(EVENT, client)
    assert.deepEqual(rpcCalls, [
      { fn: 'register_for_club_event', args: { p_event_id: EVENT } },
      { fn: 'cancel_club_event_registration', args: { p_event_id: EVENT } },
    ])
  })

  test('club summaries map by club id', async () => {
    const { client } = mockClient({
      rpcResults: {
        club_summaries: {
          data: [
            {
              club_id: CLUB,
              member_count: 5,
              my_role: 'member',
              my_status: 'active',
            },
          ],
          error: null,
        },
      },
    })
    const result = await listClubSummaries(client)
    assert.equal(result.data?.get(CLUB)?.member_count, 5)
  })
})

describe('lost & found claim/resolve logic', () => {
  test('pure canClaim/canResolve mirror the RPC rules', () => {
    const item = lostItem()
    assert.equal(canClaimLostItem(item, ME), true)
    assert.equal(canClaimLostItem(item, item.reporter_id), false)
    assert.equal(
      canClaimLostItem({ ...item, status: 'claimed' }, ME),
      false,
    )
    assert.equal(canClaimLostItem(item, null), false)
    assert.equal(canResolveLostItem(item, item.reporter_id, false), true)
    assert.equal(canResolveLostItem(item, ME, false), false)
    assert.equal(canResolveLostItem(item, ME, true), true)
    assert.equal(
      canResolveLostItem({ ...item, status: 'resolved' }, ME, true),
      false,
    )
  })

  test('claim/withdraw/resolve/getClaim RPC args', async () => {
    const { client, rpcCalls } = mockClient({
      rpcResults: {
        claim_lost_found_item: { data: ITEM, error: null },
        withdraw_lost_found_claim: { data: ITEM, error: null },
        resolve_lost_found_item: { data: ITEM, error: null },
        get_lost_found_claim: {
          data: [
            {
              claimed_by: ME,
              claimed_at: '2026-12-14T09:00:00Z',
              contact_preference: 'in_app',
            },
          ],
          error: null,
        },
      },
    })
    await claimLostFoundItem(ITEM, client)
    await withdrawLostFoundClaim(ITEM, client)
    await resolveLostFoundItem(ITEM, client)
    const claim = await getLostFoundClaim(ITEM, client)
    assert.equal(claim.data?.claimed_by, ME)
    assert.deepEqual(
      rpcCalls.map((call) => call.fn),
      [
        'claim_lost_found_item',
        'withdraw_lost_found_claim',
        'resolve_lost_found_item',
        'get_lost_found_claim',
      ],
    )
    assert.deepEqual(rpcCalls[0].args, { p_item_id: ITEM })
  })

  test('internship open logic by deadline', () => {
    assert.equal(isInternshipOpen(internship(), '2026-12-14'), true)
    assert.equal(
      isInternshipOpen(
        internship({ application_deadline: '2026-12-01' }),
        '2026-12-14',
      ),
      false,
    )
    assert.equal(
      isInternshipOpen(internship({ status: 'expired' }), '2026-12-14'),
      false,
    )
    assert.equal(
      isInternshipOpen(
        internship({ application_deadline: null }),
        '2026-12-14',
      ),
      true,
    )
  })
})

describe('storage paths and signed URLs', () => {
  test('paths are metadata-scoped and file names sanitized', () => {
    assert.equal(safeCampusFileName('logo été (1).png'), 'logo-ete-1-.png')
    assert.equal(clubLogoPath(CLUB, 'logo.png'), `${CLUB}/logo.png`)
    assert.equal(
      lostFoundPhotoPath(ME, ITEM, 'photo.jpg'),
      `${ME}/${ITEM}/photo.jpg`,
    )
  })

  test('upload logo/photo use private buckets and scoped paths', async () => {
    const { client, storageCalls } = mockClient()
    const file = new File(['x'], 'logo.png', { type: 'image/png' })
    const logo = await uploadClubLogo(CLUB, file, client)
    assert.equal(logo.data, `${CLUB}/logo.png`)
    const photo = await uploadLostFoundPhoto(ME, ITEM, file, client)
    assert.equal(photo.data, `${ME}/${ITEM}/logo.png`)
    const buckets = storageCalls
      .filter((call) => call.op === 'from')
      .map((call) => call.args[0])
    assert.deepEqual(buckets, ['club-logos', 'lost-found-photos'])
  })

  test('invalid image never reaches storage', async () => {
    const { client, storageCalls } = mockClient()
    const file = new File(['x'], 'doc.pdf', { type: 'application/pdf' })
    const result = await uploadClubLogo(CLUB, file, client)
    assert.equal(result.error, 'invalid_image_type')
    assert.equal(storageCalls.length, 0)
  })

  test('signed URLs use the right bucket and 15-minute TTL', async () => {
    const { client, storageCalls } = mockClient()
    await signedClubLogoUrl(`${CLUB}/logo.png`, client)
    await signedLostFoundPhotoUrl(`${ME}/${ITEM}/photo.jpg`, client)
    const signed = storageCalls.filter(
      (call) => call.op === 'createSignedUrl',
    )
    assert.deepEqual(signed[0].args, [`${CLUB}/logo.png`, 900])
    assert.deepEqual(signed[1].args, [`${ME}/${ITEM}/photo.jpg`, 900])
  })

  test('setClubLogoPath updates only logo_path', async () => {
    const { client, calls } = mockClient({
      results: { clubs: { data: club(), error: null } },
    })
    await setClubLogoPath(CLUB, `${CLUB}/logo.png`, client)
    const update = calls.find((call) => call.op === 'update')
    assert.deepEqual(update?.args[0], { logo_path: `${CLUB}/logo.png` })
  })
})

describe('global search mapping without leaks', () => {
  test('drafts, cancelled, resolved and removed never map', () => {
    const results = mapCampusLifeSearchResults(
      {
        clubs: [
          club(),
          club({ id: 'draft-club', status: 'draft' }),
          club({ id: 'archived-club', status: 'archived' }),
        ],
        events: [
          event(),
          event({ id: 'draft-event', status: 'draft' }),
          event({ id: 'cancelled-event', status: 'cancelled' }),
        ],
        lostFound: [
          lostItem(),
          lostItem({ id: 'resolved-item', status: 'resolved' }),
          lostItem({ id: 'removed-item', status: 'removed' }),
        ],
        internships: [
          internship(),
          internship({ id: 'draft-internship', status: 'draft' }),
        ],
        services: [service(), service({ id: 'draft-service', status: 'draft' })],
        places: [place(), place({ id: 'draft-place', status: 'draft' })],
      },
      'robotique',
    )
    // Only the published club matches the query; nothing else leaks.
    assert.deepEqual(
      results.map((result) => result.id),
      [CLUB],
    )

    const all = mapCampusLifeSearchResults(
      {
        clubs: [club({ status: 'draft' })],
        events: [event({ status: 'cancelled' })],
        lostFound: [lostItem({ status: 'resolved' })],
        internships: [internship({ status: 'expired' })],
        services: [service({ status: 'archived' })],
        places: [place({ status: 'draft' })],
      },
      '',
    )
    assert.deepEqual(all, [])
  })

  test('kinds, bilingual titles and paths', () => {
    const results = mapCampusLifeSearchResults(
      {
        clubs: [club()],
        events: [event()],
        lostFound: [lostItem()],
        internships: [internship()],
        services: [service()],
        places: [place()],
      },
      '',
    )
    assert.deepEqual(
      results.map((result) => result.kind),
      ['club', 'club_event', 'lost_found', 'internship', 'service', 'place'],
    )
    assert.equal(results[0].path, `/modules/clubs?club=${CLUB}`)
    assert.equal(results[2].path, `/modules/lost-found?item=${ITEM}`)
    assert.equal(results[5].path, '/modules/map?place=77777777-7777-7777-7777-777777777777')
    assert.equal(results[0].titleAr, 'نادي الروبوتيك')
  })

  test('searchCampusLife short query makes no calls', async () => {
    const { client, calls } = mockClient()
    const result = await searchCampusLife('a', client)
    assert.deepEqual(result.data, [])
    assert.equal(calls.length, 0)
  })

  test('upcomingClubEvents sorts and filters published future only', () => {
    const events = [
      event({ id: 'later', starts_at: '2026-12-25T09:00:00Z' }),
      event({ id: 'soon', starts_at: '2026-12-16T09:00:00Z' }),
      event({ id: 'past', starts_at: '2026-12-01T09:00:00Z' }),
      event({ id: 'draft', status: 'draft', starts_at: '2026-12-15T09:00:00Z' }),
    ]
    assert.deepEqual(
      upcomingClubEvents(events, '2026-12-14T00:00:00Z', 3).map((e) => e.id),
      ['soon', 'later'],
    )
  })

  test('dashboard summary aggregates my clubs and upcoming events', async () => {
    const { client } = mockClient({
      results: {
        club_memberships: {
          data: [
            {
              id: 'm1',
              club_id: CLUB,
              user_id: ME,
              role: 'member',
              status: 'active',
            },
            {
              id: 'm2',
              club_id: 'other-club',
              user_id: ME,
              role: 'member',
              status: 'pending',
            },
          ],
          error: null,
        },
        clubs: { data: [club()], error: null },
        club_events: { data: [event()], error: null },
      },
    })
    const result = await getMyCampusLifeSummary(
      ME,
      '2026-12-14T00:00:00Z',
      client,
    )
    assert.equal(result.data?.myClubs.length, 1)
    assert.equal(result.data?.upcomingEvents.length, 1)
    assert.equal(result.data?.pendingMemberships.length, 1)
  })
})

describe('moderation and error propagation', () => {
  test('report requires a reason and calls the RPC', async () => {
    const { client, rpcCalls } = mockClient({
      rpcResults: { report_campus_life: { data: 'report-1', error: null } },
    })
    const invalid = await reportCampusLife('club', CLUB, 'spam', 'x', client)
    assert.equal(invalid.error, 'reason_required')
    assert.equal(rpcCalls.length, 0)
    const result = await reportCampusLife(
      'lost_found_item',
      ITEM,
      'inappropriate',
      'Contenu inapproprié',
      client,
    )
    assert.equal(result.data, 'report-1')
    assert.deepEqual(rpcCalls[0].args, {
      p_target_type: 'lost_found_item',
      p_target_id: ITEM,
      p_category: 'inappropriate',
      p_reason: 'Contenu inapproprié',
    })
  })

  test('moderate removal requires a reason', async () => {
    const { client, rpcCalls } = mockClient({
      rpcResults: { moderate_campus_life: { data: 'action-1', error: null } },
    })
    const invalid = await moderateCampusLife('club', CLUB, 'removed', '', client)
    assert.equal(invalid.error, 'reason_required')
    const result = await moderateCampusLife(
      'club',
      CLUB,
      'removed',
      'Signalements confirmés',
      client,
    )
    assert.equal(result.data, 'action-1')
    assert.equal(rpcCalls.length, 1)
  })

  test('backend errors propagate from lists and RPCs', async () => {
    const { client } = mockClient({
      results: {
        clubs: { data: null, error: { message: 'permission denied' } },
      },
      rpcResults: {
        register_for_club_event: {
          data: null,
          error: { message: 'event is reserved to club members' },
        },
      },
    })
    const list = await listClubs({}, client)
    assert.equal(list.error, 'permission denied')
    assert.equal(list.data, null)
    const registration = await registerForClubEvent(EVENT, client)
    assert.equal(registration.error, 'event is reserved to club members')
  })

  test('invalid create never reaches the backend', async () => {
    const { client, calls } = mockClient()
    const result = await createClub({ ...clubInput, nameFr: '' }, ME, client)
    assert.equal(result.error, 'required_bilingual')
    assert.equal(calls.length, 0)
  })

  test('searchCampusLife propagates the first failure', async () => {
    const { client } = mockClient({
      results: {
        student_services: { data: null, error: { message: 'boom' } },
      },
    })
    const result = await searchCampusLife('bibliothèque', client)
    assert.equal(result.error, 'boom')
    assert.equal(result.data, null)
  })
})
