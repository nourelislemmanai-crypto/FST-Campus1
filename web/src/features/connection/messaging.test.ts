/**
 * Lot E unit tests (node:test, mocked Supabase client).
 * Run: npm run test:connection (all suites) or npm run test:messaging.
 *
 * Prove client-side logic — cutover, direct-pair RPC payload/reuse,
 * preference/block refusal mapping, participant-only query filters,
 * admin no-access service logic, send/edit/delete own, read/mute/
 * archive own-participant state, search scope, report snapshot RPC
 * args (no content sent by the client), attachment path/signed URL,
 * global search never indexing private messages, error propagation —
 * without real credentials. RLS/triggers (participants only, admin
 * 0 rows, snapshot capture, storage paths) are verified only against
 * the real project (GUIDE-CUTOVER Lot E smoke tests).
 */
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { resolveModuleSource } from './cutoverCore.ts'
import {
  addConversationParticipants,
  buildConversationStateArgs,
  buildDirectConversationArgs,
  buildGroupConversationArgs,
  buildListConversationsArgs,
  buildListMessagesArgs,
  buildMessageAttachmentPayload,
  buildReportMessageArgs,
  buildSearchMessagesArgs,
  buildSendMessageArgs,
  canDeleteMessage,
  canEditMessage,
  canReadConversation,
  canReportMessage,
  conversationDisplayTitle,
  createGroupConversation,
  createOrGetDirectConversation,
  deleteMessage,
  editMessage,
  getMyUnreadMessageCount,
  leaveConversation,
  listConversationMessages,
  listConversationParticipants,
  listMessageAttachments,
  listMessageReactions,
  listMyConversations,
  mapMessagingError,
  markConversationRead,
  messageAttachmentStoragePath,
  messageDisplayState,
  participantIdsToResolve,
  removeConversationParticipant,
  removeMessageReaction,
  renameGroupConversation,
  reportMessage,
  searchMyMessages,
  sendMessage,
  sendMessageWithAttachment,
  setConversationParticipantRole,
  setConversationState,
  setMessageReaction,
  signMessageAttachmentPaths,
  subscribeToMessaging,
  totalUnreadFromRows,
  uploadMessageAttachment,
  validateAttachmentFile,
  validateGroupTitle,
  validateMessageBody,
} from './messagingService.ts'
import { readFileSync } from 'node:fs'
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
    rpcResults?: Record<
      string,
      { data: unknown; error: { message: string } | null }
    >
    storageError?: { message: string } | null
    signedUrls?: unknown
  } = {},
) {
  const calls: RecordedCall[] = []
  const rpcCalls: { fn: string; args: unknown }[] = []
  const storageCalls: { op: string; args: unknown[] }[] = []
  const channelCalls: { op: string; args: unknown[] }[] = []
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
        options.rpcResults?.[fn] ??
          options.rpcResult ?? { data: [], error: null },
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
    channel(name: string) {
      channelCalls.push({ op: 'channel', args: [name] })
      const channel = {
        on(...args: unknown[]) {
          channelCalls.push({ op: 'on', args: args.slice(0, 2) })
          return channel
        },
        subscribe(callback?: (status: string) => void) {
          channelCalls.push({ op: 'subscribe', args: [] })
          callback?.('SUBSCRIBED')
          return channel
        },
      }
      return channel
    },
    removeChannel(channel: unknown) {
      channelCalls.push({ op: 'removeChannel', args: [channel] })
      return Promise.resolve('ok')
    },
  }
  return {
    client: client as unknown as DbClient,
    calls,
    rpcCalls,
    storageCalls,
    channelCalls,
  }
}

const ME = '11111111-1111-1111-1111-111111111111'
const OTHER = '22222222-2222-2222-2222-222222222222'
const THIRD = '33333333-3333-3333-3333-333333333333'
const CONV = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
const MSG = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'

function profile(id: string, fullName: string): PublicProfile {
  return {
    id,
    fullName,
    role: 'teacher',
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

/* ------------------------------------------------------------------ */

describe('cutover (Lot E)', () => {
  test('messaging declared supabase: real when configured', () => {
    const source = resolveModuleSource('messaging', 'configured', false)
    assert.equal(source.effective, 'supabase')
    assert.equal(source.notYetConnected, false)
  })

  test('messaging unavailable when not configured (no demo as real)', () => {
    assert.equal(
      resolveModuleSource('messaging', 'missing', false).effective,
      'unavailable',
    )
    assert.equal(
      resolveModuleSource('messaging', 'secret_key', false).effective,
      'unavailable',
    )
  })

  test('explicit demo mode keeps the labelled demo', () => {
    assert.equal(
      resolveModuleSource('messaging', 'missing', true).effective,
      'demo',
    )
  })
})

describe('admin privacy (service logic)', () => {
  test('admin non-participant has zero access, like anyone', () => {
    assert.equal(canReadConversation('admin', false), false)
    assert.equal(canReadConversation('teacher', false), false)
    assert.equal(canReadConversation('student', false), false)
    assert.equal(canReadConversation(null, false), false)
  })

  test('admin participant reads own conversation only', () => {
    assert.equal(canReadConversation('admin', true), true)
    assert.equal(canReadConversation('student', true), true)
  })

  test('inbox query is the own-participations RPC, no admin parameter', async () => {
    const { client, rpcCalls } = mockClient({
      rpcResult: { data: [], error: null },
    })
    await listMyConversations({}, client)
    assert.deepEqual(rpcCalls, [
      {
        fn: 'list_my_conversations',
        args: { p_query: null, p_archived: false, p_limit: 30, p_offset: 0 },
      },
    ])
  })

  test('unread badge RPC counts own participations only', async () => {
    const { client, rpcCalls } = mockClient({
      rpcResult: { data: 4, error: null },
    })
    const result = await getMyUnreadMessageCount(client)
    assert.equal(result.data, 4)
    assert.equal(rpcCalls[0].fn, 'my_unread_message_count')
  })
})

describe('direct conversation (uniqueness, preference/block refusals)', () => {
  test('args carry only the recipient (pair key is server-side)', () => {
    assert.deepEqual(buildDirectConversationArgs(OTHER), {
      p_recipient_id: OTHER,
    })
  })

  test('create returns conversation id + created flag', async () => {
    const { client, rpcCalls } = mockClient({
      rpcResult: {
        data: [{ conversation_id: CONV, created: true }],
        error: null,
      },
    })
    const result = await createOrGetDirectConversation(OTHER, client)
    assert.deepEqual(result.data, { conversationId: CONV, created: true })
    assert.equal(rpcCalls[0].fn, 'create_or_get_direct_conversation')
  })

  test('reuse returns created=false (no duplicate)', async () => {
    const { client } = mockClient({
      rpcResult: {
        data: [{ conversation_id: CONV, created: false }],
        error: null,
      },
    })
    const result = await createOrGetDirectConversation(OTHER, client)
    assert.deepEqual(result.data, { conversationId: CONV, created: false })
  })

  test('preference / block / hidden / self refusals map to codes', async () => {
    for (const code of [
      'privacy_closed',
      'blocked',
      'recipient_unavailable',
      'self',
    ] as const) {
      const { client } = mockClient({
        rpcResult: {
          data: null,
          error: { message: `messaging_refused: ${code}` },
        },
      })
      const result = await createOrGetDirectConversation(OTHER, client)
      assert.equal(mapMessagingError(result.error), code)
    }
  })

  test('mapMessagingError ignores unrelated errors', () => {
    assert.equal(mapMessagingError('network down'), null)
    assert.equal(mapMessagingError(null), null)
    assert.equal(
      mapMessagingError('already_reported: an open report already exists'),
      'already_reported',
    )
    assert.equal(
      mapMessagingError('messaging_refused: rate_limited'),
      'rate_limited',
    )
  })
})

describe('group conversation payloads and management RPCs', () => {
  test('group args trim title, dedupe invitees, keep community link', () => {
    assert.deepEqual(
      buildGroupConversationArgs({
        title: '  Révision  ',
        participantIds: [OTHER, OTHER, THIRD],
        communityGroupId: CONV,
      }),
      {
        p_title: 'Révision',
        p_participant_ids: [OTHER, THIRD],
        p_community_group_id: CONV,
      },
    )
    assert.equal(
      buildGroupConversationArgs({ title: 'G', participantIds: [OTHER, THIRD] })
        .p_community_group_id,
      null,
    )
  })

  test('invalid group title refused before any RPC', async () => {
    const { client, rpcCalls } = mockClient()
    const result = await createGroupConversation(
      { title: 'x', participantIds: [OTHER, THIRD] },
      client,
    )
    assert.equal(mapMessagingError(result.error), 'invalid_title')
    assert.equal(rpcCalls.length, 0)
    assert.deepEqual(validateGroupTitle('  '), ['invalid_title'])
    assert.deepEqual(validateGroupTitle('Groupe'), [])
  })

  test('add/remove/leave/role/rename hit their RPCs with exact args', async () => {
    const { client, rpcCalls } = mockClient({
      rpcResult: { data: 1, error: null },
    })
    await addConversationParticipants(CONV, [OTHER, OTHER], client)
    await removeConversationParticipant(CONV, OTHER, client)
    await leaveConversation(CONV, client)
    await setConversationParticipantRole(CONV, OTHER, 'admin', client)
    await renameGroupConversation(CONV, ' Nouveau nom ', client)
    assert.deepEqual(rpcCalls, [
      {
        fn: 'add_conversation_participants',
        args: { p_conversation_id: CONV, p_user_ids: [OTHER] },
      },
      {
        fn: 'remove_conversation_participant',
        args: { p_conversation_id: CONV, p_user_id: OTHER },
      },
      { fn: 'leave_conversation', args: { p_conversation_id: CONV } },
      {
        fn: 'set_conversation_participant_role',
        args: {
          p_conversation_id: CONV,
          p_user_id: OTHER,
          p_role: 'admin',
        },
      },
      {
        fn: 'rename_group_conversation',
        args: { p_conversation_id: CONV, p_title: 'Nouveau nom' },
      },
    ])
  })

  test('last-admin and not-admin refusals propagate', async () => {
    for (const code of ['last_admin', 'not_conversation_admin'] as const) {
      const { client } = mockClient({
        rpcResult: {
          data: null,
          error: { message: `messaging_refused: ${code}` },
        },
      })
      const result = await leaveConversation(CONV, client)
      assert.equal(mapMessagingError(result.error), code)
    }
  })
})

describe('participant-only query filters', () => {
  test('participants query filters by conversation', async () => {
    const { client, calls } = mockClient({
      results: { conversation_participants: { data: [], error: null } },
    })
    await listConversationParticipants(CONV, client)
    assert.ok(
      calls.some(
        (call) =>
          call.table === 'conversation_participants' &&
          call.op === 'eq' &&
          call.args[0] === 'conversation_id' &&
          call.args[1] === CONV,
      ),
    )
  })

  test('attachments query filters by conversation', async () => {
    const { client, calls } = mockClient({
      results: { message_attachments: { data: [], error: null } },
    })
    await listMessageAttachments(CONV, client)
    assert.ok(
      calls.some(
        (call) =>
          call.table === 'message_attachments' &&
          call.op === 'eq' &&
          call.args[0] === 'conversation_id',
      ),
    )
  })

  test('reactions query filters by message ids', async () => {
    const { client, calls } = mockClient({
      results: { message_reactions: { data: [], error: null } },
    })
    await listMessageReactions([MSG, MSG], client)
    assert.ok(
      calls.some(
        (call) =>
          call.table === 'message_reactions' &&
          call.op === 'in' &&
          call.args[0] === 'message_id' &&
          (call.args[1] as string[]).length === 1,
      ),
    )
  })

  test('messages RPC carries cursor pagination', async () => {
    const { client, rpcCalls } = mockClient({
      rpcResult: { data: [], error: null },
    })
    await listConversationMessages(
      CONV,
      { createdAt: '2026-12-14T10:00:00Z', id: MSG },
      10,
      client,
    )
    assert.deepEqual(rpcCalls[0], {
      fn: 'list_conversation_messages',
      args: {
        p_conversation_id: CONV,
        p_before_created_at: '2026-12-14T10:00:00Z',
        p_before_id: MSG,
        p_limit: 10,
      },
    })
    assert.deepEqual(buildListMessagesArgs(CONV), {
      p_conversation_id: CONV,
      p_before_created_at: null,
      p_before_id: null,
      p_limit: 30,
    })
  })

  test('messages page is reversed to chronological order', async () => {
    const { client } = mockClient({
      rpcResult: {
        data: [{ id: 'newer' }, { id: 'older' }],
        error: null,
      },
    })
    const result = await listConversationMessages(CONV, null, 30, client)
    assert.deepEqual(
      result.data?.map((m) => m.id),
      ['older', 'newer'],
    )
  })

  test('search scope is own messages RPC; empty query never calls', async () => {
    const { client, rpcCalls } = mockClient({
      rpcResult: { data: [], error: null },
    })
    await searchMyMessages('  algorithme ', 10, 0, client)
    assert.deepEqual(rpcCalls[0], {
      fn: 'search_my_messages',
      args: { p_query: 'algorithme', p_limit: 10, p_offset: 0 },
    })
    assert.deepEqual(buildSearchMessagesArgs('x', 500, -3), {
      p_query: 'x',
      p_limit: 100,
      p_offset: 0,
    })
    const empty = await searchMyMessages('   ', 10, 0, client)
    assert.deepEqual(empty.data, [])
    assert.equal(rpcCalls.length, 1)
  })

  test('inbox search args clamp limit/offset and null empty query', () => {
    assert.deepEqual(
      buildListConversationsArgs({ query: '  ', archived: true, limit: 500 }),
      { p_query: null, p_archived: true, p_limit: 100, p_offset: 0 },
    )
  })
})

describe('send / edit / delete own message', () => {
  test('send args trim body and carry reply/attachment flags', () => {
    assert.deepEqual(
      buildSendMessageArgs({
        conversationId: CONV,
        body: '  Bonjour  ',
        replyToId: MSG,
      }),
      {
        p_conversation_id: CONV,
        p_body: 'Bonjour',
        p_reply_to_id: MSG,
        p_has_attachment: false,
      },
    )
  })

  test('empty body without attachment refused before RPC', async () => {
    const { client, rpcCalls } = mockClient()
    const result = await sendMessage(
      { conversationId: CONV, body: '   ' },
      client,
    )
    assert.equal(mapMessagingError(result.error), 'invalid_body')
    assert.equal(rpcCalls.length, 0)
    assert.deepEqual(validateMessageBody('x'.repeat(501)), ['invalid_body'])
    assert.deepEqual(validateMessageBody('ok'), [])
  })

  test('edit window: own, alive, 15 minutes', () => {
    const base = {
      sender_id: ME,
      body: 'hi',
      deleted_at: null,
      moderation_removed_at: null,
      created_at: '2026-12-14T10:00:00.000Z',
    }
    assert.equal(canEditMessage(base, ME, '2026-12-14T10:14:00.000Z'), true)
    assert.equal(canEditMessage(base, ME, '2026-12-14T10:16:00.000Z'), false)
    assert.equal(canEditMessage(base, OTHER, '2026-12-14T10:01:00.000Z'), false)
    assert.equal(
      canEditMessage(
        { ...base, deleted_at: '2026-12-14T10:02:00.000Z' },
        ME,
        '2026-12-14T10:03:00.000Z',
      ),
      false,
    )
  })

  test('delete/report eligibility and display states', () => {
    const alive = {
      sender_id: ME,
      body: 'hi',
      deleted_at: null,
      moderation_removed_at: null,
      created_at: '2026-12-14T10:00:00.000Z',
    }
    assert.equal(canDeleteMessage(alive, ME), true)
    assert.equal(canDeleteMessage(alive, OTHER), false)
    assert.equal(canReportMessage(alive, OTHER), true)
    assert.equal(canReportMessage(alive, ME), false)
    assert.equal(messageDisplayState(alive), 'visible')
    assert.equal(
      messageDisplayState({ ...alive, deleted_at: '2026-12-14T10:02:00Z' }),
      'deleted',
    )
    assert.equal(
      messageDisplayState({
        ...alive,
        deleted_at: '2026-12-14T10:02:00Z',
        moderation_removed_at: '2026-12-14T10:03:00Z',
      }),
      'moderation_removed',
    )
  })

  test('edit/delete RPCs; delete removes attachment objects', async () => {
    const { client, rpcCalls, storageCalls } = mockClient({
      results: {
        message_attachments: {
          data: [{ storage_path: `${CONV}/${MSG}/file.pdf` }],
          error: null,
        },
      },
      rpcResult: { data: null, error: null },
    })
    await editMessage(MSG, ' corrigé ', client)
    await deleteMessage(MSG, client)
    assert.deepEqual(rpcCalls, [
      { fn: 'edit_message', args: { p_message_id: MSG, p_body: 'corrigé' } },
      { fn: 'delete_message', args: { p_message_id: MSG } },
    ])
    assert.ok(
      storageCalls.some(
        (call) =>
          call.op === 'from' && call.args[0] === 'message-attachments',
      ),
    )
    assert.ok(storageCalls.some((call) => call.op === 'remove'))
  })

  test('not-author / edit-window refusals propagate', async () => {
    for (const code of ['not_author', 'edit_window_expired'] as const) {
      const { client } = mockClient({
        rpcResult: {
          data: null,
          error: { message: `messaging_refused: ${code}` },
        },
      })
      const result = await editMessage(MSG, 'x', client)
      assert.equal(mapMessagingError(result.error), code)
    }
  })
})

describe('read / mute / archive own participant state', () => {
  test('state args only touch own participant fields', () => {
    assert.deepEqual(
      buildConversationStateArgs(CONV, { muted: true }),
      {
        p_conversation_id: CONV,
        p_muted: true,
        p_archived: null,
        p_manual_unread: null,
      },
    )
    assert.deepEqual(
      buildConversationStateArgs(CONV, { archived: true, manualUnread: true }),
      {
        p_conversation_id: CONV,
        p_muted: null,
        p_archived: true,
        p_manual_unread: true,
      },
    )
  })

  test('mark read + state RPCs', async () => {
    const { client, rpcCalls } = mockClient({
      rpcResult: { data: 2, error: null },
    })
    const marked = await markConversationRead(CONV, MSG, client)
    assert.equal(marked.data, 2)
    await setConversationState(CONV, { manualUnread: true }, client)
    assert.deepEqual(rpcCalls, [
      {
        fn: 'mark_conversation_read',
        args: { p_conversation_id: CONV, p_up_to_message_id: MSG },
      },
      {
        fn: 'set_conversation_state',
        args: {
          p_conversation_id: CONV,
          p_muted: null,
          p_archived: null,
          p_manual_unread: true,
        },
      },
    ])
  })

  test('total unread excludes archived rows', () => {
    assert.equal(
      totalUnreadFromRows([
        { unread_count: 3, my_archived_at: null },
        { unread_count: 5, my_archived_at: '2026-12-14T10:00:00Z' },
        { unread_count: 1, my_archived_at: null },
      ]),
      4,
    )
  })

  test('reaction upsert/delete are own-row scoped', async () => {
    const { client, calls } = mockClient({
      results: { message_reactions: { data: [], error: null } },
    })
    await setMessageReaction(MSG, ME, 'like', client)
    await removeMessageReaction(MSG, ME, client)
    assert.ok(
      calls.some(
        (call) =>
          call.op === 'upsert' &&
          (call.args[0] as { user_id: string }).user_id === ME,
      ),
    )
    assert.ok(
      calls.some(
        (call) =>
          call.op === 'eq' && call.args[0] === 'user_id' && call.args[1] === ME,
      ),
    )
  })
})

describe('report snapshot (client sends no content)', () => {
  test('report args: target/category/reason only, no snapshot fields', () => {
    const args = buildReportMessageArgs({
      messageId: MSG,
      category: 'harassment',
      reason: '  insultes répétées ',
    })
    assert.deepEqual(args, {
      p_target_type: 'message',
      p_target_id: MSG,
      p_category: 'harassment',
      p_reason: 'insultes répétées',
    })
    assert.ok(!('snapshot_body' in args))
    assert.ok(!('body' in args))
    assert.ok(!('p_conversation_id' in args))
  })

  test('reportMessage calls report_content; own/duplicate map', async () => {
    const { client, rpcCalls } = mockClient({
      rpcResult: { data: 'report-id', error: null },
    })
    const result = await reportMessage(
      { messageId: MSG, category: 'spam', reason: 'spam répété' },
      client,
    )
    assert.equal(result.data, 'report-id')
    assert.equal(rpcCalls[0].fn, 'report_content')

    const refused = mockClient({
      rpcResult: {
        data: null,
        error: { message: 'messaging_refused: own_message' },
      },
    })
    const own = await reportMessage(
      { messageId: MSG, category: 'spam', reason: 'spam répété' },
      refused.client,
    )
    assert.equal(mapMessagingError(own.error), 'own_message')
  })
})

describe('attachments (path, upload, signed URL)', () => {
  test('storage path is conversation/message/unique.ext', () => {
    assert.equal(
      messageAttachmentStoragePath(CONV, MSG, 'application/pdf', 'abc-123'),
      `${CONV}/${MSG}/abc-123.pdf`,
    )
    assert.equal(
      messageAttachmentStoragePath(CONV, MSG, 'image/jpeg', '../evil'),
      `${CONV}/${MSG}/evil.jpg`,
    )
  })

  test('file validation mirrors bucket rules', () => {
    assert.deepEqual(
      validateAttachmentFile({ name: 'a.pdf', type: 'application/pdf', size: 10 }),
      [],
    )
    assert.ok(
      validateAttachmentFile({ name: 'a.exe', type: 'application/x-msdownload', size: 10 })
        .length > 0,
    )
    assert.ok(
      validateAttachmentFile({
        name: 'a.pdf',
        type: 'application/pdf',
        size: 11 * 1024 * 1024,
      }).length > 0,
    )
  })

  test('upload registers metadata with exact payload', async () => {
    const { client, calls, storageCalls } = mockClient({
      results: {
        message_attachments: {
          data: { id: 'att-1', storage_path: 'x' },
          error: null,
        },
      },
    })
    const result = await uploadMessageAttachment(
      {
        conversationId: CONV,
        messageId: MSG,
        userId: ME,
        file: { name: 'cours.pdf', type: 'application/pdf', size: 123 },
      },
      new Blob(['x']),
      client,
    )
    assert.equal(result.error, null)
    const insert = calls.find((call) => call.op === 'insert')
    const payload = insert?.args[0] as Record<string, unknown>
    assert.equal(payload.message_id, MSG)
    assert.equal(payload.conversation_id, CONV)
    assert.equal(payload.created_by, ME)
    assert.match(
      payload.storage_path as string,
      new RegExp(`^${CONV}/${MSG}/.+\\.pdf$`),
    )
    assert.ok(storageCalls.some((call) => call.op === 'upload'))
    assert.deepEqual(
      buildMessageAttachmentPayload({
        messageId: MSG,
        conversationId: CONV,
        storagePath: 'p',
        fileName: 'f.pdf',
        fileSizeBytes: 1,
        mimeType: 'application/pdf',
        createdBy: ME,
      }).storage_path,
      'p',
    )
  })

  test('signed URLs use the private bucket and 15-minute TTL', async () => {
    const path = `${CONV}/${MSG}/file.pdf`
    const { client, storageCalls } = mockClient({
      signedUrls: [{ path, signedUrl: 'https://example.invalid/signed' }],
    })
    const result = await signMessageAttachmentPaths([path, path], client)
    assert.deepEqual(result.data, { [path]: 'https://example.invalid/signed' })
    const sign = storageCalls.find((call) => call.op === 'createSignedUrls')
    assert.deepEqual(sign?.args, [[path], 900])
    assert.ok(
      storageCalls.some(
        (call) => call.op === 'from' && call.args[0] === 'message-attachments',
      ),
    )
  })

  test('send with attachment cleans up the message on upload failure', async () => {
    const { client, rpcCalls } = mockClient({
      rpcResults: {
        send_message: { data: MSG, error: null },
        delete_message: { data: null, error: null },
      },
      results: { message_attachments: { data: [], error: null } },
      storageError: { message: 'storage refused' },
    })
    const result = await sendMessageWithAttachment(
      {
        conversationId: CONV,
        body: '',
        userId: ME,
        file: { name: 'a.pdf', type: 'application/pdf', size: 10 },
      },
      new Blob(['x']),
      client,
    )
    assert.equal(result.error, 'storage refused')
    assert.deepEqual(
      rpcCalls.map((call) => call.fn),
      ['send_message', 'delete_message'],
    )
  })
})

describe('titles, profiles, global search privacy', () => {
  test('direct title from public profile; hidden participant generic', () => {
    const profiles = new Map([[OTHER, profile(OTHER, 'Enseignante Réelle')]])
    assert.equal(
      conversationDisplayTitle(
        { type: 'direct', title: null, participant_ids: [ME, OTHER] },
        profiles,
        ME,
        'Membre de la faculté',
      ),
      'Enseignante Réelle',
    )
    assert.equal(
      conversationDisplayTitle(
        { type: 'direct', title: null, participant_ids: [ME, THIRD] },
        profiles,
        ME,
        'Membre de la faculté',
      ),
      'Membre de la faculté',
    )
    assert.equal(
      conversationDisplayTitle(
        { type: 'group', title: 'Révision', participant_ids: [ME, OTHER] },
        profiles,
        ME,
        'Membre de la faculté',
      ),
      'Révision',
    )
  })

  test('participant ids to resolve are deduped', () => {
    assert.deepEqual(
      participantIdsToResolve([
        { participant_ids: [ME, OTHER] },
        { participant_ids: [OTHER, THIRD] },
      ]),
      [ME, OTHER, THIRD],
    )
  })

  test('global search never indexes private messages', () => {
    // Structural pin: the global-search index has no conversation or
    // message collection at all (real mode adds only the RLS-gated
    // Community section), so a private body can never be indexed.
    const source = readFileSync(
      new URL('../demo/globalSearch.ts', import.meta.url),
      'utf8',
    )
    const dataInterface = source.slice(
      source.indexOf('export interface GlobalSearchData'),
      source.indexOf('export function normalizeSearchText'),
    )
    assert.ok(!/conversation|message/i.test(dataInterface))
    assert.match(source, /Private messages/)
  })
})

describe('realtime subscription + error propagation', () => {
  test('subscribes to messages/participants/notifications, unsubscribes', () => {
    const { client, channelCalls } = mockClient()
    const statuses: string[] = []
    let changes = 0
    const unsubscribe = subscribeToMessaging(
      ME,
      () => {
        changes += 1
      },
      (status) => statuses.push(status),
      client,
    )
    const tables = channelCalls
      .filter((call) => call.op === 'on')
      .map((call) => (call.args[1] as { table: string }).table)
    assert.deepEqual(tables, [
      'messages',
      'conversation_participants',
      'notifications',
    ])
    assert.deepEqual(statuses, ['subscribed'])
    unsubscribe()
    assert.ok(channelCalls.some((call) => call.op === 'removeChannel'))
    assert.equal(changes, 0)
  })

  test('backend errors propagate unchanged', async () => {
    const { client } = mockClient({
      rpcResult: { data: null, error: { message: 'backend exploded' } },
    })
    const result = await listMyConversations({}, client)
    assert.equal(result.error, 'backend exploded')
    assert.equal(result.data, null)
  })

  test('not configured without injected client in test env', async () => {
    const result = await listMyConversations({})
    assert.equal(result.error, 'not_configured')
  })
})
