import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import { SelectField, TextareaField } from '../../components/demo/Fields'
import { DemoFilterSelect, DemoToolbar } from '../../components/demo/DemoToolbar'
import { DemoPage } from '../../components/demo/DemoPage'
import { ConfirmDialog } from '../../components/demo/ConfirmDialog'
import { Modal } from '../../components/demo/Modal'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { HeartIcon } from '../../components/ui/icons'
import { createId, downloadDemoFile, formatDate, pick } from '../../features/demo/utils'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useFavourites } from '../../features/demo/useFavourites'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import type {
  Audience,
  DocumentCategory,
  DocumentItem,
} from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'
import { WriteGateNote } from '../../components/demo/writeGate'
import { useOfficialWriteGate } from '../../features/auth/useOfficialWriteGate'
import { logAdminAction } from '../../features/demo/permissions'
import { isRealModule } from '../../features/connection/cutover'
import { RealDocuments } from '../../features/connection/RealAcademic'
import { RealPage } from '../../features/connection/RealPage'
import { academicCopy } from '../../features/connection/academicCopy'

interface DocumentDraft {
  titleFr: string
  titleAr: string
  descriptionFr: string
  descriptionAr: string
  category: DocumentCategory
  audience: Audience
  fileName: string
  pages: string
  updatedAt: string
  subjectId: string
  chapterId: string
  semester: string
  yearId: string
}

const emptyDraft = (): DocumentDraft => ({
  titleFr: '',
  titleAr: '',
  descriptionFr: '',
  descriptionAr: '',
  category: 'guide',
  audience: 'all',
  fileName: 'document-demo.pdf',
  pages: '2',
  updatedAt: new Date().toISOString().slice(0, 10),
  subjectId: '',
  chapterId: '',
  semester: '',
  yearId: '',
})

function DemoDocumentsPage() {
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
      targetType: 'document',
      targetId,
      targetLabel,
    })
  }
  const collection = useDemoCollection('documents')
  const subjects = useDemoCollection('subjects')
  const chapters = useDemoCollection('chapters')
  const years = useDemoCollection('academicYears')
  const favourites = useFavourites()
  // Lot 5 deep links: /modules/documents?subject=…&chapter=…&semester=…&year=…&q=…
  const [searchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('q') ?? '')
  const [category, setCategory] = useState<string>(
    searchParams.get('category') ?? 'all',
  )
  const [audience, setAudience] = useState<string>('all')
  const [subjectId, setSubjectId] = useState<string>(
    searchParams.get('subject') ?? 'all',
  )
  const [chapterId, setChapterId] = useState<string>(
    searchParams.get('chapter') ?? 'all',
  )
  const [semester, setSemester] = useState<string>(
    searchParams.get('semester') ?? 'all',
  )
  const [yearId, setYearId] = useState<string>(
    searchParams.get('year') ?? 'all',
  )
  const resetFilters = () => {
    setSearch('')
    setCategory('all')
    setAudience('all')
    setSubjectId('all')
    setChapterId('all')
    setSemester('all')
    setYearId('all')
  }
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<DocumentItem | null>(null)
  const [draft, setDraft] = useState<DocumentDraft>(emptyDraft)
  const [formError, setFormError] = useState('')
  const [preview, setPreview] = useState<DocumentItem | null>(null)
  const [deleting, setDeleting] = useState<DocumentItem | null>(null)
  const [saved, setSaved] = useState(false)

  usePageTitle(copy.documents.title)

  const subjectName = (id?: string) => {
    if (!id) return null
    const item = subjects.items.find((entry) => entry.id === id)
    return item ? pick(item.name, language) : null
  }
  const chapterTitle = (id?: string) => {
    if (!id) return null
    const item = chapters.items.find((entry) => entry.id === id)
    return item ? pick(item.title, language) : null
  }
  const yearLabel = (id?: string) => {
    if (!id) return null
    return years.items.find((entry) => entry.id === id)?.label ?? null
  }
  const chapterOptions = chapters.items.filter(
    (item) => subjectId === 'all' || item.subjectId === subjectId,
  )

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return collection.items
      .filter((item) => {
        if (category !== 'all' && item.category !== category) return false
        if (audience !== 'all' && item.audience !== audience) return false
        if (subjectId !== 'all' && item.subjectId !== subjectId) return false
        if (chapterId !== 'all' && item.chapterId !== chapterId) return false
        if (semester !== 'all' && item.semester !== Number(semester))
          return false
        if (yearId !== 'all' && item.yearId !== yearId) return false
        if (!query) return true
        return [
          item.title.fr,
          item.title.ar,
          item.description.fr,
          item.description.ar,
          item.fileName,
          item.subjectId
            ? (subjects.items.find((entry) => entry.id === item.subjectId)
                ?.name[language] ?? '')
            : '',
        ]
          .join(' ')
          .toLowerCase()
          .includes(query)
      })
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
  }, [
    collection.items,
    search,
    category,
    audience,
    subjectId,
    chapterId,
    semester,
    yearId,
    subjects.items,
    language,
  ])

  const openCreate = () => {
    if (!gate.canWrite) return
    setEditing(null)
    setDraft(emptyDraft())
    setFormError('')
    setEditorOpen(true)
  }

  const openEdit = (item: DocumentItem) => {
    if (!gate.canWrite) return
    setEditing(item)
    setDraft({
      titleFr: item.title.fr,
      titleAr: item.title.ar,
      descriptionFr: item.description.fr,
      descriptionAr: item.description.ar,
      category: item.category,
      audience: item.audience,
      fileName: item.fileName,
      pages: String(item.pages),
      updatedAt: item.updatedAt,
      subjectId: item.subjectId ?? '',
      chapterId: item.chapterId ?? '',
      semester: item.semester ? String(item.semester) : '',
      yearId: item.yearId ?? '',
    })
    setFormError('')
    setEditorOpen(true)
  }

  const handleSave = async () => {
    if (!gate.canWrite) return
    if (
      !draft.titleFr.trim() ||
      !draft.titleAr.trim() ||
      !draft.descriptionFr.trim() ||
      !draft.descriptionAr.trim() ||
      !draft.fileName.trim()
    ) {
      setFormError(copy.common.required)
      return
    }

    const payload = {
      title: { fr: draft.titleFr.trim(), ar: draft.titleAr.trim() },
      description: {
        fr: draft.descriptionFr.trim(),
        ar: draft.descriptionAr.trim(),
      },
      category: draft.category,
      audience: draft.audience,
      fileName: draft.fileName.trim(),
      pages: Number(draft.pages) || 1,
      updatedAt: draft.updatedAt,
      subjectId: draft.subjectId || undefined,
      chapterId: draft.chapterId || undefined,
      semester: draft.semester ? Number(draft.semester) : undefined,
      yearId: draft.yearId || undefined,
    }

    if (editing) {
      await collection.update(editing.id, payload)
      auditWrite('academic_updated', editing.id, payload.title.fr)
    } else {
      const id = createId('doc')
      await collection.create({ id, ...payload })
      auditWrite('academic_created', id, payload.title.fr)
    }

    setEditorOpen(false)
    setSaved(true)
  }

  const download = (item: DocumentItem) => {
    downloadDemoFile(
      item.fileName,
      pick(item.title, language),
      [
        `${copy.common.category} : ${copy.documents.categories[item.category]}`,
        `${copy.announcements.fields.audience} : ${copy.announcements.audiences[item.audience]}`,
        `${copy.documents.fields.pages} : ${item.pages}`,
        `${copy.common.date} : ${formatDate(item.updatedAt, language)}`,
        ...(subjectName(item.subjectId)
          ? [`${copy.documents.fields.subject} : ${subjectName(item.subjectId)}`]
          : []),
        ...(chapterTitle(item.chapterId)
          ? [`${copy.documents.fields.chapter} : ${chapterTitle(item.chapterId)}`]
          : []),
        ...(item.semester
          ? [`${copy.documents.fields.semester} : S${item.semester}`]
          : []),
        ...(yearLabel(item.yearId)
          ? [`${copy.documents.fields.year} : ${yearLabel(item.yearId)}`]
          : []),
        '',
        pick(item.description, language),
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

  return (
    <DemoPage
      title={copy.documents.title}
      description={copy.documents.description}
      actions={
        gate.canWrite ? (
          <Button onClick={openCreate}>{copy.documents.add}</Button>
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
        placeholder={copy.documents.searchPlaceholder}
        resultCount={filtered.length}
      >
        <DemoFilterSelect
          label={copy.common.category}
          value={category}
          onChange={setCategory}
          options={[
            { value: 'all', label: `${copy.common.category} — ${copy.common.all}` },
            ...Object.entries(copy.documents.categories).map(([value, label]) => ({
              value,
              label,
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.announcements.fields.audience}
          value={audience}
          onChange={setAudience}
          options={[
            { value: 'all', label: `${copy.announcements.fields.audience} — ${copy.common.all}` },
            // `audiences` already contains `all` — filter it out so the
            // key `all` appears only once (QA-CON-01/02: duplicate React key).
            ...Object.entries(copy.announcements.audiences)
              .filter(([value]) => value !== 'all')
              .map(([value, label]) => ({
                value,
                label,
              })),
          ]}
        />
        <DemoFilterSelect
          label={copy.documents.fields.subject}
          value={subjectId}
          onChange={(value) => {
            setSubjectId(value)
            setChapterId('all')
          }}
          options={[
            { value: 'all', label: `${copy.documents.fields.subject} — ${copy.common.all}` },
            ...subjects.items.map((item) => ({
              value: item.id,
              label: pick(item.name, language),
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.documents.fields.chapter}
          value={chapterId}
          onChange={setChapterId}
          options={[
            { value: 'all', label: `${copy.documents.fields.chapter} — ${copy.common.all}` },
            ...chapterOptions.map((item) => ({
              value: item.id,
              label: pick(item.title, language),
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.documents.fields.semester}
          value={semester}
          onChange={setSemester}
          options={[
            { value: 'all', label: `${copy.documents.fields.semester} — ${copy.common.all}` },
            ...[1, 2, 3, 4, 5, 6].map((value) => ({
              value: String(value),
              label: `S${value}`,
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.documents.fields.year}
          value={yearId}
          onChange={setYearId}
          options={[
            { value: 'all', label: `${copy.documents.fields.year} — ${copy.common.all}` },
            ...years.items.map((item) => ({
              value: item.id,
              label: item.label,
            })),
          ]}
        />
        <Button variant="outline" size="sm" onClick={resetFilters}>
          {copy.common.resetFilters}
        </Button>
      </DemoToolbar>

      {saved ? (
        <p
          role="status"
          className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
        >
          {copy.common.saved}
        </p>
      ) : null}

      <div className="mt-6">
        {collection.loading ||
        subjects.loading ||
        chapters.loading ||
        years.loading ||
        favourites.loading ? (
          <DemoLoading />
        ) : collection.error ||
          subjects.error ||
          chapters.error ||
          years.error ||
          favourites.error ? (
          <DemoError
            onRetry={() => {
              collection.reload()
              subjects.reload()
              chapters.reload()
              years.reload()
              favourites.reload()
            }}
          />
        ) : filtered.length === 0 ? (
          <DemoEmpty
            title={copy.documents.emptyTitle}
            description={copy.documents.emptyText}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => (
              <Card key={item.id} className="flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex size-11 items-center justify-center rounded-2xl bg-campus-blue/10 text-[11px] font-extrabold text-campus-blue">
                    {item.fileName.split('.').pop()?.toUpperCase() ?? 'PDF'}
                  </span>
                  <Badge tone="neutral">
                    {copy.documents.categories[item.category]}
                  </Badge>
                </div>
                <h2 className="mt-3 text-base font-bold leading-snug text-campus-navy">
                  {pick(item.title, language)}
                </h2>
                <p className="mt-2 flex-1 text-sm leading-6 text-campus-navy/60">
                  {pick(item.description, language)}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-campus-navy/50">
                  {subjectName(item.subjectId) && item.subjectId ? (
                    <Link
                      to={`/cours/${item.subjectId}`}
                      className="rounded-full bg-campus-surface px-2.5 py-1 font-semibold text-campus-blue hover:bg-campus-blue/10"
                    >
                      {subjectName(item.subjectId)} →
                    </Link>
                  ) : null}
                  {chapterTitle(item.chapterId) ? (
                    <span className="rounded-full bg-campus-surface px-2.5 py-1 font-semibold">
                      {chapterTitle(item.chapterId)}
                    </span>
                  ) : null}
                  {item.semester ? (
                    <span className="rounded-full bg-campus-surface px-2.5 py-1 font-semibold">
                      {copy.documents.fields.semester} S{item.semester}
                    </span>
                  ) : null}
                  {yearLabel(item.yearId) ? (
                    <span className="rounded-full bg-campus-surface px-2.5 py-1 font-semibold">
                      {yearLabel(item.yearId)}
                    </span>
                  ) : null}
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <dt className="text-campus-navy/40">{copy.common.date}</dt>
                    <dd className="mt-0.5 font-semibold text-campus-navy/70">
                      {formatDate(item.updatedAt, language)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-campus-navy/40">{copy.documents.fields.pages}</dt>
                    <dd className="mt-0.5 font-semibold text-campus-navy/70">
                      {item.pages}
                    </dd>
                  </div>
                </dl>
                <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-campus-navy/10 pt-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setPreview(item)}
                  >
                    {copy.common.preview}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => download(item)}
                  >
                    {copy.common.download} · {copy.common.demoBadge} (.txt)
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-pressed={favourites.isFavourite('document', item.id)}
                    aria-label={
                      favourites.isFavourite('document', item.id)
                        ? copy.favourites.removeFavourite
                        : copy.favourites.addFavourite
                    }
                    onClick={() => void favourites.toggle('document', item.id)}
                  >
                    <HeartIcon
                      className={
                        favourites.isFavourite('document', item.id)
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
        {copy.documents.downloadNote}
      </p>

      <Modal
        open={Boolean(preview)}
        title={preview ? pick(preview.title, language) : ''}
        description={preview ? preview.fileName : ''}
        onClose={() => setPreview(null)}
        closeLabel={copy.common.close}
        size="lg"
        footer={
          preview ? (
            <>
              <Button variant="outline" onClick={() => setPreview(null)}>
                {copy.common.close}
              </Button>
              <Button onClick={() => download(preview)}>
                {copy.common.download} · {copy.common.demoBadge} (.txt)
              </Button>
            </>
          ) : null
        }
      >
        {preview ? (
          <div className="rounded-2xl border border-campus-navy/10 bg-campus-surface p-5">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-campus-blue rtl:tracking-normal">
              {copy.common.preview}
            </p>
            <h3 className="mt-2 text-xl font-bold text-campus-navy">
              {pick(preview.title, language)}
            </h3>
            <p className="mt-3 text-sm leading-7 text-campus-navy/70">
              {pick(preview.description, language)}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-campus-navy/10 bg-campus-white p-4 text-sm">
              <p>
                <span className="block text-xs text-campus-navy/45">
                  {copy.common.category}
                </span>
                {copy.documents.categories[preview.category]}
              </p>
              <p>
                <span className="block text-xs text-campus-navy/45">
                  {copy.documents.fields.pages}
                </span>
                {preview.pages}
              </p>
            </div>
            <p className="mt-4 text-xs leading-6 text-campus-navy/50">
              {copy.documents.downloadNote}
            </p>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={editorOpen}
        title={editing ? copy.documents.edit : copy.documents.add}
        description={copy.common.demoActionNote}
        onClose={() => setEditorOpen(false)}
        closeLabel={copy.common.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditorOpen(false)}>
              {copy.common.cancel}
            </Button>
            <Button type="submit" form="document-form">
              {copy.common.save}
            </Button>
          </>
        }
      >
        <form
          id="document-form"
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
          <TextareaField
            label={copy.announcements.fields.bodyFr}
            value={draft.descriptionFr}
            rows={3}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                descriptionFr: event.target.value,
              }))
            }
            required
          />
          <TextareaField
            label={copy.announcements.fields.bodyAr}
            value={draft.descriptionAr}
            rows={3}
            dir="rtl"
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                descriptionAr: event.target.value,
              }))
            }
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label={copy.common.category}
              value={draft.category}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  category: event.target.value as DocumentCategory,
                }))
              }
              options={Object.entries(copy.documents.categories).map(
                ([value, label]) => ({ value, label }),
              )}
            />
            <SelectField
              label={copy.announcements.fields.audience}
              value={draft.audience}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  audience: event.target.value as Audience,
                }))
              }
              options={Object.entries(copy.announcements.audiences).map(
                ([value, label]) => ({ value, label }),
              )}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label={copy.documents.fields.subject}
              value={draft.subjectId}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  subjectId: event.target.value,
                  chapterId: '',
                }))
              }
              options={[
                { value: '', label: copy.common.none },
                ...subjects.items.map((item) => ({
                  value: item.id,
                  label: pick(item.name, language),
                })),
              ]}
            />
            <SelectField
              label={copy.documents.fields.chapter}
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
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label={copy.documents.fields.semester}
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
            <SelectField
              label={copy.documents.fields.year}
              value={draft.yearId}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  yearId: event.target.value,
                }))
              }
              options={[
                { value: '', label: copy.common.none },
                ...years.items.map((item) => ({
                  value: item.id,
                  label: item.label,
                })),
              ]}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              label={copy.documents.fields.fileName}
              value={draft.fileName}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  fileName: event.target.value,
                }))
              }
              required
            />
            <FormField
              label={copy.documents.fields.pages}
              type="number"
              min={1}
              value={draft.pages}
              onChange={(event) =>
                setDraft((current) => ({ ...current, pages: event.target.value }))
              }
            />
            <FormField
              label={copy.documents.fields.updatedAt}
              type="date"
              value={draft.updatedAt}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  updatedAt: event.target.value,
                }))
              }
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
          // LOT1-NEW-02 — deleting a favourited document also removes its
          // favourites entry, otherwise it survives as an orphan in the
          // `favourites` collection (same motif as D14-10 for posts).
          void favourites.removeByItem('document', deleting.id)
          setDeleting(null)
        }}
      />
    </DemoPage>
  )
}

export default function DocumentsPage() {
  const { language } = useDemoCopy()
  const copy = academicCopy[language]
  // Lot A cut-over: real mode serves Supabase data, never the demo store.
  if (isRealModule('documents')) {
    return (
      <RealPage title={copy.documents.title} description={copy.documents.description}>
        <RealDocuments />
      </RealPage>
    )
  }
  return <DemoDocumentsPage />
}
