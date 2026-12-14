import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import { ConfirmDialog } from '../../components/demo/ConfirmDialog'
import {
  CheckboxField,
  SelectField,
  TextareaField,
} from '../../components/demo/Fields'
import { useAuth } from '../auth'
import { useDemoCopy } from '../demo/useDemoCopy'
import { formatDate } from '../demo/utils'
import type {
  AcademicResource,
  AcademicSubject,
  AdministrativeDocument,
  AnnouncementAudience,
  ContentStatus,
  ExamFile,
  ExamPaper,
  Favourite,
  FavouriteTargetType,
  ResourceKind,
  SubjectChapter,
  TimetableEntry,
  TimetableEntryType,
} from '../../types/database'
import { academicCopy, type AcademicCopy } from './academicCopy'
import { connectionCopy } from './copy'
import {
  BUCKETS,
  addFavourite,
  assignTeacherSubject,
  canManageDocuments,
  canManageExamArchive,
  canManageSubjects,
  canManageTimetable,
  canWriteSubjectContent,
  createChapter,
  createDocument,
  createExamFile,
  createExamPaper,
  createResource,
  createSubject,
  createTimetableEntry,
  deleteChapter,
  deleteDocument,
  deleteExamFile,
  deleteExamPaper,
  deleteResource,
  deleteSubject,
  deleteTimetableEntry,
  documentStoragePath,
  examDownloadCounts,
  examStoragePath,
  isCorrectionResourceVisible,
  isExamCorrectionVisible,
  isFavourite,
  listChapters,
  listDocuments,
  listExamFiles,
  listExamPapers,
  listMyFavourites,
  listMyTaughtSubjectIds,
  listResources,
  listSubjects,
  listTimetableEntries,
  recordExamDownload,
  removeFavourite,
  removeObject,
  resourceStoragePath,
  setExamCorrectionPublished,
  setResourceCorrectionAuthorization,
  signedUrl,
  unassignTeacherSubject,
  updateChapter,
  updateDocument,
  updateExamPaper,
  updateResource,
  updateSubject,
  updateTimetableEntry,
  uploadPdf,
  validateChapterInput,
  validateDocumentInput,
  validateExamPaperInput,
  validatePdfFile,
  validateResourceInput,
  validateSubjectInput,
  validateTimetableInput,
  type ChapterInput,
  type DocumentInput,
  type ExamPaperInput,
  type ResourceInput,
  type SubjectInput,
  type TimetableInput,
} from './academicService'
import {
  listAcademicStructure,
  type AcademicStructure,
} from './structureService'
import { TeacherPicker } from './RealDirectory'
import {
  buildFavouriteTitles,
  favouriteTargetPath,
} from './consolidation'
import { consolidationCopy } from './consolidationCopy'

/**
 * Real (cut-over) academic content, Lot A. Lists are whatever RLS
 * returns for the signed-in account; write controls mirror the SQL
 * permission gates. Anonymous visitors get an honest login state.
 */

function useRealContext() {
  const { session, profile, role, adminPermissions } = useAuth()
  const { language, copy: demoCopy } = useDemoCopy()
  return {
    session,
    userId: profile?.id ?? session?.user.id ?? null,
    role,
    adminPermissions,
    language,
    demoCopy,
    copy: academicCopy[language],
    base: connectionCopy[language],
  }
}

type Ctx = ReturnType<typeof useRealContext>

function LoginRequired({ ctx }: { ctx: Ctx }) {
  return (
    <Card className="p-6 text-center">
      <p className="text-sm leading-7 text-campus-navy/70">
        {ctx.base.loginRequired}
      </p>
      <Link
        to="/auth/login"
        className="mt-4 inline-flex rounded-xl bg-campus-navy px-4 py-2.5 text-sm font-semibold text-white"
      >
        {ctx.demoCopy.messages.login}
      </Link>
    </Card>
  )
}

function LoadState({
  ctx,
  loading,
  error,
  empty,
  emptyText,
  onRetry,
}: {
  ctx: Ctx
  loading: boolean
  error: boolean
  empty: boolean
  emptyText: string
  onRetry: () => void
}) {
  if (loading)
    return <p className="text-sm text-campus-navy/60">{ctx.base.loading}</p>
  if (error)
    return (
      <Card className="p-6 text-center">
        <p className="text-sm text-campus-navy/70">{ctx.base.loadError}</p>
        <Button className="mt-4" variant="outline" onClick={onRetry}>
          {ctx.base.retry}
        </Button>
      </Card>
    )
  if (empty)
    return (
      <Card className="p-6 text-center">
        <p className="text-sm leading-7 text-campus-navy/65">{emptyText}</p>
      </Card>
    )
  return null
}

function Notice({ children }: { children: string }) {
  return (
    <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
      {children}
    </p>
  )
}

function statusBadge(copy: AcademicCopy, status: ContentStatus) {
  return (
    <Badge tone={status === 'published' ? 'teal' : 'accent'}>
      {status === 'published'
        ? copy.published
        : status === 'withdrawn'
          ? copy.withdrawn
          : copy.draft}
    </Badge>
  )
}

function localized(
  language: string,
  fr: string | null,
  ar: string | null,
): string {
  return (language === 'ar' ? ar : fr) ?? fr ?? ar ?? ''
}

/** Favourites state + toggle shared by the academic lists. */
function useFavourites(ctx: Ctx) {
  const [favourites, setFavourites] = useState<Favourite[]>([])
  const [reloadKey, setReloadKey] = useState(0)
  const reload = () => setReloadKey((key) => key + 1)
  useEffect(() => {
    if (!ctx.userId) return
    void (async () => {
      const result = await listMyFavourites(ctx.userId as string)
      if (!result.error) setFavourites(result.data ?? [])
    })()
  }, [ctx.userId, reloadKey])
  const toggle = async (type: FavouriteTargetType, id: string) => {
    if (!ctx.userId) return
    const result = isFavourite(favourites, type, id)
      ? await removeFavourite(ctx.userId, type, id)
      : await addFavourite(ctx.userId, type, id)
    if (!result.error) reload()
  }
  const button = (type: FavouriteTargetType, id: string) => (
    <Button
      size="sm"
      variant="outline"
      onClick={() => void toggle(type, id)}
    >
      {isFavourite(favourites, type, id)
        ? ctx.copy.unfavourite
        : ctx.copy.favourite}
    </Button>
  )
  return { favourites, reload, toggle, button }
}

async function openSigned(bucket: string, path: string): Promise<boolean> {
  const result = await signedUrl(bucket, path)
  if (result.error || !result.data) return false
  window.open(result.data, '_blank', 'noopener')
  return true
}

function PdfField({
  copy,
  current,
  onChange,
}: {
  copy: AcademicCopy
  current: string | null
  onChange: (file: File | null) => void
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-semibold text-campus-navy">
        {copy.pdfFile}
      </label>
      <input
        type="file"
        accept="application/pdf"
        className="w-full rounded-xl border border-campus-navy/15 bg-campus-white px-3.5 py-2.5 text-sm text-campus-navy shadow-sm"
        onChange={(event) => onChange(event.target.files?.[0] ?? null)}
      />
      {current ? (
        <p className="text-xs text-campus-navy/50">
          {copy.currentFile} : {current}
        </p>
      ) : null}
    </div>
  )
}

function useStructure(ctx: Ctx) {
  const [structure, setStructure] = useState<AcademicStructure | null>(null)
  useEffect(() => {
    if (!ctx.session) return
    void listAcademicStructure().then((result) => {
      if (!result.error) setStructure(result.data)
    })
  }, [ctx.session])
  return structure
}

function useTaughtSubjects(ctx: Ctx) {
  const [taught, setTaught] = useState<string[]>([])
  useEffect(() => {
    if (!ctx.userId || ctx.role !== 'teacher') return
    void listMyTaughtSubjectIds(ctx.userId).then((result) => {
      if (!result.error) setTaught(result.data ?? [])
    })
  }, [ctx.userId, ctx.role])
  return taught
}

function semesterOptions(copy: AcademicCopy) {
  return [
    { value: '', label: copy.noSemester },
    { value: '1', label: 'S1' },
    { value: '2', label: 'S2' },
  ]
}

function statusOptions(copy: AcademicCopy, withWithdrawn = false) {
  const options: { value: string; label: string }[] = [
    { value: 'draft', label: copy.draft },
    { value: 'published', label: copy.published },
  ]
  if (withWithdrawn)
    options.push({ value: 'withdrawn', label: copy.withdrawn })
  return options
}

/* ------------------------------------------------------------------ */
/* Subjects overview (+ admin CRUD + teacher assignment)               */
/* ------------------------------------------------------------------ */

const emptySubject: SubjectInput = {
  departmentId: '',
  levelId: null,
  semester: null,
  academicYear: null,
  code: '',
  nameFr: '',
  nameAr: '',
  descriptionFr: null,
  descriptionAr: null,
  credits: null,
  isActive: true,
}

export function RealSubjects() {
  const ctx = useRealContext()
  const { copy } = ctx
  const structure = useStructure(ctx)
  const taught = useTaughtSubjects(ctx)
  const fav = useFavourites(ctx)
  const [items, setItems] = useState<AcademicSubject[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [search, setSearch] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<AcademicSubject | null>(null)
  const [input, setInput] = useState<SubjectInput>(emptySubject)
  const [formError, setFormError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<AcademicSubject | null>(null)
  const [assignFor, setAssignFor] = useState<AcademicSubject | null>(null)
  const [teacherId, setTeacherId] = useState('')
  const [responsible, setResponsible] = useState(false)
  const canManage = canManageSubjects(ctx.role, ctx.adminPermissions)

  const [reloadKey, setReloadKey] = useState(0)
  const reload = () => setReloadKey((key) => key + 1)
  useEffect(() => {
    if (!ctx.session) return
    void (async () => {
      const result = await listSubjects()
      setError(Boolean(result.error))
      setItems(result.data ?? [])
      setLoading(false)
    })()
  }, [ctx.session, reloadKey])

  if (!ctx.session) return <LoginRequired ctx={ctx} />

  const visible = items.filter(
    (item) =>
      (!departmentFilter || item.department_id === departmentFilter) &&
      `${item.code} ${item.name_fr} ${item.name_ar}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  )

  const save = async () => {
    if (validateSubjectInput(input).length > 0) {
      setFormError(copy.validation)
      return
    }
    const result = editing
      ? await updateSubject(editing.id, input)
      : await createSubject(input)
    if (result.error) {
      setFormError(ctx.base.saveError)
      return
    }
    setFormOpen(false)
    reload()
  }

  return (
    <div>
      {ctx.role === 'admin' && !canManage ? (
        <Notice>{copy.subjects.noPermission}</Notice>
      ) : null}
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1">
          <FormField
            label={copy.search}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="min-w-52">
          <SelectField
            label={copy.department}
            value={departmentFilter}
            options={[
              { value: '', label: copy.all },
              ...(structure?.departments ?? []).map((department) => ({
                value: department.id,
                label: localized(
                  ctx.language,
                  department.name_fr,
                  department.name_ar,
                ),
              })),
            ]}
            onChange={(event) => setDepartmentFilter(event.target.value)}
          />
        </div>
        {canManage && !formOpen ? (
          <Button
            onClick={() => {
              setEditing(null)
              setInput(emptySubject)
              setFormError(null)
              setFormOpen(true)
            }}
          >
            {copy.subjects.create}
          </Button>
        ) : null}
      </div>

      {canManage && formOpen ? (
        <Card className="mb-6 p-5">
          <h2 className="text-lg font-bold text-campus-navy">
            {editing ? copy.subjects.editTitle : copy.subjects.create}
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <SelectField
              label={copy.department}
              value={input.departmentId}
              options={[
                { value: '', label: copy.department },
                ...(structure?.departments ?? []).map((department) => ({
                  value: department.id,
                  label: localized(
                    ctx.language,
                    department.name_fr,
                    department.name_ar,
                  ),
                })),
              ]}
              onChange={(event) =>
                setInput({ ...input, departmentId: event.target.value })
              }
            />
            <SelectField
              label={copy.level}
              value={input.levelId ?? ''}
              options={[
                { value: '', label: copy.noSemester },
                ...(structure?.levels ?? []).map((level) => ({
                  value: level.id,
                  label: localized(ctx.language, level.name_fr, level.name_ar),
                })),
              ]}
              onChange={(event) =>
                setInput({ ...input, levelId: event.target.value || null })
              }
            />
            <FormField
              label={copy.subjects.code}
              value={input.code}
              onChange={(event) =>
                setInput({ ...input, code: event.target.value })
              }
            />
            <SelectField
              label={copy.semester}
              value={input.semester?.toString() ?? ''}
              options={semesterOptions(copy)}
              onChange={(event) =>
                setInput({
                  ...input,
                  semester: event.target.value
                    ? Number(event.target.value)
                    : null,
                })
              }
            />
            <FormField
              label={copy.nameFr}
              value={input.nameFr}
              onChange={(event) =>
                setInput({ ...input, nameFr: event.target.value })
              }
            />
            <FormField
              label={copy.nameAr}
              value={input.nameAr}
              dir="rtl"
              onChange={(event) =>
                setInput({ ...input, nameAr: event.target.value })
              }
            />
            <FormField
              label={copy.academicYear}
              value={input.academicYear ?? ''}
              onChange={(event) =>
                setInput({
                  ...input,
                  academicYear: event.target.value || null,
                })
              }
            />
            <FormField
              label={copy.subjects.credits}
              type="number"
              min="0"
              step="0.5"
              value={input.credits?.toString() ?? ''}
              onChange={(event) =>
                setInput({
                  ...input,
                  credits: event.target.value
                    ? Number(event.target.value)
                    : null,
                })
              }
            />
            <TextareaField
              label={copy.descriptionFr}
              value={input.descriptionFr ?? ''}
              onChange={(event) =>
                setInput({
                  ...input,
                  descriptionFr: event.target.value || null,
                })
              }
            />
            <TextareaField
              label={copy.descriptionAr}
              value={input.descriptionAr ?? ''}
              dir="rtl"
              onChange={(event) =>
                setInput({
                  ...input,
                  descriptionAr: event.target.value || null,
                })
              }
            />
          </div>
          <div className="mt-4">
            <CheckboxField
              label={copy.active}
              checked={input.isActive}
              onChange={(checked) =>
                setInput({ ...input, isActive: checked })
              }
            />
          </div>
          {formError ? (
            <p className="mt-3 text-sm font-medium text-red-600">
              {formError}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button onClick={() => void save()}>{copy.save}</Button>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              {copy.cancel}
            </Button>
          </div>
        </Card>
      ) : null}

      {canManage && assignFor ? (
        <Card className="mb-6 p-5">
          <h2 className="text-lg font-bold text-campus-navy">
            {copy.subjects.assignTeacher} — {assignFor.code}
          </h2>
          {/* Lot C: pick a visible teacher from the directory; the
              UUID field stays as fallback (hidden teachers). */}
          <div className="mt-4">
            <TeacherPicker
              onSelect={(teacher) => setTeacherId(teacher.id)}
            />
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <FormField
              label={copy.subjects.teacherId}
              value={teacherId}
              onChange={(event) => setTeacherId(event.target.value)}
            />
            <CheckboxField
              label={copy.subjects.responsible}
              checked={responsible}
              onChange={setResponsible}
            />
          </div>
          {formError ? (
            <p className="mt-3 text-sm font-medium text-red-600">
              {formError}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button
              onClick={() =>
                void assignTeacherSubject(
                  teacherId.trim(),
                  assignFor.id,
                  responsible,
                ).then((result) => {
                  if (result.error) setFormError(ctx.base.saveError)
                  else setAssignFor(null)
                })
              }
            >
              {copy.subjects.assign}
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                void unassignTeacherSubject(
                  teacherId.trim(),
                  assignFor.id,
                ).then((result) => {
                  if (result.error) setFormError(ctx.base.saveError)
                  else setAssignFor(null)
                })
              }
            >
              {copy.subjects.unassign}
            </Button>
            <Button variant="outline" onClick={() => setAssignFor(null)}>
              {copy.cancel}
            </Button>
          </div>
        </Card>
      ) : null}

      <LoadState
        ctx={ctx}
        loading={loading}
        error={error}
        empty={visible.length === 0}
        emptyText={copy.subjects.empty}
        onRetry={reload}
      />
      {!loading && !error && visible.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {visible.map((item) => (
            <Card key={item.id} className="flex flex-col p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="neutral">{item.code}</Badge>
                <Badge tone={item.is_active ? 'teal' : 'accent'}>
                  {item.is_active ? copy.active : copy.inactive}
                </Badge>
                {taught.includes(item.id) ? (
                  <Badge tone="blue">{copy.subjects.mySubjects}</Badge>
                ) : null}
                {item.semester ? (
                  <span className="text-xs text-campus-navy/45">
                    S{item.semester}
                    {item.academic_year ? ` · ${item.academic_year}` : ''}
                  </span>
                ) : null}
              </div>
              <h2 className="mt-3 text-lg font-bold text-campus-navy">
                {localized(ctx.language, item.name_fr, item.name_ar)}
              </h2>
              {item.description_fr || item.description_ar ? (
                <p className="mt-2 flex-1 text-sm leading-7 text-campus-navy/65">
                  {localized(
                    ctx.language,
                    item.description_fr,
                    item.description_ar,
                  )}
                </p>
              ) : (
                <div className="flex-1" />
              )}
              <div className="mt-4 flex flex-wrap gap-2 border-t border-campus-navy/10 pt-3">
                <Link
                  to={`/cours/${item.id}`}
                  className="inline-flex items-center rounded-xl bg-campus-navy px-3.5 py-2 text-sm font-semibold text-white"
                >
                  {copy.subjects.open}
                </Link>
                {fav.button('subject', item.id)}
                {canManage ? (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditing(item)
                        setInput({
                          departmentId: item.department_id,
                          levelId: item.level_id,
                          semester: item.semester,
                          academicYear: item.academic_year,
                          code: item.code,
                          nameFr: item.name_fr,
                          nameAr: item.name_ar,
                          descriptionFr: item.description_fr,
                          descriptionAr: item.description_ar,
                          credits: item.credits,
                          isActive: item.is_active,
                        })
                        setFormError(null)
                        setFormOpen(true)
                      }}
                    >
                      {copy.edit}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setAssignFor(item)
                        setFormError(null)
                      }}
                    >
                      {copy.subjects.assign}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setDeleting(item)}
                    >
                      {copy.delete}
                    </Button>
                  </>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      ) : null}

      <ConfirmDialog
        open={deleting !== null}
        title={copy.delete}
        description={copy.deleteConfirm}
        confirmLabel={copy.delete}
        onCancel={() => setDeleting(null)}
        onConfirm={() =>
          void (async () => {
            if (!deleting) return
            const result = await deleteSubject(deleting.id)
            setDeleting(null)
            if (!result.error) reload()
          })()
        }
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Resources (all subjects, or one subject inside the workspace)       */
/* ------------------------------------------------------------------ */

const emptyResource: ResourceInput = {
  subjectId: '',
  chapterId: null,
  kind: 'cours',
  titleFr: '',
  titleAr: '',
  descriptionFr: null,
  descriptionAr: null,
  storagePath: null,
  fileName: null,
  fileSizeBytes: null,
  externalUrl: null,
  status: 'draft',
}

export function RealResources({ subjectId }: { subjectId?: string }) {
  const ctx = useRealContext()
  const { copy } = ctx
  const taught = useTaughtSubjects(ctx)
  const fav = useFavourites(ctx)
  const [subjects, setSubjects] = useState<AcademicSubject[]>([])
  const [chapters, setChapters] = useState<SubjectChapter[]>([])
  const [items, setItems] = useState<AcademicResource[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [search, setSearch] = useState('')
  const [kindFilter, setKindFilter] = useState('')
  const [subjectFilter, setSubjectFilter] = useState(subjectId ?? '')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<AcademicResource | null>(null)
  const [input, setInput] = useState<ResourceInput>(emptyResource)
  const [file, setFile] = useState<File | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<AcademicResource | null>(null)
  const canArchive = canManageExamArchive(ctx.role, ctx.adminPermissions)
  const writableSubjects = subjects.filter((subject) =>
    canWriteSubjectContent(ctx.role, ctx.adminPermissions, taught, subject.id),
  )
  const canWriteAny = writableSubjects.length > 0

  const [reloadKey, setReloadKey] = useState(0)
  const reload = () => setReloadKey((key) => key + 1)
  useEffect(() => {
    if (!ctx.session) return
    void (async () => {
      const [subjectsResult, chaptersResult, resourcesResult] =
        await Promise.all([
          listSubjects(),
          listChapters(subjectId),
          listResources(subjectId ? { subjectId } : {}),
        ])
      setError(Boolean(resourcesResult.error))
      setSubjects(subjectsResult.data ?? [])
      setChapters(chaptersResult.data ?? [])
      setItems(resourcesResult.data ?? [])
      setLoading(false)
    })()
  }, [ctx.session, reloadKey, subjectId])

  if (!ctx.session) return <LoginRequired ctx={ctx} />

  const visible = items.filter(
    (item) =>
      (!kindFilter || item.kind === kindFilter) &&
      (!subjectFilter || item.subject_id === subjectFilter) &&
      `${item.title_fr} ${item.title_ar}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  )
  const subjectName = (id: string) => {
    const subject = subjects.find((entry) => entry.id === id)
    return subject
      ? `${subject.code} — ${localized(ctx.language, subject.name_fr, subject.name_ar)}`
      : ''
  }

  const save = async () => {
    const next: ResourceInput = { ...input }
    if (file && validatePdfFile(file).length > 0) {
      setFormError(copy.validation)
      return
    }
    if (validateResourceInput(next).length > 0 && !file) {
      setFormError(copy.validation)
      return
    }
    setSaving(true)
    setFormError(null)
    const id = editing?.id ?? crypto.randomUUID()
    let uploadedPath: string | null = null
    if (file) {
      uploadedPath = resourceStoragePath(next.subjectId, id, file.name)
      const upload = await uploadPdf(BUCKETS.resources, uploadedPath, file)
      if (upload.error) {
        setSaving(false)
        setFormError(ctx.base.saveError)
        return
      }
      next.storagePath = uploadedPath
      next.fileName = file.name
      next.fileSizeBytes = file.size
      next.externalUrl = null
    }
    if (validateResourceInput(next).length > 0) {
      if (uploadedPath)
        await removeObject(BUCKETS.resources, uploadedPath)
      setSaving(false)
      setFormError(copy.validation)
      return
    }
    const result = editing
      ? await updateResource(editing.id, next)
      : await createResource(next, id)
    setSaving(false)
    if (result.error) {
      if (uploadedPath && !editing)
        await removeObject(BUCKETS.resources, uploadedPath)
      setFormError(ctx.base.saveError)
      return
    }
    if (
      editing?.storage_path &&
      uploadedPath &&
      editing.storage_path !== uploadedPath
    )
      await removeObject(BUCKETS.resources, editing.storage_path)
    setFormOpen(false)
    setFile(null)
    reload()
  }

  return (
    <div>
      {!canWriteAny && !loading ? (
        <Notice>{copy.resources.noWrite}</Notice>
      ) : null}
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1">
          <FormField
            label={copy.search}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        {!subjectId ? (
          <div className="min-w-52">
            <SelectField
              label={copy.subject}
              value={subjectFilter}
              options={[
                { value: '', label: copy.all },
                ...subjects.map((subject) => ({
                  value: subject.id,
                  label: subjectName(subject.id),
                })),
              ]}
              onChange={(event) => setSubjectFilter(event.target.value)}
            />
          </div>
        ) : null}
        <div className="min-w-44">
          <SelectField
            label={copy.resources.kind}
            value={kindFilter}
            options={[
              { value: '', label: copy.all },
              ...(
                Object.entries(copy.resources.kinds) as [
                  ResourceKind,
                  string,
                ][]
              ).map(([value, label]) => ({ value, label })),
            ]}
            onChange={(event) => setKindFilter(event.target.value)}
          />
        </div>
        {canWriteAny && !formOpen ? (
          <Button
            onClick={() => {
              setEditing(null)
              setInput({
                ...emptyResource,
                subjectId: subjectId ?? writableSubjects[0]?.id ?? '',
              })
              setFile(null)
              setFormError(null)
              setFormOpen(true)
            }}
          >
            {copy.resources.create}
          </Button>
        ) : null}
      </div>

      {canWriteAny && formOpen ? (
        <Card className="mb-6 p-5">
          <h2 className="text-lg font-bold text-campus-navy">
            {editing ? copy.resources.editTitle : copy.resources.create}
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <SelectField
              label={copy.subject}
              value={input.subjectId}
              options={writableSubjects.map((subject) => ({
                value: subject.id,
                label: subjectName(subject.id),
              }))}
              onChange={(event) =>
                setInput({ ...input, subjectId: event.target.value })
              }
            />
            <SelectField
              label={copy.resources.kind}
              value={input.kind}
              options={(
                Object.entries(copy.resources.kinds) as [
                  ResourceKind,
                  string,
                ][]
              ).map(([value, label]) => ({ value, label }))}
              onChange={(event) =>
                setInput({
                  ...input,
                  kind: event.target.value as ResourceKind,
                })
              }
            />
            <FormField
              label={copy.titleFr}
              value={input.titleFr}
              onChange={(event) =>
                setInput({ ...input, titleFr: event.target.value })
              }
            />
            <FormField
              label={copy.titleAr}
              value={input.titleAr}
              dir="rtl"
              onChange={(event) =>
                setInput({ ...input, titleAr: event.target.value })
              }
            />
            <SelectField
              label={copy.chapter}
              value={input.chapterId ?? ''}
              options={[
                { value: '', label: copy.noChapter },
                ...chapters
                  .filter((chapter) => chapter.subject_id === input.subjectId)
                  .map((chapter) => ({
                    value: chapter.id,
                    label: `${chapter.position}. ${localized(ctx.language, chapter.title_fr, chapter.title_ar)}`,
                  })),
              ]}
              onChange={(event) =>
                setInput({ ...input, chapterId: event.target.value || null })
              }
            />
            <SelectField
              label={copy.status}
              value={input.status}
              options={statusOptions(copy)}
              onChange={(event) =>
                setInput({
                  ...input,
                  status: event.target.value as ContentStatus,
                })
              }
            />
            <TextareaField
              label={copy.descriptionFr}
              value={input.descriptionFr ?? ''}
              onChange={(event) =>
                setInput({
                  ...input,
                  descriptionFr: event.target.value || null,
                })
              }
            />
            <TextareaField
              label={copy.descriptionAr}
              value={input.descriptionAr ?? ''}
              dir="rtl"
              onChange={(event) =>
                setInput({
                  ...input,
                  descriptionAr: event.target.value || null,
                })
              }
            />
            <PdfField
              copy={copy}
              current={editing?.file_name ?? null}
              onChange={setFile}
            />
            <FormField
              label={copy.resources.externalUrl}
              value={input.externalUrl ?? ''}
              onChange={(event) =>
                setInput({
                  ...input,
                  externalUrl: event.target.value || null,
                })
              }
            />
          </div>
          {input.kind === 'correction' ? (
            <p className="mt-3 text-sm leading-6 text-amber-800">
              {copy.resources.correctionHidden}
            </p>
          ) : null}
          {formError ? (
            <p className="mt-3 text-sm font-medium text-red-600">
              {formError}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button onClick={() => void save()} disabled={saving}>
              {copy.save}
            </Button>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              {copy.cancel}
            </Button>
          </div>
        </Card>
      ) : null}

      <LoadState
        ctx={ctx}
        loading={loading}
        error={error}
        empty={visible.length === 0}
        emptyText={copy.resources.empty}
        onRetry={reload}
      />
      {!loading && !error && visible.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {visible.map((item) => {
            const mine =
              canWriteSubjectContent(
                ctx.role,
                ctx.adminPermissions,
                taught,
                item.subject_id,
              ) &&
              (canManageDocuments(ctx.role, ctx.adminPermissions) ||
                item.created_by === ctx.userId)
            const correctionVisible = isCorrectionResourceVisible(item)
            return (
              <Card key={item.id} className="flex flex-col p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="neutral">
                    {copy.resources.kinds[item.kind]}
                  </Badge>
                  {statusBadge(copy, item.status)}
                  <span className="ms-auto text-xs text-campus-navy/45">
                    {formatDate(item.created_at, ctx.language)}
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-bold text-campus-navy">
                  {localized(ctx.language, item.title_fr, item.title_ar)}
                </h2>
                <p className="mt-1 text-xs font-semibold text-campus-navy/50">
                  {subjectName(item.subject_id)}
                </p>
                {item.description_fr || item.description_ar ? (
                  <p className="mt-2 flex-1 text-sm leading-7 text-campus-navy/65">
                    {localized(
                      ctx.language,
                      item.description_fr,
                      item.description_ar,
                    )}
                  </p>
                ) : (
                  <div className="flex-1" />
                )}
                {item.kind === 'correction' && !correctionVisible ? (
                  <p className="mt-2 text-sm leading-6 text-amber-800">
                    {copy.resources.correctionHidden}
                  </p>
                ) : null}
                <div className="mt-4 flex flex-wrap gap-2 border-t border-campus-navy/10 pt-3">
                  {item.storage_path &&
                  (item.kind !== 'correction' ||
                    correctionVisible ||
                    mine ||
                    canArchive) ? (
                    <Button
                      size="sm"
                      onClick={() =>
                        void openSigned(
                          BUCKETS.resources,
                          item.storage_path as string,
                        )
                      }
                    >
                      {copy.download}
                    </Button>
                  ) : null}
                  {item.external_url ? (
                    <a
                      href={item.external_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center rounded-xl bg-campus-navy px-3.5 py-2 text-sm font-semibold text-white"
                    >
                      {copy.openLink}
                    </a>
                  ) : null}
                  {fav.button('resource', item.id)}
                  {mine ? (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditing(item)
                          setInput({
                            subjectId: item.subject_id,
                            chapterId: item.chapter_id,
                            kind: item.kind,
                            titleFr: item.title_fr,
                            titleAr: item.title_ar,
                            descriptionFr: item.description_fr,
                            descriptionAr: item.description_ar,
                            storagePath: item.storage_path,
                            fileName: item.file_name,
                            fileSizeBytes: item.file_size_bytes,
                            externalUrl: item.external_url,
                            status: item.status,
                          })
                          setFile(null)
                          setFormError(null)
                          setFormOpen(true)
                        }}
                      >
                        {copy.edit}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setDeleting(item)}
                      >
                        {copy.delete}
                      </Button>
                    </>
                  ) : null}
                  {canArchive && item.kind === 'correction' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        void setResourceCorrectionAuthorization(
                          item.id,
                          !correctionVisible,
                          ctx.userId ?? '',
                        ).then((result) => {
                          if (!result.error) reload()
                        })
                      }
                    >
                      {correctionVisible
                        ? copy.resources.revokeCorrection
                        : copy.resources.authorizeCorrection}
                    </Button>
                  ) : null}
                </div>
              </Card>
            )
          })}
        </div>
      ) : null}

      <ConfirmDialog
        open={deleting !== null}
        title={copy.delete}
        description={copy.deleteConfirm}
        confirmLabel={copy.delete}
        onCancel={() => setDeleting(null)}
        onConfirm={() =>
          void (async () => {
            if (!deleting) return
            const result = await deleteResource(deleting.id)
            if (!result.error && deleting.storage_path)
              await removeObject(BUCKETS.resources, deleting.storage_path)
            setDeleting(null)
            if (!result.error) reload()
          })()
        }
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Subject workspace: chapters + resources of one subject              */
/* ------------------------------------------------------------------ */

export function RealSubjectWorkspace() {
  const ctx = useRealContext()
  const { copy } = ctx
  const { subjectId } = useParams()
  const taught = useTaughtSubjects(ctx)
  const [subject, setSubject] = useState<AcademicSubject | null>(null)
  const [chapters, setChapters] = useState<SubjectChapter[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<SubjectChapter | null>(null)
  const [input, setInput] = useState<ChapterInput>({
    subjectId: subjectId ?? '',
    position: 1,
    titleFr: '',
    titleAr: '',
    descriptionFr: null,
    descriptionAr: null,
    isActive: true,
  })
  const [formError, setFormError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<SubjectChapter | null>(null)
  const canWrite =
    subjectId !== undefined &&
    canWriteSubjectContent(ctx.role, ctx.adminPermissions, taught, subjectId)

  const [reloadKey, setReloadKey] = useState(0)
  const reload = () => setReloadKey((key) => key + 1)
  useEffect(() => {
    if (!ctx.session) return
    void (async () => {
      if (!subjectId) return
      const [subjectsResult, chaptersResult] = await Promise.all([
        listSubjects(),
        listChapters(subjectId),
      ])
      setSubject(
        (subjectsResult.data ?? []).find((entry) => entry.id === subjectId) ??
          null,
      )
      setChapters(chaptersResult.data ?? [])
      setLoading(false)
    })()
  }, [ctx.session, reloadKey, subjectId])

  if (!ctx.session) return <LoginRequired ctx={ctx} />
  if (loading)
    return <p className="text-sm text-campus-navy/60">{ctx.base.loading}</p>
  if (!subject || !subjectId)
    return (
      <Card className="p-6 text-center">
        <p className="text-sm text-campus-navy/70">{copy.workspace.notFound}</p>
        <Link
          to="/matieres"
          className="mt-4 inline-flex rounded-xl bg-campus-navy px-4 py-2.5 text-sm font-semibold text-white"
        >
          {copy.workspace.backToSubjects}
        </Link>
      </Card>
    )

  const saveChapter = async () => {
    const next = { ...input, subjectId }
    if (validateChapterInput(next).length > 0) {
      setFormError(copy.validation)
      return
    }
    const result = editing
      ? await updateChapter(editing.id, next)
      : await createChapter(next)
    if (result.error) {
      setFormError(ctx.base.saveError)
      return
    }
    setFormOpen(false)
    reload()
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Badge tone="neutral">{subject.code}</Badge>
        {subject.semester ? <Badge tone="blue">S{subject.semester}</Badge> : null}
        <span className="text-sm text-campus-navy/60">
          {localized(ctx.language, subject.name_fr, subject.name_ar)}
        </span>
      </div>

      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-campus-navy">
          {copy.chapters.title}
        </h2>
        {canWrite && !formOpen ? (
          <Button
            size="sm"
            onClick={() => {
              setEditing(null)
              setInput({
                subjectId,
                position: chapters.length + 1,
                titleFr: '',
                titleAr: '',
                descriptionFr: null,
                descriptionAr: null,
                isActive: true,
              })
              setFormError(null)
              setFormOpen(true)
            }}
          >
            {copy.chapters.create}
          </Button>
        ) : null}
      </div>

      {canWrite && formOpen ? (
        <Card className="mb-6 p-5">
          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              label={copy.chapters.position}
              type="number"
              min="1"
              value={input.position.toString()}
              onChange={(event) =>
                setInput({ ...input, position: Number(event.target.value) })
              }
            />
            <CheckboxField
              label={copy.active}
              checked={input.isActive}
              onChange={(checked) =>
                setInput({ ...input, isActive: checked })
              }
            />
            <FormField
              label={copy.titleFr}
              value={input.titleFr}
              onChange={(event) =>
                setInput({ ...input, titleFr: event.target.value })
              }
            />
            <FormField
              label={copy.titleAr}
              value={input.titleAr}
              dir="rtl"
              onChange={(event) =>
                setInput({ ...input, titleAr: event.target.value })
              }
            />
          </div>
          {formError ? (
            <p className="mt-3 text-sm font-medium text-red-600">
              {formError}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button onClick={() => void saveChapter()}>{copy.save}</Button>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              {copy.cancel}
            </Button>
          </div>
        </Card>
      ) : null}

      {chapters.length === 0 ? (
        <Card className="mb-8 p-6 text-center">
          <p className="text-sm text-campus-navy/65">{copy.chapters.empty}</p>
        </Card>
      ) : (
        <ol className="mb-8 grid gap-3">
          {chapters.map((chapter) => (
            <Card key={chapter.id} className="flex flex-wrap items-center gap-3 p-4">
              <Badge tone="neutral">{chapter.position}</Badge>
              <span className="flex-1 font-semibold text-campus-navy">
                {localized(ctx.language, chapter.title_fr, chapter.title_ar)}
              </span>
              {canWrite ? (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditing(chapter)
                      setInput({
                        subjectId,
                        position: chapter.position,
                        titleFr: chapter.title_fr,
                        titleAr: chapter.title_ar,
                        descriptionFr: chapter.description_fr,
                        descriptionAr: chapter.description_ar,
                        isActive: chapter.is_active,
                      })
                      setFormError(null)
                      setFormOpen(true)
                    }}
                  >
                    {copy.edit}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setDeleting(chapter)}
                  >
                    {copy.delete}
                  </Button>
                </>
              ) : null}
            </Card>
          ))}
        </ol>
      )}

      <h2 className="mb-4 text-xl font-bold text-campus-navy">
        {copy.resources.title}
      </h2>
      <RealResources subjectId={subjectId} />

      <ConfirmDialog
        open={deleting !== null}
        title={copy.delete}
        description={copy.deleteConfirm}
        confirmLabel={copy.delete}
        onCancel={() => setDeleting(null)}
        onConfirm={() =>
          void (async () => {
            if (!deleting) return
            const result = await deleteChapter(deleting.id)
            setDeleting(null)
            if (!result.error) reload()
          })()
        }
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Administrative documents                                            */
/* ------------------------------------------------------------------ */

const emptyDocument: DocumentInput = {
  titleFr: '',
  titleAr: '',
  descriptionFr: null,
  descriptionAr: null,
  audience: 'all',
  departmentId: null,
  levelId: null,
  groupId: null,
  storagePath: null,
  fileName: null,
  fileSizeBytes: null,
  status: 'draft',
}

export function RealDocuments() {
  const ctx = useRealContext()
  const { copy } = ctx
  const structure = useStructure(ctx)
  const fav = useFavourites(ctx)
  const [items, setItems] = useState<AdministrativeDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<AdministrativeDocument | null>(null)
  const [input, setInput] = useState<DocumentInput>(emptyDocument)
  const [file, setFile] = useState<File | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<AdministrativeDocument | null>(null)
  const canManage =
    ctx.role === 'admin' &&
    ctx.adminPermissions.includes('manage_documents')

  const [reloadKey, setReloadKey] = useState(0)
  const reload = () => setReloadKey((key) => key + 1)
  useEffect(() => {
    if (!ctx.session) return
    void (async () => {
      const result = await listDocuments()
      setError(Boolean(result.error))
      setItems(result.data ?? [])
      setLoading(false)
    })()
  }, [ctx.session, reloadKey])

  if (!ctx.session) return <LoginRequired ctx={ctx} />

  const visible = items.filter((item) =>
    `${item.title_fr} ${item.title_ar}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  )

  const save = async () => {
    const next: DocumentInput = { ...input }
    if (file && validatePdfFile(file).length > 0) {
      setFormError(copy.validation)
      return
    }
    setSaving(true)
    setFormError(null)
    const id = editing?.id ?? crypto.randomUUID()
    let uploadedPath: string | null = null
    if (file) {
      uploadedPath = documentStoragePath(id, file.name)
      const upload = await uploadPdf(BUCKETS.documents, uploadedPath, file)
      if (upload.error) {
        setSaving(false)
        setFormError(ctx.base.saveError)
        return
      }
      next.storagePath = uploadedPath
      next.fileName = file.name
      next.fileSizeBytes = file.size
    }
    if (validateDocumentInput(next).length > 0) {
      if (uploadedPath) await removeObject(BUCKETS.documents, uploadedPath)
      setSaving(false)
      setFormError(copy.validation)
      return
    }
    const result = editing
      ? await updateDocument(editing.id, next)
      : await createDocument(next, id)
    setSaving(false)
    if (result.error) {
      if (uploadedPath && !editing)
        await removeObject(BUCKETS.documents, uploadedPath)
      setFormError(ctx.base.saveError)
      return
    }
    if (
      editing?.storage_path &&
      uploadedPath &&
      editing.storage_path !== uploadedPath
    )
      await removeObject(BUCKETS.documents, editing.storage_path)
    setFormOpen(false)
    setFile(null)
    reload()
  }

  const audienceOptions = (
    Object.entries(ctx.demoCopy.announcements.audiences) as [
      AnnouncementAudience,
      string,
    ][]
  ).map(([value, label]) => ({ value, label }))

  return (
    <div>
      {ctx.role === 'admin' && !canManage ? (
        <Notice>{copy.documents.noPermission}</Notice>
      ) : null}
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1">
          <FormField
            label={copy.search}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        {canManage && !formOpen ? (
          <Button
            onClick={() => {
              setEditing(null)
              setInput(emptyDocument)
              setFile(null)
              setFormError(null)
              setFormOpen(true)
            }}
          >
            {copy.documents.create}
          </Button>
        ) : null}
      </div>

      {canManage && formOpen ? (
        <Card className="mb-6 p-5">
          <h2 className="text-lg font-bold text-campus-navy">
            {editing ? copy.documents.editTitle : copy.documents.create}
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <FormField
              label={copy.titleFr}
              value={input.titleFr}
              onChange={(event) =>
                setInput({ ...input, titleFr: event.target.value })
              }
            />
            <FormField
              label={copy.titleAr}
              value={input.titleAr}
              dir="rtl"
              onChange={(event) =>
                setInput({ ...input, titleAr: event.target.value })
              }
            />
            <TextareaField
              label={copy.descriptionFr}
              value={input.descriptionFr ?? ''}
              onChange={(event) =>
                setInput({
                  ...input,
                  descriptionFr: event.target.value || null,
                })
              }
            />
            <TextareaField
              label={copy.descriptionAr}
              value={input.descriptionAr ?? ''}
              dir="rtl"
              onChange={(event) =>
                setInput({
                  ...input,
                  descriptionAr: event.target.value || null,
                })
              }
            />
            <SelectField
              label={copy.documents.audience}
              value={input.audience}
              options={audienceOptions}
              onChange={(event) =>
                setInput({
                  ...input,
                  audience: event.target.value as AnnouncementAudience,
                })
              }
            />
            <SelectField
              label={copy.status}
              value={input.status}
              options={statusOptions(copy)}
              onChange={(event) =>
                setInput({
                  ...input,
                  status: event.target.value as ContentStatus,
                })
              }
            />
            <SelectField
              label={copy.documents.departmentOptional}
              value={input.departmentId ?? ''}
              options={[
                { value: '', label: copy.documents.allDepartments },
                ...(structure?.departments ?? []).map((department) => ({
                  value: department.id,
                  label: localized(
                    ctx.language,
                    department.name_fr,
                    department.name_ar,
                  ),
                })),
              ]}
              onChange={(event) =>
                setInput({
                  ...input,
                  departmentId: event.target.value || null,
                })
              }
            />
            <SelectField
              label={copy.documents.levelOptional}
              value={input.levelId ?? ''}
              options={[
                { value: '', label: copy.documents.allLevels },
                ...(structure?.levels ?? []).map((level) => ({
                  value: level.id,
                  label: localized(ctx.language, level.name_fr, level.name_ar),
                })),
              ]}
              onChange={(event) =>
                setInput({ ...input, levelId: event.target.value || null })
              }
            />
            <SelectField
              label={copy.documents.groupOptional}
              value={input.groupId ?? ''}
              options={[
                { value: '', label: copy.documents.allGroups },
                ...(structure?.groups ?? []).map((group) => ({
                  value: group.id,
                  label:
                    localized(ctx.language, group.name_fr, group.name_ar) ||
                    group.code,
                })),
              ]}
              onChange={(event) =>
                setInput({ ...input, groupId: event.target.value || null })
              }
            />
            <PdfField
              copy={copy}
              current={editing?.file_name ?? null}
              onChange={setFile}
            />
          </div>
          {formError ? (
            <p className="mt-3 text-sm font-medium text-red-600">
              {formError}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button onClick={() => void save()} disabled={saving}>
              {copy.save}
            </Button>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              {copy.cancel}
            </Button>
          </div>
        </Card>
      ) : null}

      <LoadState
        ctx={ctx}
        loading={loading}
        error={error}
        empty={visible.length === 0}
        emptyText={copy.documents.empty}
        onRetry={reload}
      />
      {!loading && !error && visible.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {visible.map((item) => (
            <Card key={item.id} className="flex flex-col p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="neutral">
                  {ctx.demoCopy.announcements.audiences[item.audience]}
                </Badge>
                {statusBadge(copy, item.status)}
                <span className="ms-auto text-xs text-campus-navy/45">
                  {formatDate(
                    item.published_at ?? item.created_at,
                    ctx.language,
                  )}
                </span>
              </div>
              <h2 className="mt-3 text-lg font-bold text-campus-navy">
                {localized(ctx.language, item.title_fr, item.title_ar)}
              </h2>
              {item.description_fr || item.description_ar ? (
                <p className="mt-2 flex-1 text-sm leading-7 text-campus-navy/65">
                  {localized(
                    ctx.language,
                    item.description_fr,
                    item.description_ar,
                  )}
                </p>
              ) : (
                <div className="flex-1" />
              )}
              <div className="mt-4 flex flex-wrap gap-2 border-t border-campus-navy/10 pt-3">
                {item.storage_path ? (
                  <Button
                    size="sm"
                    onClick={() =>
                      void openSigned(
                        BUCKETS.documents,
                        item.storage_path as string,
                      )
                    }
                  >
                    {copy.download}
                  </Button>
                ) : null}
                {fav.button('document', item.id)}
                {canManage ? (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditing(item)
                        setInput({
                          titleFr: item.title_fr,
                          titleAr: item.title_ar,
                          descriptionFr: item.description_fr,
                          descriptionAr: item.description_ar,
                          audience: item.audience,
                          departmentId: item.department_id,
                          levelId: item.level_id,
                          groupId: item.group_id,
                          storagePath: item.storage_path,
                          fileName: item.file_name,
                          fileSizeBytes: item.file_size_bytes,
                          status: item.status,
                        })
                        setFile(null)
                        setFormError(null)
                        setFormOpen(true)
                      }}
                    >
                      {copy.edit}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setDeleting(item)}
                    >
                      {copy.delete}
                    </Button>
                  </>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      ) : null}

      <ConfirmDialog
        open={deleting !== null}
        title={copy.delete}
        description={copy.deleteConfirm}
        confirmLabel={copy.delete}
        onCancel={() => setDeleting(null)}
        onConfirm={() =>
          void (async () => {
            if (!deleting) return
            const result = await deleteDocument(deleting.id)
            if (!result.error && deleting.storage_path)
              await removeObject(BUCKETS.documents, deleting.storage_path)
            setDeleting(null)
            if (!result.error) reload()
          })()
        }
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Exam archive (starts empty; corrections admin-authorized)           */
/* ------------------------------------------------------------------ */

const emptyExam: ExamPaperInput = {
  subjectId: '',
  titleFr: '',
  titleAr: '',
  sessionLabel: null,
  academicYear: null,
  semester: null,
  examDate: null,
  sourceNote: null,
  version: 1,
  status: 'draft',
  withdrawnReason: null,
}

export function RealExams() {
  const ctx = useRealContext()
  const { copy } = ctx
  const taught = useTaughtSubjects(ctx)
  const fav = useFavourites(ctx)
  const [subjects, setSubjects] = useState<AcademicSubject[]>([])
  const [papers, setPapers] = useState<ExamPaper[]>([])
  const [files, setFiles] = useState<ExamFile[]>([])
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [search, setSearch] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('')
  const [yearFilter, setYearFilter] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ExamPaper | null>(null)
  const [input, setInput] = useState<ExamPaperInput>(emptyExam)
  const [formError, setFormError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<ExamPaper | null>(null)
  const [uploadFor, setUploadFor] = useState<{
    paper: ExamPaper
    kind: 'paper' | 'correction'
  } | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const canArchive = canManageExamArchive(ctx.role, ctx.adminPermissions)
  const writableSubjects = subjects.filter(
    (subject) =>
      canArchive ||
      (ctx.role === 'teacher' && taught.includes(subject.id)),
  )
  const canWriteAny = writableSubjects.length > 0

  const [reloadKey, setReloadKey] = useState(0)
  const reload = () => setReloadKey((key) => key + 1)
  useEffect(() => {
    if (!ctx.session) return
    void (async () => {
      const [subjectsResult, papersResult, filesResult] = await Promise.all([
        listSubjects(),
        listExamPapers(),
        listExamFiles(),
      ])
      setError(Boolean(papersResult.error))
      setSubjects(subjectsResult.data ?? [])
      setPapers(papersResult.data ?? [])
      setFiles(filesResult.data ?? [])
      setLoading(false)
      if (canArchive) {
        const countsResult = await examDownloadCounts()
        if (!countsResult.error)
          setCounts(
            Object.fromEntries(
              (countsResult.data ?? []).map((row) => [
                row.exam_file_id,
                row.downloads,
              ]),
            ),
          )
      }
    })()
  }, [ctx.session, reloadKey, canArchive])

  if (!ctx.session) return <LoginRequired ctx={ctx} />

  const years = [...new Set(papers.map((paper) => paper.academic_year).filter(Boolean))]
  const visible = papers.filter(
    (paper) =>
      (!subjectFilter || paper.subject_id === subjectFilter) &&
      (!yearFilter || paper.academic_year === yearFilter) &&
      `${paper.title_fr} ${paper.title_ar}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  )
  const subjectName = (id: string) => {
    const subject = subjects.find((entry) => entry.id === id)
    return subject
      ? `${subject.code} — ${localized(ctx.language, subject.name_fr, subject.name_ar)}`
      : ''
  }

  const save = async () => {
    if (validateExamPaperInput(input).length > 0) {
      setFormError(copy.validation)
      return
    }
    const result = editing
      ? await updateExamPaper(editing.id, input)
      : await createExamPaper(input)
    if (result.error) {
      setFormError(ctx.base.saveError)
      return
    }
    setFormOpen(false)
    reload()
  }

  const uploadExamFile = async () => {
    if (!uploadFor || !file) {
      setFormError(copy.validation)
      return
    }
    if (validatePdfFile(file).length > 0) {
      setFormError(copy.validation)
      return
    }
    const path = examStoragePath(uploadFor.paper.id, uploadFor.kind, file.name)
    const upload = await uploadPdf(BUCKETS.exams, path, file)
    if (upload.error) {
      setFormError(ctx.base.saveError)
      return
    }
    const result = await createExamFile({
      examPaperId: uploadFor.paper.id,
      kind: uploadFor.kind,
      storagePath: path,
      fileName: file.name,
      fileSizeBytes: file.size,
    })
    if (result.error) {
      await removeObject(BUCKETS.exams, path)
      setFormError(ctx.base.saveError)
      return
    }
    setUploadFor(null)
    setFile(null)
    reload()
  }

  const download = async (examFile: ExamFile) => {
    const opened = await openSigned(BUCKETS.exams, examFile.storage_path)
    if (opened && ctx.userId)
      await recordExamDownload(ctx.userId, examFile.id)
  }

  return (
    <div>
      {!canWriteAny && !loading ? <Notice>{copy.exams.noWrite}</Notice> : null}
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1">
          <FormField
            label={copy.search}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="min-w-52">
          <SelectField
            label={copy.subject}
            value={subjectFilter}
            options={[
              { value: '', label: copy.all },
              ...subjects.map((subject) => ({
                value: subject.id,
                label: subjectName(subject.id),
              })),
            ]}
            onChange={(event) => setSubjectFilter(event.target.value)}
          />
        </div>
        <div className="min-w-40">
          <SelectField
            label={copy.academicYear}
            value={yearFilter}
            options={[
              { value: '', label: copy.all },
              ...years.map((year) => ({
                value: year as string,
                label: year as string,
              })),
            ]}
            onChange={(event) => setYearFilter(event.target.value)}
          />
        </div>
        {canWriteAny && !formOpen ? (
          <Button
            onClick={() => {
              setEditing(null)
              setInput({
                ...emptyExam,
                subjectId: writableSubjects[0]?.id ?? '',
              })
              setFormError(null)
              setFormOpen(true)
            }}
          >
            {copy.exams.create}
          </Button>
        ) : null}
      </div>

      {canWriteAny && formOpen ? (
        <Card className="mb-6 p-5">
          <h2 className="text-lg font-bold text-campus-navy">
            {editing ? copy.exams.editTitle : copy.exams.create}
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <SelectField
              label={copy.subject}
              value={input.subjectId}
              options={writableSubjects.map((subject) => ({
                value: subject.id,
                label: subjectName(subject.id),
              }))}
              onChange={(event) =>
                setInput({ ...input, subjectId: event.target.value })
              }
            />
            <SelectField
              label={copy.status}
              value={input.status}
              options={statusOptions(copy, canArchive)}
              onChange={(event) =>
                setInput({
                  ...input,
                  status: event.target.value as ContentStatus,
                })
              }
            />
            <FormField
              label={copy.titleFr}
              value={input.titleFr}
              onChange={(event) =>
                setInput({ ...input, titleFr: event.target.value })
              }
            />
            <FormField
              label={copy.titleAr}
              value={input.titleAr}
              dir="rtl"
              onChange={(event) =>
                setInput({ ...input, titleAr: event.target.value })
              }
            />
            <FormField
              label={copy.exams.session}
              value={input.sessionLabel ?? ''}
              onChange={(event) =>
                setInput({
                  ...input,
                  sessionLabel: event.target.value || null,
                })
              }
            />
            <FormField
              label={copy.academicYear}
              value={input.academicYear ?? ''}
              onChange={(event) =>
                setInput({
                  ...input,
                  academicYear: event.target.value || null,
                })
              }
            />
            <SelectField
              label={copy.semester}
              value={input.semester?.toString() ?? ''}
              options={semesterOptions(copy)}
              onChange={(event) =>
                setInput({
                  ...input,
                  semester: event.target.value
                    ? Number(event.target.value)
                    : null,
                })
              }
            />
            <FormField
              label={copy.exams.examDate}
              type="date"
              value={input.examDate ?? ''}
              onChange={(event) =>
                setInput({ ...input, examDate: event.target.value || null })
              }
            />
            <FormField
              label={copy.exams.version}
              type="number"
              min="1"
              value={input.version.toString()}
              onChange={(event) =>
                setInput({ ...input, version: Number(event.target.value) })
              }
            />
            <FormField
              label={copy.exams.sourceNote}
              value={input.sourceNote ?? ''}
              onChange={(event) =>
                setInput({
                  ...input,
                  sourceNote: event.target.value || null,
                })
              }
            />
            {input.status === 'withdrawn' ? (
              <FormField
                label={copy.exams.withdrawnReason}
                value={input.withdrawnReason ?? ''}
                onChange={(event) =>
                  setInput({
                    ...input,
                    withdrawnReason: event.target.value || null,
                  })
                }
              />
            ) : null}
          </div>
          {formError ? (
            <p className="mt-3 text-sm font-medium text-red-600">
              {formError}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button onClick={() => void save()}>{copy.save}</Button>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              {copy.cancel}
            </Button>
          </div>
        </Card>
      ) : null}

      {uploadFor ? (
        <Card className="mb-6 p-5">
          <h2 className="text-lg font-bold text-campus-navy">
            {uploadFor.kind === 'paper'
              ? copy.exams.paperFile
              : copy.exams.correctionFile}{' '}
            — {localized(ctx.language, uploadFor.paper.title_fr, uploadFor.paper.title_ar)}
          </h2>
          <div className="mt-4 max-w-md">
            <PdfField copy={copy} current={null} onChange={setFile} />
          </div>
          {formError ? (
            <p className="mt-3 text-sm font-medium text-red-600">
              {formError}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button onClick={() => void uploadExamFile()}>{copy.save}</Button>
            <Button variant="outline" onClick={() => setUploadFor(null)}>
              {copy.cancel}
            </Button>
          </div>
        </Card>
      ) : null}

      <LoadState
        ctx={ctx}
        loading={loading}
        error={error}
        empty={visible.length === 0}
        emptyText={copy.exams.empty}
        onRetry={reload}
      />
      {!loading && !error && visible.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {visible.map((paper) => {
            const paperFiles = files.filter(
              (examFile) => examFile.exam_paper_id === paper.id,
            )
            const mine =
              canArchive ||
              (ctx.role === 'teacher' &&
                taught.includes(paper.subject_id) &&
                paper.created_by === ctx.userId)
            return (
              <Card key={paper.id} className="flex flex-col p-5">
                <div className="flex flex-wrap items-center gap-2">
                  {statusBadge(copy, paper.status)}
                  {paper.academic_year ? (
                    <Badge tone="neutral">{paper.academic_year}</Badge>
                  ) : null}
                  {paper.session_label ? (
                    <Badge tone="neutral">{paper.session_label}</Badge>
                  ) : null}
                  <span className="ms-auto text-xs text-campus-navy/45">
                    v{paper.version}
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-bold text-campus-navy">
                  {localized(ctx.language, paper.title_fr, paper.title_ar)}
                </h2>
                <p className="mt-1 text-xs font-semibold text-campus-navy/50">
                  {subjectName(paper.subject_id)}
                  {paper.exam_date
                    ? ` · ${formatDate(paper.exam_date, ctx.language)}`
                    : ''}
                </p>
                {paper.status === 'withdrawn' && paper.withdrawn_reason ? (
                  <p className="mt-2 text-sm leading-6 text-amber-800">
                    {copy.exams.withdrawnReason} : {paper.withdrawn_reason}
                  </p>
                ) : null}
                <div className="mt-3 flex-1 space-y-2">
                  {paperFiles.map((examFile) => {
                    const correctionVisible = isExamCorrectionVisible(
                      paper,
                      examFile,
                    )
                    return (
                      <div
                        key={examFile.id}
                        className="flex flex-wrap items-center gap-2 rounded-xl border border-campus-navy/10 px-3 py-2"
                      >
                        <Badge
                          tone={
                            examFile.kind === 'correction'
                              ? 'accent'
                              : 'neutral'
                          }
                        >
                          {examFile.kind === 'correction'
                            ? copy.resources.kinds.correction
                            : copy.resources.kinds.exam}
                        </Badge>
                        <span className="flex-1 text-sm text-campus-navy/70">
                          {examFile.file_name ?? examFile.storage_path}
                          {canArchive && counts[examFile.id] !== undefined
                            ? ` · ${counts[examFile.id]} ${copy.exams.downloads}`
                            : ''}
                        </span>
                        {examFile.kind === 'correction' &&
                        !correctionVisible ? (
                          <span className="text-xs text-amber-800">
                            {copy.exams.correctionPending}
                          </span>
                        ) : null}
                        <Button
                          size="sm"
                          onClick={() => void download(examFile)}
                        >
                          {copy.download}
                        </Button>
                        {canArchive && examFile.kind === 'correction' ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              void setExamCorrectionPublished(
                                examFile.id,
                                !correctionVisible,
                                ctx.userId ?? '',
                              ).then((result) => {
                                if (!result.error) reload()
                              })
                            }
                          >
                            {correctionVisible
                              ? copy.exams.revokeCorrection
                              : copy.exams.authorizeCorrection}
                          </Button>
                        ) : null}
                        {mine &&
                        (canArchive || !examFile.is_published) ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              void (async () => {
                                const result = await deleteExamFile(
                                  examFile.id,
                                )
                                if (!result.error) {
                                  await removeObject(
                                    BUCKETS.exams,
                                    examFile.storage_path,
                                  )
                                  reload()
                                }
                              })()
                            }
                          >
                            {copy.delete}
                          </Button>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-campus-navy/10 pt-3">
                  {fav.button('exam_paper', paper.id)}
                  {mine ? (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setUploadFor({ paper, kind: 'paper' })
                          setFile(null)
                          setFormError(null)
                        }}
                      >
                        {copy.exams.addPaperFile}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setUploadFor({ paper, kind: 'correction' })
                          setFile(null)
                          setFormError(null)
                        }}
                      >
                        {copy.exams.addCorrectionFile}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditing(paper)
                          setInput({
                            subjectId: paper.subject_id,
                            titleFr: paper.title_fr,
                            titleAr: paper.title_ar,
                            sessionLabel: paper.session_label,
                            academicYear: paper.academic_year,
                            semester: paper.semester,
                            examDate: paper.exam_date,
                            sourceNote: paper.source_note,
                            version: paper.version,
                            status: paper.status,
                            withdrawnReason: paper.withdrawn_reason,
                          })
                          setFormError(null)
                          setFormOpen(true)
                        }}
                      >
                        {copy.edit}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setDeleting(paper)}
                      >
                        {copy.delete}
                      </Button>
                    </>
                  ) : null}
                </div>
              </Card>
            )
          })}
        </div>
      ) : null}

      <ConfirmDialog
        open={deleting !== null}
        title={copy.delete}
        description={copy.deleteConfirm}
        confirmLabel={copy.delete}
        onCancel={() => setDeleting(null)}
        onConfirm={() =>
          void (async () => {
            if (!deleting) return
            const result = await deleteExamPaper(deleting.id)
            setDeleting(null)
            if (!result.error) reload()
          })()
        }
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Timetable                                                           */
/* ------------------------------------------------------------------ */

const emptyTimetable: TimetableInput = {
  groupId: '',
  subjectId: '',
  teacherId: null,
  weekday: 1,
  startTime: '08:00',
  endTime: '10:00',
  room: null,
  entryType: 'cours',
  semester: null,
  academicYear: null,
  status: 'draft',
}

export function RealTimetable() {
  const ctx = useRealContext()
  const { copy } = ctx
  const structure = useStructure(ctx)
  const fav = useFavourites(ctx)
  const [subjects, setSubjects] = useState<AcademicSubject[]>([])
  const [items, setItems] = useState<TimetableEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [groupFilter, setGroupFilter] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<TimetableEntry | null>(null)
  const [input, setInput] = useState<TimetableInput>(emptyTimetable)
  const [formError, setFormError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<TimetableEntry | null>(null)
  const canManage = canManageTimetable(ctx.role, ctx.adminPermissions)

  const [reloadKey, setReloadKey] = useState(0)
  const reload = () => setReloadKey((key) => key + 1)
  useEffect(() => {
    if (!ctx.session) return
    void (async () => {
      const [subjectsResult, entriesResult] = await Promise.all([
        listSubjects(),
        listTimetableEntries(),
      ])
      setError(Boolean(entriesResult.error))
      setSubjects(subjectsResult.data ?? [])
      setItems(entriesResult.data ?? [])
      setLoading(false)
    })()
  }, [ctx.session, reloadKey])

  if (!ctx.session) return <LoginRequired ctx={ctx} />

  const visible = items.filter(
    (item) => !groupFilter || item.group_id === groupFilter,
  )
  const groupName = (id: string) => {
    const group = structure?.groups.find((entry) => entry.id === id)
    return group
      ? localized(ctx.language, group.name_fr, group.name_ar) || group.code
      : ''
  }
  const subjectName = (id: string) => {
    const subject = subjects.find((entry) => entry.id === id)
    return subject
      ? `${subject.code} — ${localized(ctx.language, subject.name_fr, subject.name_ar)}`
      : ''
  }

  const save = async () => {
    if (validateTimetableInput(input).length > 0) {
      setFormError(copy.validation)
      return
    }
    const result = editing
      ? await updateTimetableEntry(editing.id, input)
      : await createTimetableEntry(input)
    if (result.error) {
      setFormError(ctx.base.saveError)
      return
    }
    setFormOpen(false)
    reload()
  }

  return (
    <div>
      {ctx.role === 'admin' && !canManage ? (
        <Notice>{copy.timetable.noPermission}</Notice>
      ) : null}
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <div className="min-w-52">
          <SelectField
            label={copy.group}
            value={groupFilter}
            options={[
              { value: '', label: copy.timetable.allGroups },
              ...(structure?.groups ?? []).map((group) => ({
                value: group.id,
                label: groupName(group.id),
              })),
            ]}
            onChange={(event) => setGroupFilter(event.target.value)}
          />
        </div>
        {canManage && !formOpen ? (
          <Button
            onClick={() => {
              setEditing(null)
              setInput({
                ...emptyTimetable,
                groupId: structure?.groups[0]?.id ?? '',
                subjectId: subjects[0]?.id ?? '',
              })
              setFormError(null)
              setFormOpen(true)
            }}
          >
            {copy.timetable.create}
          </Button>
        ) : null}
      </div>

      {canManage && formOpen ? (
        <Card className="mb-6 p-5">
          <h2 className="text-lg font-bold text-campus-navy">
            {editing ? copy.timetable.editTitle : copy.timetable.create}
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <SelectField
              label={copy.group}
              value={input.groupId}
              options={(structure?.groups ?? []).map((group) => ({
                value: group.id,
                label: groupName(group.id),
              }))}
              onChange={(event) =>
                setInput({ ...input, groupId: event.target.value })
              }
            />
            <SelectField
              label={copy.subject}
              value={input.subjectId}
              options={subjects.map((subject) => ({
                value: subject.id,
                label: subjectName(subject.id),
              }))}
              onChange={(event) =>
                setInput({ ...input, subjectId: event.target.value })
              }
            />
            <SelectField
              label={copy.timetable.weekday}
              value={input.weekday.toString()}
              options={copy.timetable.weekdays.map((label, index) => ({
                value: (index + 1).toString(),
                label,
              }))}
              onChange={(event) =>
                setInput({ ...input, weekday: Number(event.target.value) })
              }
            />
            <SelectField
              label={copy.timetable.type}
              value={input.entryType}
              options={(
                Object.entries(copy.timetable.types) as [
                  TimetableEntryType,
                  string,
                ][]
              ).map(([value, label]) => ({ value, label }))}
              onChange={(event) =>
                setInput({
                  ...input,
                  entryType: event.target.value as TimetableEntryType,
                })
              }
            />
            <FormField
              label={copy.timetable.start}
              type="time"
              value={input.startTime}
              onChange={(event) =>
                setInput({ ...input, startTime: event.target.value })
              }
            />
            <FormField
              label={copy.timetable.end}
              type="time"
              value={input.endTime}
              onChange={(event) =>
                setInput({ ...input, endTime: event.target.value })
              }
            />
            <FormField
              label={copy.timetable.room}
              value={input.room ?? ''}
              onChange={(event) =>
                setInput({ ...input, room: event.target.value || null })
              }
            />
            <FormField
              label={copy.timetable.teacherId}
              value={input.teacherId ?? ''}
              onChange={(event) =>
                setInput({
                  ...input,
                  teacherId: event.target.value.trim() || null,
                })
              }
            />
            <SelectField
              label={copy.semester}
              value={input.semester?.toString() ?? ''}
              options={semesterOptions(copy)}
              onChange={(event) =>
                setInput({
                  ...input,
                  semester: event.target.value
                    ? Number(event.target.value)
                    : null,
                })
              }
            />
            <SelectField
              label={copy.status}
              value={input.status}
              options={statusOptions(copy)}
              onChange={(event) =>
                setInput({
                  ...input,
                  status: event.target.value as ContentStatus,
                })
              }
            />
          </div>
          {formError ? (
            <p className="mt-3 text-sm font-medium text-red-600">
              {formError}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button onClick={() => void save()}>{copy.save}</Button>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              {copy.cancel}
            </Button>
          </div>
        </Card>
      ) : null}

      <LoadState
        ctx={ctx}
        loading={loading}
        error={error}
        empty={visible.length === 0}
        emptyText={copy.timetable.empty}
        onRetry={reload}
      />
      {!loading && !error && visible.length > 0 ? (
        <div className="grid gap-6">
          {copy.timetable.weekdays.map((weekdayLabel, index) => {
            const dayItems = visible.filter(
              (item) => item.weekday === index + 1,
            )
            if (dayItems.length === 0) return null
            return (
              <section key={weekdayLabel}>
                <h2 className="mb-3 text-lg font-bold text-campus-navy">
                  {weekdayLabel}
                </h2>
                <div className="grid gap-3 lg:grid-cols-2">
                  {dayItems.map((item) => (
                    <Card key={item.id} className="p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="neutral">
                          {copy.timetable.types[item.entry_type]}
                        </Badge>
                        {statusBadge(copy, item.status)}
                        <span className="ms-auto text-sm font-semibold text-campus-navy">
                          {item.start_time.slice(0, 5)} –{' '}
                          {item.end_time.slice(0, 5)}
                        </span>
                      </div>
                      <p className="mt-2 font-semibold text-campus-navy">
                        {subjectName(item.subject_id)}
                      </p>
                      <p className="mt-1 text-sm text-campus-navy/60">
                        {groupName(item.group_id)}
                        {item.room ? ` · ${item.room}` : ''}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {fav.button('timetable_entry', item.id)}
                        {canManage ? (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditing(item)
                                setInput({
                                  groupId: item.group_id,
                                  subjectId: item.subject_id,
                                  teacherId: item.teacher_id,
                                  weekday: item.weekday,
                                  startTime: item.start_time.slice(0, 5),
                                  endTime: item.end_time.slice(0, 5),
                                  room: item.room,
                                  entryType: item.entry_type,
                                  semester: item.semester,
                                  academicYear: item.academic_year,
                                  status: item.status,
                                })
                                setFormError(null)
                                setFormOpen(true)
                              }}
                            >
                              {copy.edit}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setDeleting(item)}
                            >
                              {copy.delete}
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </Card>
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      ) : null}

      <ConfirmDialog
        open={deleting !== null}
        title={copy.delete}
        description={copy.deleteConfirm}
        confirmLabel={copy.delete}
        onCancel={() => setDeleting(null)}
        onConfirm={() =>
          void (async () => {
            if (!deleting) return
            const result = await deleteTimetableEntry(deleting.id)
            setDeleting(null)
            if (!result.error) reload()
          })()
        }
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Favourites (own rows only; targets resolved through RLS lists)      */
/* ------------------------------------------------------------------ */

export function RealFavourites() {
  const ctx = useRealContext()
  const { copy } = ctx
  const [items, setItems] = useState<Favourite[]>([])
  const [titles, setTitles] = useState<
    Record<string, { title: string; subjectId: string | null }>
  >({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [search, setSearch] = useState('')

  const [reloadKey, setReloadKey] = useState(0)
  const reload = () => setReloadKey((key) => key + 1)
  useEffect(() => {
    if (!ctx.session) return
    void (async () => {
      if (!ctx.userId) return
      const [
        favouritesResult,
        subjectsResult,
        chaptersResult,
        resourcesResult,
        documentsResult,
        papersResult,
        timetableResult,
      ] = await Promise.all([
        listMyFavourites(ctx.userId),
        listSubjects(),
        listChapters(),
        listResources(),
        listDocuments(),
        listExamPapers(),
        listTimetableEntries(),
      ])
      setError(Boolean(favouritesResult.error))
      setItems(favouritesResult.data ?? [])
      // Lot H: every target type (subject/chapter/resource/document/
      // exam_paper/timetable_entry) resolves, published/active only —
      // a withdrawn or unauthorized-correction favourite shows the
      // honest unavailable label, never its title.
      setTitles(
        buildFavouriteTitles({
          subjects: subjectsResult.data ?? [],
          chapters: chaptersResult.data ?? [],
          resources: resourcesResult.data ?? [],
          documents: documentsResult.data ?? [],
          exams: papersResult.data ?? [],
          timetable: timetableResult.data ?? [],
          language: ctx.language,
        }),
      )
      setLoading(false)
    })()
  }, [ctx.session, reloadKey, ctx.userId, ctx.language])

  if (!ctx.session) return <LoginRequired ctx={ctx} />

  const visible = items.filter((item) =>
    (titles[`${item.target_type}:${item.target_id}`]?.title ?? '')
      .toLowerCase()
      .includes(search.toLowerCase()),
  )

  return (
    <div>
      <div className="mb-5 max-w-md">
        <FormField
          label={copy.search}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <LoadState
        ctx={ctx}
        loading={loading}
        error={error}
        empty={visible.length === 0}
        emptyText={copy.favourites.empty}
        onRetry={reload}
      />
      {!loading && !error && visible.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {visible.map((item) => (
            <Card key={item.id} className="flex flex-col p-5">
              <Badge tone="neutral">
                {copy.favourites.types[item.target_type]}
              </Badge>
              <h2 className="mt-3 flex-1 text-lg font-bold text-campus-navy">
                {titles[`${item.target_type}:${item.target_id}`]?.title ??
                  copy.favourites.unavailable}
              </h2>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-campus-navy/10 pt-3">
                {titles[`${item.target_type}:${item.target_id}`] ? (
                  <Link
                    to={favouriteTargetPath(
                      item.target_type,
                      item.target_id,
                      titles[`${item.target_type}:${item.target_id}`]
                        ?.subjectId,
                    )}
                    className="inline-flex items-center rounded-lg bg-campus-navy px-3 py-1.5 text-sm font-semibold text-white"
                  >
                    {consolidationCopy[ctx.language].favouriteOpen}
                  </Link>
                ) : null}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    void (async () => {
                      if (!ctx.userId) return
                      const result = await removeFavourite(
                        ctx.userId,
                        item.target_type,
                        item.target_id,
                      )
                      if (!result.error) reload()
                    })()
                  }
                >
                  {copy.favourites.remove}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : null}
    </div>
  )
}
