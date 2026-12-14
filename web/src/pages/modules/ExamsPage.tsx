import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import { SelectField } from '../../components/demo/Fields'
import { DemoFilterSelect, DemoToolbar } from '../../components/demo/DemoToolbar'
import { DemoPage } from '../../components/demo/DemoPage'
import { ConfirmDialog } from '../../components/demo/ConfirmDialog'
import { Modal } from '../../components/demo/Modal'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { HeartIcon } from '../../components/ui/icons'
import { createId, downloadDemoFile, pick } from '../../features/demo/utils'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useFavourites } from '../../features/demo/useFavourites'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import type {
  ExamPaper,
  ExamSession,
  ExamType,
} from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'
import { WriteGateNote } from '../../components/demo/writeGate'
import { useOfficialWriteGate } from '../../features/auth/useOfficialWriteGate'
import { logAdminAction } from '../../features/demo/permissions'
import { isRealModule } from '../../features/connection/cutover'
import { RealExams } from '../../features/connection/RealAcademic'
import { RealPage } from '../../features/connection/RealPage'
import { academicCopy } from '../../features/connection/academicCopy'

interface ExamDraft {
  titleFr: string
  titleAr: string
  subjectId: string
  chapterId: string
  semester: string
  levelId: string
  year: string
  session: ExamSession
  type: ExamType
  pages: string
  hasCorrection: boolean
  correctionLabel: string
  specialtyId: string
}

const emptyDraft: ExamDraft = {
  titleFr: '',
  titleAr: '',
  subjectId: '',
  chapterId: '',
  semester: '',
  levelId: '',
  year: String(new Date().getFullYear()),
  session: 'normal',
  type: 'exam',
  pages: '3',
  hasCorrection: false,
  correctionLabel: '',
  specialtyId: '',
}

function DemoExamsPage() {
  const { language, copy } = useDemoCopy()
  // Lot 8: official-content writes are role/permission gated;
  // reading stays open for demo exploration.
  const gate = useOfficialWriteGate('admin')
  const auditWrite = (
    action: string,
    targetId: string,
    targetLabel?: string,
  ) => {
    if (gate.sessionProfileId === null) return
    void logAdminAction({
      actorId: gate.sessionProfileId,
      actorLabel: gate.displayName ?? (language === 'ar' ? 'تجريبي' : 'Démo'),
      action,
      targetType: 'exam',
      targetId,
      targetLabel,
    })
  }
  const collection = useDemoCollection('exams')
  const subjects = useDemoCollection('subjects')
  const chapters = useDemoCollection('chapters')
  const levels = useDemoCollection('levels')
  const specialties = useDemoCollection('specialties')
  const favourites = useFavourites()

  // Lot 5 deep links: ?subject=…&chapter=…&semester=…&year=…&session=…&type=…&q=…
  const [searchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('q') ?? '')
  const [subjectId, setSubjectId] = useState(
    searchParams.get('subject') ?? 'all',
  )
  const [chapterId, setChapterId] = useState(
    searchParams.get('chapter') ?? 'all',
  )
  const [semesterFilter, setSemesterFilter] = useState(
    searchParams.get('semester') ?? 'all',
  )
  const [levelId, setLevelId] = useState('all')
  const [session, setSession] = useState(searchParams.get('session') ?? 'all')
  const [examType, setExamType] = useState(searchParams.get('type') ?? 'all')
  const [yearFilter, setYearFilter] = useState(
    searchParams.get('year') ?? 'all',
  )
  const [specialtyId, setSpecialtyId] = useState('all')
  const resetFilters = () => {
    setSearch('')
    setSubjectId('all')
    setChapterId('all')
    setSemesterFilter('all')
    setLevelId('all')
    setSession('all')
    setExamType('all')
    setYearFilter('all')
    setSpecialtyId('all')
  }
  const [editing, setEditing] = useState<ExamPaper | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [draft, setDraft] = useState<ExamDraft>(emptyDraft)
  const [formError, setFormError] = useState('')
  const [deleting, setDeleting] = useState<ExamPaper | null>(null)
  const [saved, setSaved] = useState(false)

  usePageTitle(copy.exams.title)

  const subjectName = (id: string) => {
    const item = subjects.items.find((entry) => entry.id === id)
    return item ? pick(item.name, language) : copy.common.notSpecified
  }
  const levelName = (id: string) => {
    const item = levels.items.find((entry) => entry.id === id)
    return item ? `${item.code} — ${pick(item.name, language)}` : copy.common.notSpecified
  }
  const specialtyName = (id?: string) => {
    if (!id) return null
    const item = specialties.items.find((entry) => entry.id === id)
    return item ? pick(item.name, language) : null
  }
  const chapterTitle = (id?: string) => {
    if (!id) return null
    const item = chapters.items.find((entry) => entry.id === id)
    return item ? pick(item.title, language) : null
  }
  /** Explicit semester when set, otherwise the subject's semester. */
  const examSemester = (item: ExamPaper) =>
    item.semester ??
    subjects.items.find((entry) => entry.id === item.subjectId)?.semester ??
    null
  const chapterOptions = chapters.items.filter(
    (item) => subjectId === 'all' || item.subjectId === subjectId,
  )
  const availableYears = [...new Set(collection.items.map((item) => item.year))].sort(
    (a, b) => b - a,
  )

  const query = search.trim().toLowerCase()
  const filtered = collection.items
    .filter((item) => {
      if (subjectId !== 'all' && item.subjectId !== subjectId) return false
      if (chapterId !== 'all' && item.chapterId !== chapterId) return false
      if (semesterFilter !== 'all' && examSemester(item) !== Number(semesterFilter))
        return false
      if (levelId !== 'all' && item.levelId !== levelId) return false
      if (session !== 'all' && item.session !== session) return false
      if (examType !== 'all' && item.type !== examType) return false
      if (yearFilter !== 'all' && item.year !== Number(yearFilter)) return false
      if (specialtyId !== 'all' && item.specialtyId !== specialtyId) return false
      if (!query) return true
      return [
        item.title.fr,
        item.title.ar,
        subjectName(item.subjectId),
        String(item.year),
      ]
        .join(' ')
        .toLowerCase()
        .includes(query)
    })
    .sort(
      (left, right) =>
        right.year - left.year ||
        subjectName(left.subjectId).localeCompare(subjectName(right.subjectId)),
    )

  const openCreate = () => {
    if (!gate.canWrite) return
    setEditing(null)
    setDraft({
      ...emptyDraft,
      subjectId: subjects.items[0]?.id ?? '',
      chapterId: '',
      semester: '',
      levelId: levels.items[0]?.id ?? '',
      specialtyId: specialties.items[0]?.id ?? '',
    })
    setFormError('')
    setEditorOpen(true)
  }

  const openEdit = (item: ExamPaper) => {
    if (!gate.canWrite) return
    setEditing(item)
    setDraft({
      titleFr: item.title.fr,
      titleAr: item.title.ar,
      subjectId: item.subjectId,
      chapterId: item.chapterId ?? '',
      semester: item.semester ? String(item.semester) : '',
      levelId: item.levelId,
      year: String(item.year),
      session: item.session,
      type: item.type,
      pages: String(item.pages),
      hasCorrection: item.hasCorrection ?? false,
      correctionLabel: item.correctionLabel ?? '',
      specialtyId: item.specialtyId ?? '',
    })
    setFormError('')
    setEditorOpen(true)
  }

  const handleSave = async () => {
    if (!gate.canWrite) return
    if (
      !draft.titleFr.trim() ||
      !draft.titleAr.trim() ||
      !draft.subjectId ||
      !draft.levelId
    ) {
      setFormError(copy.common.required)
      return
    }

    const payload = {
      title: { fr: draft.titleFr.trim(), ar: draft.titleAr.trim() },
      subjectId: draft.subjectId,
      chapterId: draft.chapterId || undefined,
      semester: draft.semester ? Number(draft.semester) : undefined,
      levelId: draft.levelId,
      year: Number(draft.year) || new Date().getFullYear(),
      session: draft.session,
      type: draft.type,
      pages: Number(draft.pages) || 1,
      fileType: 'PDF' as const,
      // Lot 5 corrigé honesty: no real corrigé file exists in the
      // demo, so a paper is never saved as having an available
      // correction. Legacy seeded flags are cleared on edit.
      hasCorrection: false,
      correctionLabel: undefined,
      specialtyId: draft.specialtyId || undefined,
    }

    if (editing) {
      await collection.update(editing.id, payload)
      auditWrite('academic_updated', editing.id, payload.title.fr)
    } else {
      const id = createId('exam')
      await collection.create({ id, ...payload })
      auditWrite('academic_created', id, payload.title.fr)
    }

    setEditorOpen(false)
    setSaved(true)
  }

  const download = (item: ExamPaper) => {
    downloadDemoFile(
      `examen-${item.id}.txt`,
      pick(item.title, language),
      [
        `${copy.exams.fields.subject} : ${subjectName(item.subjectId)}`,
        `${copy.exams.fields.level} : ${levelName(item.levelId)}`,
        `${copy.exams.fields.year} : ${item.year}`,
        `${copy.exams.fields.session} : ${copy.exams.sessions[item.session]}`,
        `${copy.exams.fields.type} : ${copy.exams.types[item.type]}`,
        `${copy.exams.fields.pages} : ${item.pages}`,
        ...(chapterTitle(item.chapterId)
          ? [`${copy.exams.fields.chapter} : ${chapterTitle(item.chapterId)}`]
          : []),
        ...(examSemester(item)
          ? [`${copy.exams.fields.semester} : S${examSemester(item)}`]
          : []),
        '',
        copy.exams.downloadNote,
      ],
      {
        header: copy.common.demoFileHeader,
        footer: [
          copy.common.demoFileGenerated,
          copy.common.demoFileUnofficial,
        ],
      },
    )
  }

  const loading =
    collection.loading ||
    subjects.loading ||
    chapters.loading ||
    levels.loading ||
    specialties.loading ||
    favourites.loading
  const error =
    collection.error ||
    subjects.error ||
    chapters.error ||
    levels.error ||
    specialties.error ||
    favourites.error
  const reload = () => {
    collection.reload()
    subjects.reload()
    chapters.reload()
    levels.reload()
    specialties.reload()
    favourites.reload()
  }

  return (
    <DemoPage
      title={copy.exams.title}
      description={copy.exams.description}
      actions={
        gate.canWrite ? (
          <Button onClick={openCreate}>{copy.exams.add}</Button>
        ) : undefined
      }
    >
      <WriteGateNote
        kind="admin"
        canWrite={gate.canWrite}
        permissionOff={gate.permissionOff}
      />
      <DemoToolbar
        search={search}
        onSearchChange={setSearch}
        placeholder={copy.exams.searchPlaceholder}
        resultCount={filtered.length}
      >
        <DemoFilterSelect
          label={copy.exams.fields.subject}
          value={subjectId}
          onChange={(value) => {
            setSubjectId(value)
            setChapterId('all')
          }}
          options={[
            { value: 'all', label: `${copy.exams.fields.subject} — ${copy.common.all}` },
            ...subjects.items.map((item) => ({
              value: item.id,
              label: pick(item.name, language),
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.exams.fields.chapter}
          value={chapterId}
          onChange={setChapterId}
          options={[
            { value: 'all', label: `${copy.exams.fields.chapter} — ${copy.common.all}` },
            ...chapterOptions.map((item) => ({
              value: item.id,
              label: pick(item.title, language),
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.exams.fields.semester}
          value={semesterFilter}
          onChange={setSemesterFilter}
          options={[
            { value: 'all', label: `${copy.exams.fields.semester} — ${copy.common.all}` },
            ...[1, 2, 3, 4, 5, 6].map((value) => ({
              value: String(value),
              label: `S${value}`,
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.exams.fields.level}
          value={levelId}
          onChange={setLevelId}
          options={[
            { value: 'all', label: `${copy.exams.fields.level} — ${copy.common.all}` },
            ...levels.items.map((item) => ({
              value: item.id,
              label: `${item.code} — ${pick(item.name, language)}`,
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.exams.fields.session}
          value={session}
          onChange={setSession}
          options={[
            { value: 'all', label: `${copy.exams.fields.session} — ${copy.common.all}` },
            ...Object.entries(copy.exams.sessions).map(([value, label]) => ({
              value,
              label,
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.exams.fields.type}
          value={examType}
          onChange={setExamType}
          options={[
            { value: 'all', label: `${copy.exams.fields.type} — ${copy.common.all}` },
            ...Object.entries(copy.exams.types).map(([value, label]) => ({
              value,
              label,
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.exams.fields.year}
          value={yearFilter}
          onChange={setYearFilter}
          options={[
            { value: 'all', label: `${copy.exams.fields.year} — ${copy.common.all}` },
            ...availableYears.map((value) => ({
              value: String(value),
              label: String(value),
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.exams.fields.specialty}
          value={specialtyId}
          onChange={setSpecialtyId}
          options={[
            { value: 'all', label: `${copy.exams.fields.specialty} — ${copy.common.all}` },
            ...specialties.items.map((item) => ({
              value: item.id,
              label: pick(item.name, language),
            })),
          ]}
        />
        <Button variant="outline" size="sm" onClick={resetFilters}>
          {copy.common.resetFilters}
        </Button>
      </DemoToolbar>

      <p
        role="note"
        className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900"
      >
        {copy.courses.correctionNotice}
      </p>

      {saved ? (
        <p
          role="status"
          className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
        >
          {copy.common.saved}
        </p>
      ) : null}

      <div className="mt-6">
        {loading ? (
          <DemoLoading />
        ) : error ? (
          <DemoError onRetry={reload} />
        ) : filtered.length === 0 ? (
          <DemoEmpty
            title={copy.exams.emptyTitle}
            description={copy.exams.emptyText}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => (
              <Card key={item.id} className="flex min-w-0 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <Badge tone={item.session === 'normal' ? 'blue' : 'accent'}>
                    {copy.exams.sessions[item.session]}
                  </Badge>
                  <span className="text-xs font-bold text-campus-navy/35">
                    {item.year}
                  </span>
                </div>
                <h2 className="mt-3 text-base font-bold leading-snug text-campus-navy">
                  {pick(item.title, language)}
                </h2>
                <p className="mt-1 text-sm text-campus-navy/55">
                  <Link
                    to={`/cours/${item.subjectId}`}
                    className="font-semibold text-campus-blue hover:text-campus-navy"
                  >
                    {subjectName(item.subjectId)} →
                  </Link>
                </p>
                <p className="mt-1 text-xs font-semibold text-campus-navy/45">
                  {copy.courses.correctionsSection} :{' '}
                  {copy.courses.correctionUnavailable}
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-campus-surface px-2.5 py-1 font-semibold text-campus-navy/60">
                    {levelName(item.levelId)}
                  </span>
                  <span className="rounded-full bg-campus-surface px-2.5 py-1 font-semibold text-campus-navy/60">
                    {copy.exams.types[item.type]} · {item.pages} p.
                  </span>
                  {chapterTitle(item.chapterId) ? (
                    <span className="rounded-full bg-campus-surface px-2.5 py-1 font-semibold text-campus-navy/60">
                      {chapterTitle(item.chapterId)}
                    </span>
                  ) : null}
                  {examSemester(item) ? (
                    <span className="rounded-full bg-campus-surface px-2.5 py-1 font-semibold text-campus-navy/60">
                      {copy.exams.fields.semester} S{examSemester(item)}
                    </span>
                  ) : null}
                  {specialtyName(item.specialtyId) ? (
                    <span className="rounded-full bg-campus-surface px-2.5 py-1 font-semibold text-campus-navy/60">
                      {specialtyName(item.specialtyId)}
                    </span>
                  ) : null}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-campus-navy/10 pt-3">
                  <Button variant="ghost" size="sm" onClick={() => download(item)}>
                    {copy.common.download} · {copy.common.demoBadge} (.txt)
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-pressed={favourites.isFavourite('exam', item.id)}
                    aria-label={
                      favourites.isFavourite('exam', item.id)
                        ? copy.favourites.removeFavourite
                        : copy.favourites.addFavourite
                    }
                    onClick={() => void favourites.toggle('exam', item.id)}
                  >
                    <HeartIcon
                      className={
                        favourites.isFavourite('exam', item.id)
                          ? 'size-4 fill-red-500 text-red-500'
                          : 'size-4'
                      }
                    />
                  </Button>
                  {gate.canWrite ? (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="ms-auto"
                        onClick={() => openEdit(item)}
                      >
                        {copy.common.edit}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:bg-red-50"
                        onClick={() => setDeleting(item)}
                      >
                        {copy.common.delete}
                      </Button>
                    </>
                  ) : null}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <p className="mt-4 text-xs text-campus-navy/45">
        {copy.exams.downloadNote}
      </p>

      <Modal
        open={editorOpen}
        title={editing ? copy.exams.edit : copy.exams.add}
        description={copy.common.demoActionNote}
        onClose={() => setEditorOpen(false)}
        closeLabel={copy.common.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditorOpen(false)}>
              {copy.common.cancel}
            </Button>
            <Button type="submit" form="exam-form">
              {copy.common.save}
            </Button>
          </>
        }
      >
        <form
          id="exam-form"
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void handleSave()
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={copy.announcements.fields.titleFr}
              value={draft.titleFr}
              onChange={(event) =>
                setDraft((current) => ({ ...current, titleFr: event.target.value }))
              }
              required
            />
            <FormField
              label={copy.announcements.fields.titleAr}
              value={draft.titleAr}
              dir="rtl"
              onChange={(event) =>
                setDraft((current) => ({ ...current, titleAr: event.target.value }))
              }
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label={copy.exams.fields.subject}
              value={draft.subjectId}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  subjectId: event.target.value,
                }))
              }
              options={subjects.items.map((item) => ({
                value: item.id,
                label: pick(item.name, language),
              }))}
            />
            <SelectField
              label={copy.exams.fields.level}
              value={draft.levelId}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  levelId: event.target.value,
                }))
              }
              options={levels.items.map((item) => ({
                value: item.id,
                label: `${item.code} — ${pick(item.name, language)}`,
              }))}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label={copy.exams.fields.chapter}
              value={draft.chapterId}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  chapterId: event.target.value,
                }))
              }
              options={[
                { value: '', label: copy.common.none },
                ...chapters.items
                  .filter(
                    (item) =>
                      !draft.subjectId || item.subjectId === draft.subjectId,
                  )
                  .map((item) => ({
                    value: item.id,
                    label: pick(item.title, language),
                  })),
              ]}
            />
            <SelectField
              label={copy.exams.fields.semester}
              value={draft.semester}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  semester: event.target.value,
                }))
              }
              options={[
                { value: '', label: copy.common.none },
                ...[1, 2, 3, 4, 5, 6].map((value) => ({
                  value: String(value),
                  label: `S${value}`,
                })),
              ]}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={copy.exams.fields.year}
              type="number"
              min={2000}
              max={2100}
              value={draft.year}
              onChange={(event) =>
                setDraft((current) => ({ ...current, year: event.target.value }))
              }
            />
            <FormField
              label={copy.exams.fields.pages}
              type="number"
              min={1}
              value={draft.pages}
              onChange={(event) =>
                setDraft((current) => ({ ...current, pages: event.target.value }))
              }
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label={copy.exams.fields.specialty}
              value={draft.specialtyId}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  specialtyId: event.target.value,
                }))
              }
              options={[
                { value: '', label: copy.common.none },
                ...specialties.items.map((item) => ({
                  value: item.id,
                  label: pick(item.name, language),
                })),
              ]}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label={copy.exams.fields.session}
              value={draft.session}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  session: event.target.value as ExamSession,
                }))
              }
              options={Object.entries(copy.exams.sessions).map(
                ([value, label]) => ({ value, label }),
              )}
            />
            <SelectField
              label={copy.exams.fields.type}
              value={draft.type}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  type: event.target.value as ExamType,
                }))
              }
              options={Object.entries(copy.exams.types).map(
                ([value, label]) => ({ value, label }),
              )}
            />
          </div>
          {formError ? (
            <p role="alert" className="text-sm font-medium text-red-600">
              {formError}
            </p>
          ) : null}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={copy.common.delete}
        description={copy.common.demoActionNote}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting || !gate.canWrite) return
          auditWrite('academic_deleted', deleting.id, deleting.title.fr)
          void collection.remove(deleting.id)
          // LOT1-NEW-02 — deleting a favourited exam also removes its
          // favourites entry, otherwise it survives as an orphan in the
          // `favourites` collection (same motif as D14-10 for posts).
          void favourites.removeByItem('exam', deleting.id)
          setDeleting(null)
        }}
      />
    </DemoPage>
  )
}

export default function ExamsPage() {
  const { language } = useDemoCopy()
  const copy = academicCopy[language]
  // Lot A cut-over: real mode serves Supabase data, never the demo store.
  if (isRealModule('exams')) {
    return (
      <RealPage title={copy.exams.title} description={copy.exams.description}>
        <RealExams />
      </RealPage>
    )
  }
  return <DemoExamsPage />
}
