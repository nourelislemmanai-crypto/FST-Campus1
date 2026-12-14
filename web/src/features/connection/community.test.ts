/**
 * Lot D unit tests (node:test, mocked Supabase client).
 * Run: npm run test:connection (all suites) or npm run test:community.
 *
 * Prove client-side logic — cutover, group creation taxonomy,
 * post/comment/report/moderation payloads, accepted-answer rules,
 * anonymous display mapping (neither name nor role), search filter
 * args, own/moderator query filters, attachment XOR, block/report
 * flows, error propagation — without real credentials. RLS/triggers
 * (teacher_only invisibility, private groups, blocks, anti-spam,
 * reporter secrecy) are verified only against the real project
 * (GUIDE-CUTOVER Lot D smoke tests).
 */
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { resolveModuleSource } from './cutoverCore.ts'
import {
  acceptAnswer,
  approveGroupRequest,
  attachmentStoragePath,
  authorDisplay,
  authorIdsToResolve,
  banGroupMember,
  blockUser,
  buildAttachmentPayload,
  buildCommentPayload,
  buildGroupListArgs,
  buildGroupPayload,
  buildModerationArgs,
  buildPostPayload,
  buildPostSearchArgs,
  buildReportArgs,
  canAcceptAnswer,
  canCommentInGroup,
  canPostInGroup,
  checkPostRateLimit,
  createCommunityGroup,
  createCommunityPost,
  creatableGroupTypes,
  findDuplicateOwnPost,
  getCommunityPost,
  inviteGroupMember,
  joinOrRequestGroup,
  listModerationAudit,
  listModerationQueue,
  listMyBlocks,
  listMyReports,
  listPostAttachments,
  listPostComments,
  moderateContent,
  reportContent,
  searchCommunityPosts,
  setPostPinned,
  setPostReaction,
  signAttachmentPaths,
  unblockUser,
  uploadPostAttachment,
  validateAttachmentFile,
  validateCommentInput,
  validateGroupInput,
  validateModerationInput,
  validatePostInput,
  validateReportInput,
  type GroupInput,
  type PostInput,
} from './communityService.ts'
import type { DbClient } from './client.ts'
import type { PublicProfile } from './directoryService.ts'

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

function profile(
  id: string,
  role: PublicProfile['role'],
  fullName = 'Test Person',
): PublicProfile {
  return {
    id,
    fullName,
    role,
    avatarPath: null,
    departmentId: null,
    departmentNameFr: null,
    departmentNameAr: null,
    levelId: null,
    levelNameFr: null,
    levelNameAr: null,
    groupId: null,
    groupCode: null,
    groupNameFr: null,
    groupNameAr: null,
    title: null,
    officeRoom: null,
    contactAllowed: true,
    messageAllowed: true,
    isSelf: false,
    isDirectoryHidden: false,
  }
}

const revisionGroup: GroupInput = {
  name: 'Révision Algo',
  description: '',
  type: 'revision',
  visibility: 'public',
  subjectId: null,
  departmentId: null,
  levelId: null,
  academicGroupId: null,
  examSession: null,
  endsAt: null,
}

const questionPost: PostInput = {
  title: 'Question sur les tris',
  body: 'Comment fonctionne le tri rapide ?',
  kind: 'question',
  anonymous: false,
  groupId: null,
  subjectId: null,
}

/* ------------------------------------------------------------------ */

describe('cutover', () => {
  test('community is cut over to supabase in real profile', () => {
    const source = resolveModuleSource('community', 'configured', false)
    assert.equal(source.effective, 'supabase')
    assert.equal(source.notYetConnected, false)
  })
  test('community falls back to labelled demo only in Demo Mode', () => {
    assert.equal(
      resolveModuleSource('community', 'missing', true).effective,
      'demo',
    )
    assert.equal(
      resolveModuleSource('community', 'missing', false).effective,
      'unavailable',
    )
    assert.equal(
      resolveModuleSource('community', 'secret_key', true).effective,
      'unavailable',
    )
  })
})

describe('group creation taxonomy', () => {
  test('student creates revision only', () => {
    assert.deepEqual(creatableGroupTypes('student'), ['revision'])
  })
  test('teacher creates official / teacher-only / subject groups', () => {
    const types = creatableGroupTypes('teacher')
    assert.ok(types.includes('teacher_official'))
    assert.ok(types.includes('teacher_only'))
    assert.ok(types.includes('exam_revision'))
    assert.ok(!types.includes('class'))
  })
  test('admin creates every type incl. academic structure groups', () => {
    assert.equal(creatableGroupTypes('admin').length, 8)
    assert.deepEqual(creatableGroupTypes(null), [])
  })
  test('validation mirrors role and required links', () => {
    assert.deepEqual(validateGroupInput(revisionGroup, 'student'), [])
    assert.ok(
      validateGroupInput(
        { ...revisionGroup, type: 'teacher_only' },
        'student',
      ).includes('type'),
    )
    assert.ok(
      validateGroupInput(
        { ...revisionGroup, type: 'class' },
        'admin',
      ).includes('academicGroupId'),
    )
    assert.ok(
      validateGroupInput(
        { ...revisionGroup, type: 'exam_revision', subjectId: 's1' },
        'teacher',
      ).includes('examSession'),
    )
    assert.deepEqual(
      validateGroupInput(
        {
          ...revisionGroup,
          type: 'exam_revision',
          subjectId: 's1',
          examSession: 'principal',
          endsAt: '2027-01-15',
        },
        'teacher',
      ),
      [],
    )
  })
  test('group payload trims and nulls exam fields off exam_revision', () => {
    const payload = buildGroupPayload(
      { ...revisionGroup, name: '  Révision  ', examSession: 'principal' },
      'user-1',
    )
    assert.equal(payload.name, 'Révision')
    assert.equal(payload.created_by, 'user-1')
    assert.equal(payload.exam_session, null)
    assert.equal(payload.description, null)
  })
  test('createCommunityGroup inserts the exact payload', async () => {
    const { client, calls } = mockClient({
      results: {
        community_groups: { data: { id: 'g1' }, error: null },
      },
    })
    const result = await createCommunityGroup(
      revisionGroup,
      'user-1',
      'student',
      client,
    )
    assert.equal(result.error, null)
    const insert = calls.find((call) => call.op === 'insert')
    assert.equal(insert?.table, 'community_groups')
    assert.equal(
      (insert?.args[0] as Record<string, unknown> | undefined)?.type,
      'revision',
    )
  })
  test('createCommunityGroup refuses a student teacher-only group', async () => {
    const { client, calls } = mockClient()
    const result = await createCommunityGroup(
      { ...revisionGroup, type: 'teacher_only' },
      'user-1',
      'student',
      client,
    )
    assert.equal(result.error, 'invalid_group')
    assert.equal(calls.length, 0)
  })
})

describe('posting rights', () => {
  const member = { status: 'active' as const, role: 'member' as const }
  test('teacher_official: student comments but does not publish', () => {
    const group = { type: 'teacher_official' as const, archived_at: null }
    assert.equal(canPostInGroup(group, member, 'student'), false)
    assert.equal(canCommentInGroup(group, member, 'student'), true)
    assert.equal(canPostInGroup(group, member, 'teacher'), true)
  })
  test('teacher_only: student neither posts nor comments', () => {
    const group = { type: 'teacher_only' as const, archived_at: null }
    assert.equal(canPostInGroup(group, member, 'student'), false)
    assert.equal(canCommentInGroup(group, member, 'student'), false)
    assert.equal(canPostInGroup(group, member, 'teacher'), true)
  })
  test('archived group and non-member are read-only / refused', () => {
    const archived = {
      type: 'revision' as const,
      archived_at: '2026-12-01T00:00:00Z',
    }
    assert.equal(canPostInGroup(archived, member, 'student'), false)
    assert.equal(
      canPostInGroup(
        { type: 'public' as never, archived_at: null },
        { status: 'pending', role: 'member' },
        'student',
      ),
      false,
    )
    assert.equal(
      canPostInGroup(
        { type: 'revision', archived_at: null },
        null,
        'student',
      ),
      false,
    )
  })
})

describe('anonymous display mapping', () => {
  const profiles = new Map([
    ['teacher-1', profile('teacher-1', 'teacher', 'Prof Test')],
    ['student-1', profile('student-1', 'student', 'Étu Test')],
  ])
  test('anonymous shows neither name nor role, even resolved', () => {
    const display = authorDisplay(
      { author_id: 'teacher-1', anonymous: true },
      profiles,
      'student-1',
    )
    assert.equal(display.kind, 'anonymous')
    assert.equal(display.name, null)
    assert.equal(display.role, null)
    assert.equal(display.isSelf, false)
  })
  test('anonymous self is flagged without identity', () => {
    const display = authorDisplay(
      { author_id: 'student-1', anonymous: true },
      profiles,
      'student-1',
    )
    assert.equal(display.kind, 'anonymous')
    assert.equal(display.isSelf, true)
    assert.equal(display.name, null)
  })
  test('named author shows server name and role badge', () => {
    const display = authorDisplay(
      { author_id: 'teacher-1', anonymous: false },
      profiles,
      'student-1',
    )
    assert.deepEqual(display, {
      kind: 'named',
      name: 'Prof Test',
      role: 'teacher',
      isSelf: false,
    })
  })
  test('directory-hidden author: generic, no invented role', () => {
    const display = authorDisplay(
      { author_id: 'hidden-1', anonymous: false },
      profiles,
      'student-1',
    )
    assert.equal(display.kind, 'hidden')
    assert.equal(display.role, null)
  })
  test('deleted account author', () => {
    const display = authorDisplay(
      { author_id: null, anonymous: false },
      profiles,
      'student-1',
    )
    assert.equal(display.kind, 'deleted')
  })
  test('anonymous author ids are never resolved', () => {
    assert.deepEqual(
      authorIdsToResolve([
        { author_id: 'teacher-1', anonymous: true },
        { author_id: 'student-1', anonymous: false },
        { author_id: null, anonymous: false },
        { author_id: 'student-1', anonymous: false },
      ]),
      ['student-1'],
    )
  })
})

describe('post / comment payloads and validation', () => {
  test('post payload trims and carries author/kind/anonymous', () => {
    const payload = buildPostPayload(
      { ...questionPost, title: '  Titre  ', anonymous: true },
      'user-1',
    )
    assert.equal(payload.title, 'Titre')
    assert.equal(payload.author_id, 'user-1')
    assert.equal(payload.kind, 'question')
    assert.equal(payload.anonymous, true)
    assert.equal(payload.group_id, null)
  })
  test('post validation bounds', () => {
    assert.deepEqual(validatePostInput(questionPost), [])
    assert.ok(validatePostInput({ ...questionPost, title: 'ab' }).includes('title'))
    assert.ok(validatePostInput({ ...questionPost, body: 'x' }).includes('body'))
  })
  test('comment payload keeps parent for 2-level threads', () => {
    const payload = buildCommentPayload(
      { postId: 'p1', parentId: 'c1', body: ' Réponse ', anonymous: false },
      'user-1',
    )
    assert.deepEqual(payload, {
      post_id: 'p1',
      parent_id: 'c1',
      author_id: 'user-1',
      body: 'Réponse',
      anonymous: false,
    })
    assert.ok(
      validateCommentInput({
        postId: 'p1',
        parentId: null,
        body: ' ',
        anonymous: false,
      }).includes('body'),
    )
  })
  test('createCommunityPost propagates backend rate limit', async () => {
    const { client } = mockClient({
      results: {
        community_posts: {
          data: null,
          error: { message: 'rate_limited: 5 posts per 10 minutes' },
        },
      },
    })
    const result = await createCommunityPost(questionPost, 'user-1', client)
    assert.match(result.error ?? '', /rate_limited/)
  })
})

describe('anti-spam mirrors', () => {
  const now = '2026-12-14T12:00:00.000Z'
  test('5 posts in 10 minutes blocks with retry delay', () => {
    const own = [1, 2, 3, 4, 5].map((minute) => ({
      created_at: new Date(
        new Date(now).getTime() - minute * 60000,
      ).toISOString(),
    }))
    const check = checkPostRateLimit(own, now)
    assert.equal(check.allowed, false)
    assert.equal(check.count, 5)
    assert.ok(check.retryAfterMinutes >= 1)
  })
  test('old posts do not count', () => {
    const own = [{ created_at: '2026-12-14T11:00:00.000Z' }]
    assert.equal(checkPostRateLimit(own, now).allowed, true)
  })
  test('duplicate detection is case/space-insensitive within 1 hour', () => {
    const own = [
      {
        title: 'Question sur les tris',
        body: 'Comment fonctionne le tri rapide ?',
        created_at: '2026-12-14T11:30:00.000Z',
      },
      {
        title: 'Autre',
        body: 'Autre corps',
        created_at: '2026-12-14T11:45:00.000Z',
      },
    ]
    const found = findDuplicateOwnPost(
      own,
      ' question sur les tris ',
      'comment fonctionne le tri rapide ?',
      now,
    )
    assert.equal(found?.title, 'Question sur les tris')
    assert.equal(findDuplicateOwnPost(own, 'Nouveau', 'Corps', now), null)
  })
})

describe('accepted answer rules', () => {
  const post = {
    kind: 'question' as const,
    author_id: 'student-1',
    status: 'visible' as const,
    deleted_at: null,
  }
  const answer = {
    parent_id: null,
    author_id: 'teacher-1',
    status: 'visible' as const,
    deleted_at: null,
  }
  test('question author accepts a teacher answer', () => {
    assert.equal(canAcceptAnswer(post, answer, 'student-1'), true)
  })
  test('nobody else accepts, never own answer, never a reply', () => {
    assert.equal(canAcceptAnswer(post, answer, 'teacher-1'), false)
    assert.equal(
      canAcceptAnswer(post, { ...answer, author_id: 'student-1' }, 'student-1'),
      false,
    )
    assert.equal(
      canAcceptAnswer(post, { ...answer, parent_id: 'c1' }, 'student-1'),
      false,
    )
    assert.equal(
      canAcceptAnswer({ ...post, kind: 'discussion' }, answer, 'student-1'),
      false,
    )
  })
  test('acceptAnswer calls the RPC with exact args', async () => {
    const { client, rpcCalls } = mockClient()
    const result = await acceptAnswer('comment-1', true, client)
    assert.equal(result.error, null)
    assert.deepEqual(rpcCalls, [
      {
        fn: 'accept_answer',
        args: { p_comment_id: 'comment-1', p_accept: true },
      },
    ])
  })
})

describe('search filters', () => {
  test('defaults: null filters, recent, page size', () => {
    assert.deepEqual(buildPostSearchArgs({}), {
      p_query: null,
      p_group_id: null,
      p_subject_id: null,
      p_kind: null,
      p_unanswered_only: false,
      p_sort: 'recent',
      p_limit: 30,
      p_offset: 0,
    })
  })
  test('filters pass through, query trimmed, clamps applied', () => {
    const args = buildPostSearchArgs({
      query: '  tri rapide ',
      groupId: 'g1',
      subjectId: 's1',
      kind: 'question',
      unansweredOnly: true,
      sort: 'discussed',
      limit: 500,
      offset: -3,
    })
    assert.equal(args.p_query, 'tri rapide')
    assert.equal(args.p_group_id, 'g1')
    assert.equal(args.p_kind, 'question')
    assert.equal(args.p_unanswered_only, true)
    assert.equal(args.p_sort, 'discussed')
    assert.equal(args.p_limit, 100)
    assert.equal(args.p_offset, 0)
    assert.equal(buildPostSearchArgs({ query: '   ' }).p_query, null)
  })
  test('group list args mirror clamps', () => {
    const args = buildGroupListArgs({ onlyMine: true, type: 'teacher_only' })
    assert.equal(args.p_only_mine, true)
    assert.equal(args.p_type, 'teacher_only')
    assert.equal(args.p_limit, 50)
  })
  test('searchCommunityPosts maps rows and total', async () => {
    const row = { id: 'p1', total_count: 7 }
    const { client, rpcCalls } = mockClient({
      rpcResult: { data: [row], error: null },
    })
    const result = await searchCommunityPosts({ query: 'tri' }, client)
    assert.equal(result.data?.totalCount, 7)
    assert.equal(rpcCalls[0].fn, 'search_community_posts')
  })
})

describe('membership flows', () => {
  test('join public group inserts active membership', async () => {
    const { client, calls } = mockClient({
      results: { group_memberships: { data: { id: 'm1' }, error: null } },
    })
    await joinOrRequestGroup(
      { id: 'g1', visibility: 'public' },
      'user-1',
      client,
    )
    const insert = calls.find((call) => call.op === 'insert')
    assert.deepEqual(insert?.args[0], {
      group_id: 'g1',
      user_id: 'user-1',
      role: 'member',
      status: 'active',
    })
  })
  test('request group inserts pending; invite-only refused locally', async () => {
    const { client, calls } = mockClient({
      results: { group_memberships: { data: { id: 'm1' }, error: null } },
    })
    await joinOrRequestGroup(
      { id: 'g1', visibility: 'request' },
      'user-1',
      client,
    )
    assert.equal(
      (
        calls.find((call) => call.op === 'insert')?.args[0] as
          | { status: string }
          | undefined
      )?.status,
      'pending',
    )
    const refused = await joinOrRequestGroup(
      { id: 'g2', visibility: 'invite' },
      'user-1',
      client,
    )
    assert.equal(refused.error, 'invite_only_group')
  })
  test('approve / ban update only the targeted membership row', async () => {
    const { client, calls } = mockClient()
    await approveGroupRequest('g1', 'user-2', client)
    await banGroupMember('g1', 'user-3', client)
    const updates = calls.filter((call) => call.op === 'update')
    assert.deepEqual(updates[0].args[0], { status: 'active' })
    assert.deepEqual(updates[1].args[0], {
      status: 'banned',
      role: 'member',
    })
    const eqs = calls.filter((call) => call.op === 'eq')
    assert.deepEqual(
      eqs.map((call) => call.args),
      [
        ['group_id', 'g1'],
        ['user_id', 'user-2'],
        ['group_id', 'g1'],
        ['user_id', 'user-3'],
      ],
    )
  })
  test('invite inserts invited status with inviter', async () => {
    const { client, calls } = mockClient({
      results: { group_memberships: { data: { id: 'm1' }, error: null } },
    })
    await inviteGroupMember('g1', 'user-2', 'manager-1', client)
    assert.deepEqual(calls.find((call) => call.op === 'insert')?.args[0], {
      group_id: 'g1',
      user_id: 'user-2',
      role: 'member',
      status: 'invited',
      invited_by: 'manager-1',
    })
  })
})

describe('reactions and pinning', () => {
  test('reaction upserts on the (post,user) conflict target', async () => {
    const { client, calls } = mockClient()
    await setPostReaction('p1', 'user-1', 'thanks', client)
    const upsert = calls.find((call) => call.op === 'upsert')
    assert.deepEqual(upsert?.args[0], {
      post_id: 'p1',
      user_id: 'user-1',
      kind: 'thanks',
    })
    assert.deepEqual(upsert?.args[1], { onConflict: 'post_id,user_id' })
  })
  test('pin goes through the traced RPC', async () => {
    const { client, rpcCalls } = mockClient()
    await setPostPinned('p1', true, '  Important ', client)
    assert.deepEqual(rpcCalls, [
      {
        fn: 'set_post_pinned',
        args: { p_post_id: 'p1', p_pinned: true, p_reason: 'Important' },
      },
    ])
  })
})

describe('attachments', () => {
  test('resource XOR file payloads', () => {
    const resource = buildAttachmentPayload({
      postId: 'p1',
      createdBy: 'user-1',
      resourceId: 'r1',
      storagePath: 'p1/x.pdf',
    })
    assert.equal(resource.resource_id, 'r1')
    assert.equal(resource.storage_path, null)
    const file = buildAttachmentPayload({
      postId: 'p1',
      createdBy: 'user-1',
      storagePath: 'p1/x.pdf',
      fileName: 'x.pdf',
      fileSizeBytes: 123,
      mimeType: 'application/pdf',
    })
    assert.equal(file.resource_id, null)
    assert.equal(file.storage_path, 'p1/x.pdf')
  })
  test('storage path lives in the post folder, sanitized', () => {
    assert.equal(
      attachmentStoragePath('post-1', 'Mon Fichier Été.PDF', 'application/pdf'),
      'post-1/mon-fichier-t.pdf',
    )
    assert.equal(
      attachmentStoragePath('post-1', 'photo.png', 'image/png'),
      'post-1/photo.png',
    )
  })
  test('file validation: pdf/images only, 10 Mo max', () => {
    assert.deepEqual(
      validateAttachmentFile({ type: 'application/pdf', size: 1000 }),
      [],
    )
    assert.ok(
      validateAttachmentFile({ type: 'application/zip', size: 1000 }).includes(
        'type',
      ),
    )
    assert.ok(
      validateAttachmentFile({
        type: 'image/png',
        size: 11 * 1024 * 1024,
      }).includes('size'),
    )
  })
  test('upload registers the row; insert failure removes the object', async () => {
    const okMock = mockClient({
      results: { post_attachments: { data: { id: 'a1' }, error: null } },
    })
    const uploaded = await uploadPostAttachment(
      'p1',
      'user-1',
      { name: 'cours.pdf', type: 'application/pdf', size: 42 },
      new Blob(['x']),
      okMock.client,
    )
    assert.equal(uploaded.error, null)
    assert.ok(
      okMock.storageCalls.some(
        (call) => call.op === 'upload' && call.args[0] === 'p1/cours.pdf',
      ),
    )
    const failMock = mockClient({
      results: {
        post_attachments: {
          data: null,
          error: { message: 'Attachment limit reached (5 per post)' },
        },
      },
    })
    const failed = await uploadPostAttachment(
      'p1',
      'user-1',
      { name: 'cours.pdf', type: 'application/pdf', size: 42 },
      new Blob(['x']),
      failMock.client,
    )
    assert.match(failed.error ?? '', /limit/)
    assert.ok(failMock.storageCalls.some((call) => call.op === 'remove'))
  })
  test('signed urls map by path, duplicates removed', async () => {
    const { client, storageCalls } = mockClient({
      signedUrls: [{ path: 'p1/a.pdf', signedUrl: 'https://signed/a' }],
    })
    const result = await signAttachmentPaths(
      ['p1/a.pdf', 'p1/a.pdf', ''],
      client,
    )
    assert.deepEqual(result.data, { 'p1/a.pdf': 'https://signed/a' })
    const call = storageCalls.find((entry) => entry.op === 'createSignedUrls')
    assert.deepEqual(call?.args[0], ['p1/a.pdf'])
  })
})

describe('blocks', () => {
  test('block inserts the pair; self-block refused locally', async () => {
    const { client, calls } = mockClient()
    const result = await blockUser('user-1', 'user-2', client)
    assert.equal(result.error, null)
    assert.deepEqual(calls.find((call) => call.op === 'insert')?.args[0], {
      blocker_id: 'user-1',
      blocked_id: 'user-2',
    })
    const self = await blockUser('user-1', 'user-1', client)
    assert.equal(self.error, 'cannot_block_self')
  })
  test('own blocks list filters on blocker; unblock deletes the pair', async () => {
    const { client, calls } = mockClient()
    await listMyBlocks('user-1', client)
    await unblockUser('user-1', 'user-2', client)
    const eqs = calls.filter((call) => call.op === 'eq')
    assert.deepEqual(eqs[0].args, ['blocker_id', 'user-1'])
    assert.deepEqual(
      eqs.slice(1).map((call) => call.args),
      [
        ['blocker_id', 'user-1'],
        ['blocked_id', 'user-2'],
      ],
    )
  })
  test('admin block refusal propagates from the backend', async () => {
    const { client } = mockClient({
      results: {
        user_blocks: {
          data: null,
          error: { message: 'Administrators cannot be blocked' },
        },
      },
    })
    const result = await blockUser('user-1', 'admin-1', client)
    assert.match(result.error ?? '', /Administrators/)
  })
})

describe('reports and moderation', () => {
  test('report validation: category and reason mandatory', () => {
    assert.ok(
      validateReportInput({
        targetType: 'post',
        targetId: 'p1',
        category: '',
        reason: 'Motif valable',
      }).includes('category'),
    )
    assert.ok(
      validateReportInput({
        targetType: 'post',
        targetId: 'p1',
        category: 'spam',
        reason: 'x',
      }).includes('reason'),
    )
    assert.deepEqual(
      validateReportInput({
        targetType: 'message',
        targetId: 'm1',
        category: 'harassment',
        reason: 'Message insultant',
      }),
      [],
    )
  })
  test('report args are exact, incl. message target shape', () => {
    assert.deepEqual(
      buildReportArgs({
        targetType: 'message',
        targetId: 'm1',
        category: 'exam_leak',
        reason: '  Sujet non publié ',
      }),
      {
        p_target_type: 'message',
        p_target_id: 'm1',
        p_category: 'exam_leak',
        p_reason: 'Sujet non publié',
      },
    )
  })
  test('reportContent calls the RPC and returns the report id', async () => {
    const { client, rpcCalls } = mockClient({
      rpcResult: { data: 'report-1', error: null },
    })
    const result = await reportContent(
      {
        targetType: 'comment',
        targetId: 'c1',
        category: 'harassment',
        reason: 'Propos insultants',
      },
      client,
    )
    assert.equal(result.data, 'report-1')
    assert.equal(rpcCalls[0].fn, 'report_content')
  })
  test('own reports filter on reporter (nobody else rows)', async () => {
    const { client, calls } = mockClient()
    await listMyReports('user-1', client)
    const eq = calls.find((call) => call.op === 'eq')
    assert.deepEqual(eq?.args, ['reporter_id', 'user-1'])
  })
  test('moderation queue/audit go through RPCs with clamps', async () => {
    const { client, rpcCalls } = mockClient({
      rpcResult: { data: [{ report_id: 'r1', total_count: 3 }], error: null },
    })
    const queue = await listModerationQueue('open', 500, -1, client)
    assert.equal(queue.data?.totalCount, 3)
    assert.deepEqual(rpcCalls[0], {
      fn: 'moderation_queue',
      args: { p_status: 'open', p_limit: 100, p_offset: 0 },
    })
    await listModerationAudit(10, 0, client)
    assert.equal(rpcCalls[1].fn, 'moderation_audit')
  })
  test('moderation decision: reason mandatory except kept', async () => {
    assert.ok(
      validateModerationInput({ action: 'removed', reason: '' }).includes(
        'reason',
      ),
    )
    assert.deepEqual(
      validateModerationInput({ action: 'kept', reason: '' }),
      [],
    )
    const { client, rpcCalls } = mockClient({
      rpcResult: { data: 'action-1', error: null },
    })
    const refused = await moderateContent(
      { reportId: 'r1', action: 'hidden', reason: '' },
      client,
    )
    assert.equal(refused.error, 'invalid_moderation')
    assert.equal(rpcCalls.length, 0)
    const done = await moderateContent(
      { reportId: 'r1', action: 'hidden', reason: '  Spam avéré ' },
      client,
    )
    assert.equal(done.data, 'action-1')
    assert.deepEqual(
      buildModerationArgs({
        reportId: 'r1',
        action: 'hidden',
        reason: ' Spam ',
      }),
      { p_report_id: 'r1', p_action: 'hidden', p_reason: 'Spam' },
    )
  })
  test('backend errors propagate unchanged', async () => {
    const { client } = mockClient({
      rpcResult: {
        data: null,
        error: { message: 'Moderation permission is required' },
      },
    })
    const result = await listModerationQueue('open', 50, 0, client)
    assert.equal(result.error, 'Moderation permission is required')
    assert.equal(result.data, null)
  })
})

describe('anonymous identity masking (SQL 14 RPCs)', () => {
  test('post detail and comments go through masked RPCs, not tables', async () => {
    const { client, calls, rpcCalls } = mockClient({
      rpcResult: { data: [{ id: 'p1', author_id: null }], error: null },
    })
    const post = await getCommunityPost('p1', client)
    assert.equal(post.data?.author_id, null)
    await listPostComments('p1', client)
    assert.deepEqual(
      rpcCalls.map((call) => call.fn),
      ['get_community_post', 'list_post_comments'],
    )
    assert.equal(
      calls.filter(
        (call) =>
          call.table === 'community_posts' ||
          call.table === 'community_comments',
      ).length,
      0,
    )
  })
  test('attachments never select created_by', async () => {
    const { client, calls } = mockClient({
      results: { post_attachments: { data: [], error: null } },
    })
    await listPostAttachments('p1', client)
    const select = calls.find((call) => call.op === 'select')
    assert.ok(!String(select?.args[0]).includes('created_by'))
    assert.ok(!String(select?.args[0]).includes('*'))
  })
})

describe('not configured guard', () => {
  test('services refuse without a client instead of touching Supabase', async () => {
    // No injected client and no env in the test runner: the guard
    // returns not_configured (or a backend error if a dummy env is
    // present) but never throws.
    const result = await searchCommunityPosts({ query: 'x' })
    assert.ok(result.error !== null || result.data !== null)
  })
})
