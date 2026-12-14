/**
 * Lot H consolidation tests (node:test, mocked): real-search privacy,
 * notification preferences, favourites all target types, audit merge,
 * dashboard mapping, missing-schema detection (SQL 10–19 pending).
 */
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  buildFavouriteTitles,
  buildNotificationPreferencePayload,
  buildRealSubjectCards,
  favouriteTargetPath,
  isSearchableResource,
  mapAcademicSearch,
  mapDirectorySearch,
  mergeRealAuditRows,
  notificationTypeEnabled,
  recentPublishedAnnouncements,
  MANDATORY_NOTIFICATION_TYPES,
  NOTIFICATION_PREFERENCE_TYPES,
} from './consolidation.ts'
import {
  isMissingSchemaError,
  missingSchemaFile,
} from './schemaError.ts'
import { backendError } from './client.ts'
import {
  listMyNotificationPreferences,
  setMyNotificationPreference,
} from './notificationsService.ts'
import type { DbClient } from './client.ts'

const base = {
  created_at: '2026-12-14T00:00:00Z',
  updated_at: '2026-12-14T00:00:00Z',
}

function announcement(over: Record<string, unknown>) {
  return {
    id: 'a1', title_fr: 'Rentrée algorithme', title_ar: 'الدخول',
    body_fr: 'Corps', body_ar: 'نص', audience: 'all',
    department_id: null, level_id: null, group_id: null,
    is_published: true, published_at: '2026-12-14T00:00:00Z',
    created_by: null, ...base, ...over,
  } as never
}
function subject(over: Record<string, unknown>) {
  return {
    id: 's1', department_id: 'd1', level_id: null, semester: 1,
    academic_year: null, code: 'ALG101', name_fr: 'Algorithmique',
    name_ar: 'الخوارزميات', description_fr: null, description_ar: null,
    credits: null, is_active: true, created_by: null, ...base, ...over,
  } as never
}
function resource(over: Record<string, unknown>) {
  return {
    id: 'r1', subject_id: 's1', chapter_id: null, kind: 'cours',
    title_fr: 'Cours algorithme', title_ar: 'درس', description_fr: null,
    description_ar: null, storage_path: null, file_name: null,
    file_size_bytes: null, mime_type: null, external_url: null,
    status: 'published', published_by: null, published_at: null,
    correction_authorized_by: null, correction_authorized_at: null,
    created_by: null, ...base, ...over,
  } as never
}

describe('real global search privacy', () => {
  test('drafts, withdrawn, inactive and unauthorized corrections never leak', () => {
    const items = mapAcademicSearch(
      {
        announcements: [
          announcement({}),
          announcement({ id: 'a2', is_published: false }),
        ],
        subjects: [subject({}), subject({ id: 's2', is_active: false })],
        resources: [
          resource({}),
          resource({ id: 'r2', status: 'draft' }),
          resource({ id: 'r3', kind: 'correction' }),
          resource({
            id: 'r4', kind: 'correction',
            correction_authorized_at: '2026-12-14T00:00:00Z',
          }),
        ],
        documents: [
          {
            id: 'doc1', title_fr: 'Guide algorithme', title_ar: 'دليل',
            description_fr: null, description_ar: null, audience: 'all',
            department_id: null, level_id: null, group_id: null,
            storage_path: null, file_name: null, file_size_bytes: null,
            mime_type: null, status: 'withdrawn', published_by: null,
            published_at: null, created_by: null, ...base,
          } as never,
        ],
        exams: [
          {
            id: 'e1', subject_id: 's1', title_fr: 'Examen algorithme',
            title_ar: 'امتحان', session_label: null, academic_year: null,
            semester: 1, exam_date: null, source_note: null, version: 1,
            status: 'draft', withdrawn_reason: null, created_by: null,
            published_by: null, published_at: null, ...base,
          } as never,
        ],
      },
      'algo',
    )
    const ids = items.map((item) => item.id).sort()
    assert.deepEqual(ids, [
      'announcement:a1',
      'resource:r1',
      'resource:r4',
      'subject:s1',
    ])
  })

  test('short query returns nothing; directory mapping carries no contact fields', () => {
    assert.deepEqual(
      mapAcademicSearch(
        { announcements: [announcement({})], subjects: [], resources: [], documents: [], exams: [] },
        'a',
      ),
      [],
    )
    const [item] = mapDirectorySearch([
      {
        id: 'u1', fullName: 'Test User', role: 'teacher', avatarPath: null,
        departmentId: null, departmentNameFr: 'Info', departmentNameAr: null,
        levelId: null, levelNameFr: null, levelNameAr: null, groupId: null,
        groupCode: null, groupNameFr: null, groupNameAr: null, title: null,
        officeRoom: null, contactAllowed: true, messageAllowed: true,
        isSelf: false, isDirectoryHidden: false,
      },
    ])
    assert.equal(item.path, '/profils/u1')
    assert.ok(!JSON.stringify(item).includes('@'))
  })

  test('isSearchableResource gates correction authorization', () => {
    assert.equal(isSearchableResource(resource({ kind: 'correction' })), false)
    assert.equal(
      isSearchableResource(
        resource({ kind: 'correction', correction_authorized_at: 'x' }),
      ),
      true,
    )
  })
})

describe('notification preferences', () => {
  test('mandatory types have no toggle and payload builder refuses them', () => {
    for (const type of MANDATORY_NOTIFICATION_TYPES) {
      assert.ok(!NOTIFICATION_PREFERENCE_TYPES.includes(type))
      assert.equal(buildNotificationPreferencePayload('u1', type, false), null)
      assert.equal(
        notificationTypeEnabled([{ user_id: 'u1', type, enabled: false }], type),
        true,
      )
    }
  })

  test('missing row = enabled; explicit false disables', () => {
    assert.equal(notificationTypeEnabled([], 'message_received'), true)
    assert.equal(
      notificationTypeEnabled(
        [{ user_id: 'u1', type: 'message_received', enabled: false }],
        'message_received',
      ),
      false,
    )
    assert.deepEqual(
      buildNotificationPreferencePayload('u1', 'club_event', false),
      { user_id: 'u1', type: 'club_event', enabled: false },
    )
  })

  test('service upserts own row and refuses mandatory without backend call', async () => {
    const calls: unknown[] = []
    const client = {
      from: (table: string) => ({
        upsert: (payload: unknown, opts: unknown) => {
          calls.push([table, payload, opts])
          return Promise.resolve({ data: null, error: null })
        },
        select: () => ({
          eq: () => Promise.resolve({ data: [], error: null }),
        }),
      }),
    } as unknown as DbClient
    const refused = await setMyNotificationPreference('u1', 'system', false, client)
    assert.equal(refused.error, 'mandatory_notification_type')
    assert.equal(calls.length, 0)
    const saved = await setMyNotificationPreference('u1', 'announcement', false, client)
    assert.equal(saved.error, null)
    assert.deepEqual(calls[0], [
      'notification_preferences',
      { user_id: 'u1', type: 'announcement', enabled: false },
      { onConflict: 'user_id,type' },
    ])
    const listed = await listMyNotificationPreferences('u1', client)
    assert.deepEqual(listed.data, [])
  })
})

describe('favourites all target types', () => {
  test('titles resolve for 6 types, unpublished excluded, paths deep-link', () => {
    const titles = buildFavouriteTitles({
      subjects: [subject({})],
      chapters: [
        {
          id: 'c1', subject_id: 's1', position: 1, title_fr: 'Chapitre 1',
          title_ar: 'فصل', description_fr: null, description_ar: null,
          is_active: true, created_by: null, ...base,
        } as never,
      ],
      resources: [resource({}), resource({ id: 'r9', status: 'draft' })],
      documents: [
        {
          id: 'doc1', title_fr: 'Doc', title_ar: 'وثيقة',
          description_fr: null, description_ar: null, audience: 'all',
          department_id: null, level_id: null, group_id: null,
          storage_path: null, file_name: null, file_size_bytes: null,
          mime_type: null, status: 'published', published_by: null,
          published_at: null, created_by: null, ...base,
        } as never,
      ],
      exams: [
        {
          id: 'e1', subject_id: 's1', title_fr: 'Examen', title_ar: 'امتحان',
          session_label: null, academic_year: null, semester: 1,
          exam_date: null, source_note: null, version: 1,
          status: 'published', withdrawn_reason: null, created_by: null,
          published_by: null, published_at: null, ...base,
        } as never,
      ],
      timetable: [
        {
          id: 't1', group_id: 'g1', subject_id: 's1', teacher_id: null,
          weekday: 1, start_time: '08:00:00', end_time: '10:00:00',
          room: null, entry_type: 'cours', semester: 1,
          academic_year: null, status: 'published', published_by: null,
          published_at: null, created_by: null, ...base,
        } as never,
      ],
      language: 'fr',
    })
    for (const key of [
      'subject:s1', 'chapter:c1', 'resource:r1', 'document:doc1',
      'exam_paper:e1', 'timetable_entry:t1',
    ]) {
      assert.ok(titles[key]?.title, key)
    }
    assert.equal(titles['resource:r9'], undefined)
    assert.equal(favouriteTargetPath('subject', 's1'), '/cours/s1')
    assert.equal(favouriteTargetPath('chapter', 'c1', 's1'), '/cours/s1')
    assert.equal(favouriteTargetPath('resource', 'r1', 's1'), '/cours/s1')
    assert.equal(favouriteTargetPath('document', 'doc1'), '/modules/documents')
    assert.equal(favouriteTargetPath('exam_paper', 'e1'), '/modules/exams')
    assert.equal(favouriteTargetPath('timetable_entry', 't1'), '/modules/timetable')
  })
})

describe('dashboard + audit mapping', () => {
  test('recent announcements published only, newest first', () => {
    const rows = recentPublishedAnnouncements([
      announcement({ id: 'old', published_at: '2026-01-01T00:00:00Z' }),
      announcement({ id: 'draft', is_published: false, published_at: '2027-01-01T00:00:00Z' }),
      announcement({ id: 'new', published_at: '2026-12-01T00:00:00Z' }),
    ] as never)
    assert.deepEqual(rows.map((r) => r.id), ['new', 'old'])
  })

  test('subject cards count published only', () => {
    const [card] = buildRealSubjectCards(
      [subject({})] as never,
      [
        resource({}),
        resource({ id: 'r2', kind: 'td' }),
        resource({ id: 'r3', kind: 'tp', status: 'draft' }),
        resource({ id: 'r4', kind: 'correction' }),
      ] as never,
      [],
    )
    assert.equal(card.courseCount, 1)
    assert.equal(card.tdCount, 1)
    assert.equal(card.tpCount, 0)
  })

  test('audit merge never carries reported content or grade metadata', () => {
    const rows = mergeRealAuditRows(
      [
        {
          id: 'm1', report_id: 'rep1', target_type: 'message',
          target_id: 'msg1', target_author_id: 'u2',
          target_author_name: 'Author', target_author_role: 'student',
          action: 'remove', actor_id: 'admin1', actor_name: 'Admin',
          actor_role: 'admin', reason: 'spam',
          created_at: '2026-12-14T01:00:00Z', total_count: 1,
        } as never,
      ],
      [
        {
          id: 'g1', assessment_id: 'as1', entry_id: null, student_id: 'u3',
          actor_id: 't1', action: 'published', from_status: 'approved',
          to_status: 'published', reason: null,
          metadata: { score: 19 }, created_at: '2026-12-14T02:00:00Z',
        } as never,
      ],
      {
        unknownActor: 'unknown',
        moderationTarget: () => 'Message signalé',
        gradeTarget: 'Évaluation',
      },
    )
    assert.equal(rows[0].source, 'grades')
    const serialized = JSON.stringify(rows)
    assert.ok(!serialized.includes('19'))
    assert.ok(!serialized.includes('msg1'))
    assert.ok(!serialized.includes('u3'))
  })
})

describe('missing-schema detection (SQL 10-19 pending)', () => {
  test('table schema-cache errors map to the exact SQL file', () => {
    assert.equal(
      missingSchemaFile(
        "Could not find the table 'public.academic_subjects' in the schema cache",
      ),
      '11_academic_content.sql',
    )
    assert.equal(
      missingSchemaFile('relation "public.community_posts" does not exist'),
      '14_community.sql',
    )
    assert.equal(
      missingSchemaFile(
        "Could not find the function public.search_directory(p_query) in the schema cache",
      ),
      '13_directory_privacy.sql',
    )
    assert.equal(
      missingSchemaFile(
        "Could not find the table 'public.notification_preferences' in the schema cache",
      ),
      '19_notification_preferences.sql',
    )
  })

  test('enum + unknown + non-schema errors', () => {
    assert.equal(
      missingSchemaFile('invalid input value for enum admin_permission: "publish_grades"'),
      '10_enum_extensions.sql',
    )
    assert.equal(
      missingSchemaFile("Could not find the table 'public.unknown_x' in the schema cache"),
      '',
    )
    assert.equal(missingSchemaFile('permission denied for table profiles'), null)
    assert.equal(missingSchemaFile('JWT expired'), null)
  })

  test('backendError normalizes, never raw PostgREST text', () => {
    const result = backendError(
      "Could not find the table 'public.messages' in the schema cache",
    )
    assert.equal(result.error, 'missing_schema:15_messaging.sql')
    assert.ok(isMissingSchemaError(result.error))
    assert.equal(backendError('some other failure').error, 'some other failure')
  })
})
