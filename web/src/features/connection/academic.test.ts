/**
 * Lot A unit tests (node:test, mocked Supabase client incl. Storage).
 * Run: npm run test:connection (connection + academic suites).
 *
 * Prove client-side logic — permission gates, validation mirrors,
 * correction-visibility rules, own-row filters, signed-URL/upload
 * calls, error propagation — without real credentials. RLS itself is
 * verified only against the real project (GUIDE-CUTOVER smoke tests).
 */
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { resolveModuleSource } from './cutoverCore.ts'
import {
  BUCKETS,
  addFavourite,
  canManageDocuments,
  canManageExamArchive,
  canManageSubjects,
  canManageTimetable,
  canWriteSubjectContent,
  createExamFile,
  createResource,
  documentStoragePath,
  examDownloadCounts,
  examStoragePath,
  isCorrectionResourceVisible,
  isExamCorrectionVisible,
  isFavourite,
  listMyFavourites,
  listMyTaughtSubjectIds,
  listResources,
  recordExamDownload,
  removeFavourite,
  resourceStoragePath,
  safeFileName,
  setExamCorrectionPublished,
  setResourceCorrectionAuthorization,
  signedUrl,
  uploadPdf,
  validateDocumentInput,
  validateExamPaperInput,
  validatePdfFile,
  validateResourceInput,
  validateSubjectInput,
  validateTimetableInput,
  type DocumentInput,
  type ExamPaperInput,
  type ResourceInput,
  type SubjectInput,
  type TimetableInput,
} from './academicService.ts'
import type { DbClient } from './client.ts'

/* ------------------------------------------------------------------ */
/* Mock Supabase client (tables + rpc + storage)                       */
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
  results: Record<
    string,
    { data: unknown; error: { message: string } | null }
  > = {},
  extras: {
    rpcResult?: { data: unknown; error: { message: string } | null }
    storageError?: { message: string } | null
  } = {},
) {
  const calls: RecordedCall[] = []
  const rpcCalls: { fn: string; args: unknown }[] = []
  const storageCalls: { bucket: string; op: string; args: unknown[] }[] = []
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
      return Promise.resolve(extras.rpcResult ?? { data: [], error: null })
    },
    functions: {
      invoke() {
        return Promise.resolve({ data: null, error: null })
      },
    },
    storage: {
      from(bucket: string) {
        return {
          upload(...args: unknown[]) {
            storageCalls.push({ bucket, op: 'upload', args })
            return Promise.resolve({
              data: { path: args[0] },
              error: extras.storageError ?? null,
            })
          },
          remove(...args: unknown[]) {
            storageCalls.push({ bucket, op: 'remove', args })
            return Promise.resolve({
              data: [],
              error: extras.storageError ?? null,
            })
          },
          createSignedUrl(...args: unknown[]) {
            storageCalls.push({ bucket, op: 'createSignedUrl', args })
            return Promise.resolve({
              data: extras.storageError
                ? null
                : { signedUrl: 'https://example.invalid/signed' },
              error: extras.storageError ?? null,
            })
          },
        }
      },
    },
  }
  return {
    client: client as unknown as DbClient,
    calls,
    rpcCalls,
    storageCalls,
  }
}

const validSubject: SubjectInput = {
  departmentId: 'dept-1',
  levelId: null,
  semester: 1,
  academicYear: '2026-2027',
  code: 'ALG1',
  nameFr: 'Algorithmique',
  nameAr: 'الخوارزميات',
  descriptionFr: null,
  descriptionAr: null,
  credits: 6,
  isActive: true,
}

const validResource: ResourceInput = {
  subjectId: 'subject-1',
  chapterId: null,
  kind: 'cours',
  titleFr: 'Chapitre 1',
  titleAr: 'الفصل 1',
  descriptionFr: null,
  descriptionAr: null,
  storagePath: 'subject-1/resource-1/cours.pdf',
  fileName: 'cours.pdf',
  fileSizeBytes: 1234,
  externalUrl: null,
  status: 'published',
}

const validDocument: DocumentInput = {
  titleFr: 'Calendrier',
  titleAr: 'الرزنامة',
  descriptionFr: null,
  descriptionAr: null,
  audience: 'student',
  departmentId: null,
  levelId: null,
  groupId: null,
  storagePath: 'doc-1/calendrier.pdf',
  fileName: 'calendrier.pdf',
  fileSizeBytes: 100,
  status: 'published',
}

const validExam: ExamPaperInput = {
  subjectId: 'subject-1',
  titleFr: 'Examen session principale',
  titleAr: 'امتحان الدورة الرئيسية',
  sessionLabel: 'Principale',
  academicYear: '2026-2027',
  semester: 1,
  examDate: '2027-01-10',
  sourceNote: null,
  version: 1,
  status: 'draft',
  withdrawnReason: null,
}

const validTimetable: TimetableInput = {
  groupId: 'group-1',
  subjectId: 'subject-1',
  teacherId: null,
  weekday: 1,
  startTime: '08:00',
  endTime: '10:00',
  room: 'A1',
  entryType: 'cours',
  semester: 1,
  academicYear: '2026-2027',
  status: 'published',
}

/* ------------------------------------------------------------------ */

describe('lot A cutover', () => {
  test('documents/resources/timetable/exams are declared supabase', () => {
    for (const module of [
      'documents',
      'resources',
      'timetable',
      'exams',
    ] as const) {
      assert.equal(
        resolveModuleSource(module, 'configured', false).effective,
        'supabase',
      )
      assert.equal(
        resolveModuleSource(module, 'missing', true).effective,
        'demo',
      )
      assert.equal(
        resolveModuleSource(module, 'missing', false).effective,
        'unavailable',
      )
    }
  })

  test('lot G cut over clubs/services (no module stays demo)', () => {
    // Community Lot D, messaging Lot E, productivity Lot F, campus
    // life Lot G: every module is now declared supabase.
    for (const module of ['clubs', 'services'] as const) {
      const source = resolveModuleSource(module, 'configured', false)
      assert.equal(source.effective, 'supabase')
      assert.equal(source.notYetConnected, false)
    }
  })
})

describe('permission gates', () => {
  test('admin permissions are specific, role alone is not enough', () => {
    assert.equal(canManageSubjects('admin', ['manage_academic_structure']), true)
    assert.equal(canManageSubjects('admin', ['manage_documents']), false)
    assert.equal(canManageDocuments('admin', ['manage_documents']), true)
    assert.equal(
      canManageDocuments('admin', ['manage_academic_structure']),
      true,
    )
    assert.equal(canManageExamArchive('admin', ['manage_documents']), false)
    assert.equal(
      canManageExamArchive('admin', ['manage_exam_archive']),
      true,
    )
    assert.equal(canManageTimetable('admin', ['manage_timetable']), true)
    assert.equal(canManageTimetable('teacher', ['manage_timetable']), false)
    assert.equal(canManageDocuments('student', ['manage_documents']), false)
    assert.equal(canManageDocuments(null, []), false)
  })

  test('teacher writes only own subjects; student never', () => {
    assert.equal(
      canWriteSubjectContent('teacher', [], ['s1'], 's1'),
      true,
    )
    assert.equal(
      canWriteSubjectContent('teacher', [], ['s1'], 's2'),
      false,
    )
    assert.equal(canWriteSubjectContent('student', [], ['s1'], 's1'), false)
    assert.equal(
      canWriteSubjectContent('admin', ['manage_documents'], [], 's2'),
      true,
    )
  })
})

describe('validation mirrors', () => {
  test('subject: bilingual names, code, year, semester, credits', () => {
    assert.deepEqual(validateSubjectInput(validSubject), [])
    assert.ok(
      validateSubjectInput({ ...validSubject, nameAr: 'x' }).includes(
        'nameAr',
      ),
    )
    assert.ok(
      validateSubjectInput({ ...validSubject, academicYear: '2026' }).includes(
        'academicYear',
      ),
    )
    assert.ok(
      validateSubjectInput({ ...validSubject, semester: 3 }).includes(
        'semester',
      ),
    )
    assert.ok(
      validateSubjectInput({ ...validSubject, credits: 0 }).includes(
        'credits',
      ),
    )
  })

  test('resource: file XOR url, published needs content, correction needs file', () => {
    assert.deepEqual(validateResourceInput(validResource), [])
    assert.ok(
      validateResourceInput({
        ...validResource,
        externalUrl: 'https://example.org/x',
      }).includes('fileXorUrl'),
    )
    assert.ok(
      validateResourceInput({
        ...validResource,
        storagePath: null,
        fileName: null,
        fileSizeBytes: null,
      }).includes('publishedNeedsContent'),
    )
    assert.ok(
      validateResourceInput({
        ...validResource,
        kind: 'correction',
        storagePath: null,
        externalUrl: 'https://example.org/corrige',
      }).includes('correctionNeedsFile'),
    )
    assert.ok(
      validateResourceInput({
        ...validResource,
        externalUrl: 'http://insecure.example',
        storagePath: null,
      }).includes('externalUrl'),
    )
  })

  test('document: published needs a file', () => {
    assert.deepEqual(validateDocumentInput(validDocument), [])
    assert.ok(
      validateDocumentInput({ ...validDocument, storagePath: null }).includes(
        'publishedNeedsFile',
      ),
    )
    assert.deepEqual(
      validateDocumentInput({
        ...validDocument,
        storagePath: null,
        status: 'draft',
      }),
      [],
    )
  })

  test('exam paper: withdrawn needs a reason', () => {
    assert.deepEqual(validateExamPaperInput(validExam), [])
    assert.ok(
      validateExamPaperInput({ ...validExam, status: 'withdrawn' }).includes(
        'withdrawnReason',
      ),
    )
    assert.deepEqual(
      validateExamPaperInput({
        ...validExam,
        status: 'withdrawn',
        withdrawnReason: 'Sujet remplacé',
      }),
      [],
    )
  })

  test('timetable: weekday range and time order', () => {
    assert.deepEqual(validateTimetableInput(validTimetable), [])
    assert.ok(
      validateTimetableInput({ ...validTimetable, weekday: 8 }).includes(
        'weekday',
      ),
    )
    assert.ok(
      validateTimetableInput({
        ...validTimetable,
        endTime: '08:00',
      }).includes('timeOrder'),
    )
  })

  test('pdf file: type and 10 Mo limit', () => {
    assert.deepEqual(
      validatePdfFile({ name: 'a.pdf', size: 100, type: 'application/pdf' }),
      [],
    )
    assert.ok(
      validatePdfFile({ name: 'a.exe', size: 100, type: 'x' }).includes(
        'fileType',
      ),
    )
    assert.ok(
      validatePdfFile({
        name: 'a.pdf',
        size: 10485761,
        type: 'application/pdf',
      }).includes('fileSize'),
    )
  })
})

describe('correction visibility matrix', () => {
  const base = {
    kind: 'correction' as const,
    status: 'published' as const,
    correction_authorized_at: '2026-12-14T00:00:00Z',
    storage_path: 's/r/corrige.pdf',
  }
  test('resource correction: published + authorized + file only', () => {
    assert.equal(isCorrectionResourceVisible(base), true)
    assert.equal(
      isCorrectionResourceVisible({ ...base, status: 'draft' }),
      false,
    )
    assert.equal(
      isCorrectionResourceVisible({
        ...base,
        correction_authorized_at: null,
      }),
      false,
    )
    assert.equal(
      isCorrectionResourceVisible({ ...base, storage_path: null }),
      false,
    )
    assert.equal(
      isCorrectionResourceVisible({
        ...base,
        kind: 'cours',
        correction_authorized_at: null,
      }),
      true,
    )
  })

  test('exam correction: paper published + file published + authorized', () => {
    const file = {
      kind: 'correction' as const,
      is_published: true,
      correction_authorized_at: '2026-12-14T00:00:00Z',
    }
    assert.equal(isExamCorrectionVisible({ status: 'published' }, file), true)
    assert.equal(isExamCorrectionVisible({ status: 'draft' }, file), false)
    assert.equal(
      isExamCorrectionVisible(
        { status: 'published' },
        { ...file, is_published: false },
      ),
      false,
    )
    assert.equal(
      isExamCorrectionVisible(
        { status: 'published' },
        { ...file, correction_authorized_at: null },
      ),
      false,
    )
    assert.equal(
      isExamCorrectionVisible(
        { status: 'withdrawn' },
        { ...file, kind: 'paper' },
      ),
      false,
    )
  })
})

describe('storage paths and signed urls', () => {
  test('path conventions match SQL 11', () => {
    assert.equal(
      resourceStoragePath('sub', 'res', 'Cours été.pdf'),
      'sub/res/Cours-ete.pdf',
    )
    assert.equal(documentStoragePath('doc', 'a b.pdf'), 'doc/a-b.pdf')
    assert.equal(
      examStoragePath('paper', 'correction', 'corrige.pdf'),
      'paper/correction/corrige.pdf',
    )
    assert.equal(safeFileName('sans-extension'), 'sans-extension.pdf')
  })

  test('upload + signed url go through the private bucket', async () => {
    const { client, storageCalls } = mockClient()
    const blob = new Blob(['%PDF'], { type: 'application/pdf' })
    const upload = await uploadPdf(
      BUCKETS.resources,
      's/r/a.pdf',
      blob,
      client,
    )
    assert.equal(upload.error, null)
    assert.equal(storageCalls[0].bucket, 'course-resources')
    assert.equal(storageCalls[0].op, 'upload')
    const url = await signedUrl(BUCKETS.exams, 'p/paper/a.pdf', client)
    assert.equal(url.data, 'https://example.invalid/signed')
    assert.equal(storageCalls[1].bucket, 'exam-papers')
    assert.equal(storageCalls[1].args[1], 900)
  })

  test('storage errors propagate', async () => {
    const { client } = mockClient(
      {},
      { storageError: { message: 'row-level security' } },
    )
    const url = await signedUrl(BUCKETS.documents, 'd/a.pdf', client)
    assert.equal(url.data, null)
    assert.match(url.error ?? '', /row-level security/)
  })
})

describe('services: payloads, own-row filters, errors', () => {
  test('createResource sends payload + client id, validation blocks bad input', async () => {
    const { client, calls } = mockClient({
      academic_resources: { data: { id: 'r1' }, error: null },
    })
    const result = await createResource(validResource, 'r1', client)
    assert.equal(result.error, null)
    const insert = calls.find((call) => call.op === 'insert')
    const payload = insert?.args[0] as Record<string, unknown>
    assert.equal(payload.id, 'r1')
    assert.equal(payload.mime_type, 'application/pdf')
    assert.equal(payload.status, 'published')

    const bad = await createResource(
      { ...validResource, titleFr: 'x' },
      undefined,
      client,
    )
    assert.match(bad.error ?? '', /validation:titleFr/)
  })

  test('listResources filters by subject and kind', async () => {
    const { client, calls } = mockClient()
    await listResources({ subjectId: 's1', kind: 'td' }, client)
    const eqs = calls.filter((call) => call.op === 'eq')
    assert.deepEqual(
      eqs.map((call) => call.args),
      [
        ['subject_id', 's1'],
        ['kind', 'td'],
      ],
    )
  })

  test('correction authorization payload stamps admin + publishes', async () => {
    const { client, calls } = mockClient({
      academic_resources: { data: { id: 'r1' }, error: null },
    })
    await setResourceCorrectionAuthorization(
      'r1',
      true,
      'admin-1',
      '2026-12-14T00:00:00Z',
      client,
    )
    const update = calls.find((call) => call.op === 'update')
    assert.deepEqual(update?.args[0], {
      correction_authorized_at: '2026-12-14T00:00:00Z',
      correction_authorized_by: 'admin-1',
      status: 'published',
    })
  })

  test('exam file creation always starts unpublished', async () => {
    const { client, calls } = mockClient({
      exam_files: { data: { id: 'f1' }, error: null },
    })
    await createExamFile(
      {
        examPaperId: 'p1',
        kind: 'correction',
        storagePath: 'p1/correction/c.pdf',
        fileName: 'c.pdf',
        fileSizeBytes: 10,
      },
      client,
    )
    const insert = calls.find((call) => call.op === 'insert')
    assert.equal(
      (insert?.args[0] as Record<string, unknown> | undefined)?.is_published,
      false,
    )
  })

  test('exam correction publish payload stamps authorization', async () => {
    const { client, calls } = mockClient({
      exam_files: { data: { id: 'f1' }, error: null },
    })
    await setExamCorrectionPublished(
      'f1',
      true,
      'admin-1',
      '2026-12-14T00:00:00Z',
      client,
    )
    const update = calls.find((call) => call.op === 'update')
    assert.deepEqual(update?.args[0], {
      is_published: true,
      correction_authorized_at: '2026-12-14T00:00:00Z',
      correction_authorized_by: 'admin-1',
    })
  })

  test('downloads: own-row insert, aggregate RPC only', async () => {
    const { client, calls, rpcCalls } = mockClient(
      {},
      {
        rpcResult: {
          data: [{ exam_file_id: 'f1', downloads: 3 }],
          error: null,
        },
      },
    )
    await recordExamDownload('user-1', 'f1', client)
    const insert = calls.find(
      (call) => call.table === 'exam_downloads' && call.op === 'insert',
    )
    assert.deepEqual(insert?.args[0], {
      user_id: 'user-1',
      exam_file_id: 'f1',
    })
    const counts = await examDownloadCounts(client)
    assert.deepEqual(counts.data, [{ exam_file_id: 'f1', downloads: 3 }])
    assert.equal(rpcCalls[0].fn, 'exam_download_counts')
  })

  test('favourites: every operation filters own user_id', async () => {
    const { client, calls } = mockClient({
      favourites: { data: { id: 'fav1' }, error: null },
    })
    await listMyFavourites('user-1', client)
    await addFavourite('user-1', 'resource', 'r1', client)
    await removeFavourite('user-1', 'resource', 'r1', client)
    const eqs = calls.filter((call) => call.op === 'eq')
    assert.ok(
      eqs.some(
        (call) => call.args[0] === 'user_id' && call.args[1] === 'user-1',
      ),
    )
    const insert = calls.find((call) => call.op === 'insert')
    assert.deepEqual(insert?.args[0], {
      user_id: 'user-1',
      target_type: 'resource',
      target_id: 'r1',
    })
    assert.equal(
      isFavourite(
        [
          {
            id: 'fav1',
            user_id: 'user-1',
            target_type: 'resource',
            target_id: 'r1',
            created_at: '',
          },
        ],
        'resource',
        'r1',
      ),
      true,
    )
  })

  test('taught subjects query is own-row only', async () => {
    const { client, calls } = mockClient({
      teacher_subjects: {
        data: [{ teacher_id: 't1', subject_id: 's1' }],
        error: null,
      },
    })
    const result = await listMyTaughtSubjectIds('t1', client)
    assert.deepEqual(result.data, ['s1'])
    const eq = calls.find((call) => call.op === 'eq')
    assert.deepEqual(eq?.args, ['teacher_id', 't1'])
  })

  test('backend errors propagate, never fake success', async () => {
    const { client } = mockClient({
      academic_resources: {
        data: null,
        error: { message: 'permission denied' },
      },
    })
    const result = await listResources({}, client)
    assert.equal(result.data, null)
    assert.match(result.error ?? '', /permission denied/)
  })
})
