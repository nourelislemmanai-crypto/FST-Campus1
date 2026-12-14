/**
 * Lot C unit tests (node:test, mocked Supabase client).
 * Run: npm run test:connection (connection + academic + grades +
 * directory suites) or npm run test:directory.
 *
 * Prove client-side logic — cutover, directory filter/RPC args,
 * no-private-fields mapping, contact/message preference semantics,
 * privacy payload/validation, own-row settings/profile filters,
 * avatar path/validation, error propagation — without real
 * credentials. RLS/RPC privacy is verified only against the real
 * project (GUIDE-CUTOVER Lot C smoke tests).
 */
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { resolveModuleSource } from './cutoverCore.ts'
import {
  avatarStoragePath,
  buildDirectorySearchArgs,
  buildOwnProfilePayload,
  buildPrivacySettingsPayload,
  canContactProfile,
  canMessageProfile,
  DEFAULT_PRIVACY_SETTINGS,
  getOwnPrivacySettings,
  getPublicProfile,
  listPublicProfiles,
  mapPublicProfile,
  preferenceAllows,
  removeOwnAvatar,
  searchDirectory,
  searchTeachers,
  signAvatarPaths,
  updateOwnPrivacySettings,
  updateOwnProfile,
  uploadOwnAvatar,
  validateAvatarFile,
  validateOwnProfileInput,
  validatePrivacySettings,
  type PrivacySettingsInput,
} from './directoryService.ts'
import type { DbClient } from './client.ts'
import type { PublicProfileRow } from '../../types/database.ts'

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
  update(...args: unknown[]) {
    return this.record('update', args)
  }
  upsert(...args: unknown[]) {
    return this.record('upsert', args)
  }
  eq(...args: unknown[]) {
    return this.record('eq', args)
  }
  maybeSingle() {
    this.record('maybeSingle', [])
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
    signedUrls?: unknown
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
      return Promise.resolve(options.rpcResult ?? { data: [], error: null })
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
              data: null,
              error: options.storageError ?? null,
            })
          },
          remove(...args: unknown[]) {
            storageCalls.push({ op: 'remove', args })
            return Promise.resolve({ data: null, error: null })
          },
          createSignedUrls(...args: unknown[]) {
            storageCalls.push({ op: 'createSignedUrls', args })
            return Promise.resolve({
              data: options.signedUrls ?? [],
              error: options.storageError ?? null,
            })
          },
        }
      },
    },
  }
  return { client: client as unknown as DbClient, calls, rpcCalls, storageCalls }
}

function publicRow(
  overrides: Partial<PublicProfileRow> = {},
): PublicProfileRow {
  return {
    id: 'user-1',
    full_name: 'Test Person',
    role: 'teacher',
    avatar_path: 'user-1/avatar.jpg',
    department_id: 'dept-1',
    department_name_fr: 'Département Test',
    department_name_ar: 'قسم تجريبي',
    level_id: null,
    level_name_fr: null,
    level_name_ar: null,
    group_id: null,
    group_code: null,
    group_name_fr: null,
    group_name_ar: null,
    title: 'Maître-assistant',
    office_room: 'B12',
    contact_allowed: true,
    message_allowed: false,
    is_self: false,
    is_directory_hidden: false,
    total_count: 7,
    ...overrides,
  }
}

const validSettings: PrivacySettingsInput = {
  directoryVisibility: 'nobody',
  showDepartment: false,
  showLevel: true,
  showGroup: false,
  showTitle: true,
  showOffice: false,
  showAvatar: false,
  contactPreference: 'teachers_only',
  messagePreference: 'nobody',
}

/* ------------------------------------------------------------------ */

describe('cutover', () => {
  test('directory is cut over to supabase in real profile', () => {
    const source = resolveModuleSource('directory', 'configured', false)
    assert.equal(source.effective, 'supabase')
    assert.equal(source.notYetConnected, false)
  })
  test('directory falls back to labelled demo only in Demo Mode', () => {
    assert.equal(
      resolveModuleSource('directory', 'missing', true).effective,
      'demo',
    )
    assert.equal(
      resolveModuleSource('directory', 'missing', false).effective,
      'unavailable',
    )
  })
})

describe('directory search args', () => {
  test('defaults: null filters, page size, offset 0', () => {
    assert.deepEqual(buildDirectorySearchArgs({}), {
      p_query: null,
      p_role: null,
      p_department_id: null,
      p_level_id: null,
      p_group_id: null,
      p_limit: 24,
      p_offset: 0,
    })
  })
  test('filters pass through, query trimmed, empty becomes null', () => {
    const args = buildDirectorySearchArgs({
      query: '  amina ',
      role: 'student',
      departmentId: 'd1',
      levelId: 'l1',
      groupId: 'g1',
      limit: 10,
      offset: 20,
    })
    assert.equal(args.p_query, 'amina')
    assert.equal(args.p_role, 'student')
    assert.equal(args.p_department_id, 'd1')
    assert.equal(args.p_level_id, 'l1')
    assert.equal(args.p_group_id, 'g1')
    assert.equal(buildDirectorySearchArgs({ query: '   ' }).p_query, null)
    assert.equal(
      buildDirectorySearchArgs({ departmentId: '' }).p_department_id,
      null,
    )
  })
  test('limit and offset are clamped like the SQL', () => {
    assert.equal(buildDirectorySearchArgs({ limit: 500 }).p_limit, 100)
    assert.equal(buildDirectorySearchArgs({ limit: 0 }).p_limit, 1)
    assert.equal(buildDirectorySearchArgs({ offset: -5 }).p_offset, 0)
  })
  test('searchDirectory calls the RPC and maps rows + total', async () => {
    const { client, rpcCalls } = mockClient({
      rpcResult: { data: [publicRow()], error: null },
    })
    const result = await searchDirectory({ role: 'teacher' }, client)
    assert.equal(result.error, null)
    assert.equal(rpcCalls[0].fn, 'search_directory')
    assert.equal(result.data?.profiles.length, 1)
    assert.equal(result.data?.profiles[0].fullName, 'Test Person')
    assert.equal(result.data?.totalCount, 7)
  })
  test('empty directory is an honest empty page', async () => {
    const { client } = mockClient({ rpcResult: { data: [], error: null } })
    const result = await searchDirectory({}, client)
    assert.deepEqual(result.data, { profiles: [], totalCount: 0 })
  })
  test('teacher picker restricts to the teacher role', async () => {
    const { client, rpcCalls } = mockClient({
      rpcResult: { data: [publicRow()], error: null },
    })
    const result = await searchTeachers('test', client)
    assert.equal(result.data?.[0].role, 'teacher')
    const args = rpcCalls[0].args as Record<string, unknown>
    assert.equal(args.p_role, 'teacher')
    assert.equal(args.p_query, 'test')
  })
})

describe('no private fields', () => {
  test('mapping drops email/phone/numbers/notes if ever present', () => {
    const row = {
      ...publicRow(),
      email: 'secret@example.invalid',
      phone: '+21600000000',
      student_number: 'ST-123',
      employee_number: 'EMP-9',
      notes: 'admin note',
    } as unknown as PublicProfileRow
    const mapped = mapPublicProfile(row) as unknown as Record<
      string,
      unknown
    >
    assert.equal('email' in mapped, false)
    assert.equal('phone' in mapped, false)
    assert.equal('student_number' in mapped, false)
    assert.equal('employee_number' in mapped, false)
    assert.equal('notes' in mapped, false)
    assert.equal(JSON.stringify(mapped).includes('secret@'), false)
  })
  test('role comes from the server row, badges exact per role', () => {
    assert.equal(mapPublicProfile(publicRow({ role: 'student' })).role, 'student')
    assert.equal(mapPublicProfile(publicRow({ role: 'teacher' })).role, 'teacher')
    assert.equal(mapPublicProfile(publicRow({ role: 'admin' })).role, 'admin')
  })
  test('hidden fields stay null (department/avatar/title)', () => {
    const mapped = mapPublicProfile(
      publicRow({
        avatar_path: null,
        department_id: null,
        department_name_fr: null,
        title: null,
        office_room: null,
      }),
    )
    assert.equal(mapped.avatarPath, null)
    assert.equal(mapped.departmentNameFr, null)
    assert.equal(mapped.title, null)
    assert.equal(mapped.officeRoom, null)
  })
})

describe('contact / message preferences', () => {
  test('everyone allows any signed-in viewer, never self', () => {
    assert.equal(preferenceAllows('everyone', 'student', false), true)
    assert.equal(preferenceAllows('everyone', 'teacher', false), true)
    assert.equal(preferenceAllows('everyone', 'admin', false), true)
    assert.equal(preferenceAllows('everyone', 'student', true), false)
    assert.equal(preferenceAllows('everyone', null, false), false)
  })
  test('teachers_only allows teacher and admin, not student', () => {
    assert.equal(preferenceAllows('teachers_only', 'teacher', false), true)
    assert.equal(preferenceAllows('teachers_only', 'admin', false), true)
    assert.equal(preferenceAllows('teachers_only', 'student', false), false)
  })
  test('nobody allows no one', () => {
    assert.equal(preferenceAllows('nobody', 'teacher', false), false)
    assert.equal(preferenceAllows('nobody', 'admin', false), false)
  })
  test('button gates trust the server booleans, never self', () => {
    assert.equal(
      canMessageProfile({ messageAllowed: true, isSelf: false }),
      true,
    )
    assert.equal(
      canMessageProfile({ messageAllowed: true, isSelf: true }),
      false,
    )
    assert.equal(
      canMessageProfile({ messageAllowed: false, isSelf: false }),
      false,
    )
    assert.equal(
      canContactProfile({ contactAllowed: true, isSelf: false }),
      true,
    )
    assert.equal(
      canContactProfile({ contactAllowed: false, isSelf: false }),
      false,
    )
  })
})

describe('privacy settings', () => {
  test('defaults match SQL 13 (authenticated, shown, open contact)', () => {
    assert.equal(DEFAULT_PRIVACY_SETTINGS.directoryVisibility, 'authenticated')
    assert.equal(DEFAULT_PRIVACY_SETTINGS.showAvatar, true)
    assert.equal(DEFAULT_PRIVACY_SETTINGS.contactPreference, 'everyone')
    assert.equal(DEFAULT_PRIVACY_SETTINGS.messagePreference, 'everyone')
    assert.deepEqual(validatePrivacySettings(DEFAULT_PRIVACY_SETTINGS), [])
  })
  test('validation rejects unknown enum values and non-booleans', () => {
    const bad = {
      ...validSettings,
      directoryVisibility: 'public',
      contactPreference: 'friends',
      showAvatar: 'yes',
    } as unknown as PrivacySettingsInput
    const errors = validatePrivacySettings(bad)
    assert.ok(errors.includes('directoryVisibility'))
    assert.ok(errors.includes('contactPreference'))
    assert.ok(errors.includes('showAvatar'))
  })
  test('payload carries own user id and privacy fields only', () => {
    const payload = buildPrivacySettingsPayload('user-9', validSettings)
    assert.deepEqual(payload, {
      user_id: 'user-9',
      directory_visibility: 'nobody',
      show_department: false,
      show_level: true,
      show_group: false,
      show_title: true,
      show_office: false,
      show_avatar: false,
      contact_preference: 'teachers_only',
      message_preference: 'nobody',
    })
  })
  test('update upserts the own row on user_id conflict', async () => {
    const { client, calls } = mockClient({
      results: {
        profile_privacy_settings: { data: null, error: null },
      },
    })
    const result = await updateOwnPrivacySettings(
      'user-9',
      validSettings,
      client,
    )
    assert.equal(result.error, null)
    const upsert = calls.find((call) => call.op === 'upsert')
    assert.ok(upsert)
    assert.equal(upsert.table, 'profile_privacy_settings')
    assert.equal(
      (upsert.args[0] as Record<string, unknown>).user_id,
      'user-9',
    )
    assert.deepEqual(upsert.args[1], { onConflict: 'user_id' })
  })
  test('invalid settings never reach the backend', async () => {
    const { client, calls } = mockClient()
    const bad = {
      ...validSettings,
      messagePreference: 'all',
    } as unknown as PrivacySettingsInput
    const result = await updateOwnPrivacySettings('user-9', bad, client)
    assert.equal(result.error, 'invalid_privacy_settings')
    assert.equal(calls.length, 0)
  })
  test('getOwnPrivacySettings filters own row, defaults when absent', async () => {
    const { client, calls } = mockClient({
      results: {
        profile_privacy_settings: { data: null, error: null },
      },
    })
    const result = await getOwnPrivacySettings('user-9', client)
    assert.deepEqual(result.data, DEFAULT_PRIVACY_SETTINGS)
    const eq = calls.find((call) => call.op === 'eq')
    assert.deepEqual(eq?.args, ['user_id', 'user-9'])
  })
  test('getOwnPrivacySettings maps a stored row', async () => {
    const { client } = mockClient({
      results: {
        profile_privacy_settings: {
          data: {
            directory_visibility: 'nobody',
            show_department: false,
            show_level: true,
            show_group: true,
            show_title: false,
            show_office: false,
            show_avatar: false,
            contact_preference: 'nobody',
            message_preference: 'teachers_only',
          },
          error: null,
        },
      },
    })
    const result = await getOwnPrivacySettings('user-9', client)
    assert.equal(result.data?.directoryVisibility, 'nobody')
    assert.equal(result.data?.showAvatar, false)
    assert.equal(result.data?.messagePreference, 'teachers_only')
  })
})

describe('own profile (account)', () => {
  test('payload never carries role, email or activation', () => {
    const payload = buildOwnProfilePayload({
      fullName: '  Amina Test ',
      phone: ' +216 00 000 000 ',
      preferredLanguage: 'ar',
    }) as Record<string, unknown>
    assert.deepEqual(payload, {
      full_name: 'Amina Test',
      phone: '+216 00 000 000',
      preferred_language: 'ar',
    })
    assert.equal('role' in payload, false)
    assert.equal('email' in payload, false)
    assert.equal('is_active' in payload, false)
  })
  test('validation mirrors profile constraints', () => {
    assert.deepEqual(
      validateOwnProfileInput({
        fullName: 'A',
        phone: 'x'.repeat(31),
        preferredLanguage: 'en' as never,
      }),
      ['fullName', 'phone', 'preferredLanguage'],
    )
    assert.deepEqual(
      validateOwnProfileInput({
        fullName: 'Amina Test',
        phone: '',
        preferredLanguage: 'fr',
      }),
      [],
    )
  })
  test('update filters the own profile row', async () => {
    const { client, calls } = mockClient({
      results: { profiles: { data: null, error: null } },
    })
    const result = await updateOwnProfile(
      'user-9',
      { fullName: 'Amina Test', phone: '', preferredLanguage: 'fr' },
      client,
    )
    assert.equal(result.error, null)
    const eq = calls.find((call) => call.op === 'eq')
    assert.deepEqual(eq?.args, ['id', 'user-9'])
  })
})

describe('public profile RPCs', () => {
  test('getPublicProfile returns null for hidden/unknown profiles', async () => {
    const { client, rpcCalls } = mockClient({
      rpcResult: { data: [], error: null },
    })
    const result = await getPublicProfile('hidden-1', client)
    assert.equal(result.data, null)
    assert.equal(rpcCalls[0].fn, 'get_public_profile')
    assert.deepEqual(rpcCalls[0].args, { p_user_id: 'hidden-1' })
  })
  test('listPublicProfiles dedupes, caps at 200, skips empty input', async () => {
    const { client, rpcCalls } = mockClient({
      rpcResult: { data: [publicRow()], error: null },
    })
    const empty = await listPublicProfiles([], client)
    assert.deepEqual(empty.data, [])
    assert.equal(rpcCalls.length, 0)
    const many = Array.from({ length: 250 }, (_, index) => `u-${index}`)
    await listPublicProfiles([...many, 'u-0'], client)
    const args = rpcCalls[0].args as { p_user_ids: string[] }
    assert.equal(args.p_user_ids.length, 200)
  })
})

describe('avatar', () => {
  test('storage path lives in the own folder with a safe extension', () => {
    assert.equal(avatarStoragePath('user-9', 'image/png'), 'user-9/avatar.png')
    assert.equal(
      avatarStoragePath('user-9', 'image/jpeg'),
      'user-9/avatar.jpg',
    )
    assert.equal(
      avatarStoragePath('user-9', 'image/webp'),
      'user-9/avatar.webp',
    )
  })
  test('file validation mirrors the bucket (type + 5 Mo)', () => {
    assert.deepEqual(
      validateAvatarFile({ type: 'image/png', size: 1024 }),
      [],
    )
    assert.ok(
      validateAvatarFile({ type: 'application/pdf', size: 1024 }).includes(
        'type',
      ),
    )
    assert.ok(
      validateAvatarFile({ type: 'image/png', size: 6 * 1024 * 1024 }).includes(
        'size',
      ),
    )
    assert.ok(validateAvatarFile({ type: 'image/png', size: 0 }).includes('size'))
  })
  test('upload writes own folder then points the profile at the path', async () => {
    const { client, calls, storageCalls } = mockClient({
      results: { profiles: { data: null, error: null } },
    })
    const file = new Blob(['x'], { type: 'image/png' }) as Blob & {
      type: string
      size: number
    }
    const result = await uploadOwnAvatar('user-9', file, client)
    assert.equal(result.error, null)
    assert.equal(result.data, 'user-9/avatar.png')
    const upload = storageCalls.find((call) => call.op === 'upload')
    assert.equal(upload?.args[0], 'user-9/avatar.png')
    const update = calls.find((call) => call.op === 'update')
    assert.deepEqual(update?.args[0], { avatar_url: 'user-9/avatar.png' })
    const eq = calls.find((call) => call.op === 'eq')
    assert.deepEqual(eq?.args, ['id', 'user-9'])
  })
  test('invalid avatar never reaches storage', async () => {
    const { client, storageCalls } = mockClient()
    const file = new Blob(['x'], { type: 'application/pdf' }) as Blob & {
      type: string
      size: number
    }
    const result = await uploadOwnAvatar('user-9', file, client)
    assert.equal(result.error, 'invalid_avatar_file')
    assert.equal(storageCalls.length, 0)
  })
  test('remove clears the profile reference and deletes the object', async () => {
    const { client, calls, storageCalls } = mockClient({
      results: { profiles: { data: null, error: null } },
    })
    const result = await removeOwnAvatar('user-9', 'user-9/avatar.png', client)
    assert.equal(result.error, null)
    const update = calls.find((call) => call.op === 'update')
    assert.deepEqual(update?.args[0], { avatar_url: null })
    const remove = storageCalls.find((call) => call.op === 'remove')
    assert.deepEqual(remove?.args[0], ['user-9/avatar.png'])
  })
  test('signAvatarPaths maps only successful signed URLs', async () => {
    const { client } = mockClient({
      signedUrls: [
        { path: 'a/avatar.jpg', signedUrl: 'https://signed/a', error: null },
        { path: 'b/avatar.jpg', signedUrl: null, error: 'denied' },
      ],
    })
    const result = await signAvatarPaths(
      ['a/avatar.jpg', 'b/avatar.jpg', 'a/avatar.jpg'],
      client,
    )
    assert.deepEqual(result.data, { 'a/avatar.jpg': 'https://signed/a' })
  })
})

describe('error propagation', () => {
  test('RPC errors propagate as ServiceResult errors', async () => {
    const { client } = mockClient({
      rpcResult: { data: null, error: { message: 'rpc failed' } },
    })
    const result = await searchDirectory({}, client)
    assert.equal(result.data, null)
    assert.equal(result.error, 'rpc failed')
  })
  test('settings read/write errors propagate', async () => {
    const { client } = mockClient({
      results: {
        profile_privacy_settings: {
          data: null,
          error: { message: 'rls denied' },
        },
      },
    })
    const read = await getOwnPrivacySettings('user-9', client)
    assert.equal(read.error, 'rls denied')
    const write = await updateOwnPrivacySettings(
      'user-9',
      validSettings,
      client,
    )
    assert.equal(write.error, 'rls denied')
  })
  test('storage upload errors propagate, profile untouched', async () => {
    const { client, calls } = mockClient({
      storageError: { message: 'bucket denied' },
    })
    const file = new Blob(['x'], { type: 'image/png' }) as Blob & {
      type: string
      size: number
    }
    const result = await uploadOwnAvatar('user-9', file, client)
    assert.equal(result.error, 'bucket denied')
    assert.equal(calls.length, 0)
  })
})
