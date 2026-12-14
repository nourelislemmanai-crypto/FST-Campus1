import { useState } from 'react'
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
import {
  createId,
  downloadDemoFile,
  formatDate,
  formatNumber,
  pick,
} from '../../features/demo/utils'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useFavourites } from '../../features/demo/useFavourites'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { subjectCompletion } from '../../features/demo/progressUtils'
import type {
  Chapter,
  ResourceItem,
  ResourceType,
} from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'
import { WriteGateNote } from '../../components/demo/writeGate'
import { useOfficialWriteGate } from '../../features/auth/useOfficialWriteGate'
import { logAdminAction } from '../../features/demo/permissions'
import { isRealModule } from '../../features/connection/cutover'
import { RealResources, RealSubjects } from '../../features/connection/RealAcademic'
import { RealPage } from '../../features/connection/RealPage'
import { academicCopy } from '../../features/connection/academicCopy'

interface ResourceDraft {
  titleFr: string
  titleAr: string
  descriptionFr: string
  descriptionAr: string
  type: ResourceType
  subjectId: string
  chapterId: string
  levelId: string
  fileType: ResourceItem['fileType']
  size: string
  url: string
  yearId: string
  specialtyId: string
}

const emptyDraft: ResourceDraft = {
  titleFr: '',
  titleAr: '',
  descriptionFr: '',
  descriptionAr: '',
  type: 'course',
  subjectId: '',
  chapterId: '',
  levelId: '',
  fileType: 'PDF',
  size: '1 Mo',
  url: '',
  yearId: '',
  specialtyId: '',
}

const typeTone: Record<ResourceType, 'blue' | 'teal' | 'accent' | 'navy' | 'neutral'> = {
  course: 'blue',
  td: 'teal',
  tp: 'accent',
  exam: 'navy',
  correction: 'neutral',
  video: 'teal',
  external: 'accent',
}

function DemoResourcesPage({ coursesView = false }: { coursesView?: boolean }) {
  const { language, copy } = useDemoCopy()
  // Lot 8: official-content writes are role/permission gated;
  // reading stays open for demo exploration.
  const gate = useOfficialWriteGate('teacherOrAdmin')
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
      targetType: 'resource',
      targetId,
      targetLabel,
    })
  }
  const collection = useDemoCollection('resources')
  const subjects = useDemoCollection('subjects')
  const levels = useDemoCollection('levels')
  const years = useDemoCollection('academicYears')
  const specialties = useDemoCollection('specialties')
  const chapters = useDemoCollection('chapters')
  const tasks = useDemoCollection('studyTasks')
  const decks = useDemoCollection('flashcardDecks')
  const cards = useDemoCollection('flashcards')
  const favourites = useFavourites()

  // Lot 5 deep links: ?subject=…&chapter=…&semester=…&year=…&type=…&q=…
  const [searchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('q') ?? '')
  const [type, setType] = useState(searchParams.get('type') ?? 'all')
  const [levelId, setLevelId] = useState('all')
  const [subjectId, setSubjectId] = useState(
    searchParams.get('subject') ?? 'all',
  )
  const [chapterId, setChapterId] = useState(
    searchParams.get('chapter') ?? 'all',
  )
  const [yearId, setYearId] = useState(searchParams.get('year') ?? 'all')
  const [specialtyId, setSpecialtyId] = useState('all')
  const [semester, setSemester] = useState(
    searchParams.get('semester') ?? 'all',
  )
  const resetFilters = () => {
    setSearch('')
    setType('all')
    setLevelId('all')
    setSubjectId('all')
    setChapterId('all')
    setYearId('all')
    setSpecialtyId('all')
    setSemester('all')
  }
  const [chapterSubjectId, setChapterSubjectId] = useState('all')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<ResourceItem | null>(null)
  const [draft, setDraft] = useState<ResourceDraft>(emptyDraft)
  const [formError, setFormError] = useState('')
  const [deleting, setDeleting] = useState<ResourceItem | null>(null)
  const [saved, setSaved] = useState(false)

  usePageTitle(coursesView ? copy.courses.title : copy.resources.title)

  const subjectName = (id: string) => {
    const item = subjects.items.find((entry) => entry.id === id)
    return item ? pick(item.name, language) : copy.common.notSpecified
  }
  const levelName = (id: string) => {
    const item = levels.items.find((entry) => entry.id === id)
    return item ? `${item.code} — ${pick(item.name, language)}` : copy.common.notSpecified
  }
  const yearLabel = (id?: string) => {
    if (!id) return null
    return years.items.find((entry) => entry.id === id)?.label ?? null
  }
  const specialtyName = (id?: string) => {
    if (!id) return null
    const item = specialties.items.find((entry) => entry.id === id)
    return item ? pick(item.name, language) : null
  }
  const subjectSemester = (id: string) =>
    subjects.items.find((entry) => entry.id === id)?.semester ?? null
  const chapterTitle = (id?: string) => {
    if (!id) return null
    const item = chapters.items.find((entry) => entry.id === id)
    return item ? pick(item.title, language) : null
  }
  const chapterOptions = chapters.items.filter(
    (item) => subjectId === 'all' || item.subjectId === subjectId,
  )

  const query = search.trim().toLowerCase()
  const filtered = collection.items
    .filter((item) => {
      if (type !== 'all' && item.type !== type) return false
      if (levelId !== 'all' && item.levelId !== levelId) return false
      if (subjectId !== 'all' && item.subjectId !== subjectId) return false
      if (chapterId !== 'all' && item.chapterId !== chapterId) return false
      if (yearId !== 'all' && item.yearId !== yearId) return false
      if (specialtyId !== 'all' && item.specialtyId !== specialtyId) return false
      if (semester !== 'all' && subjectSemester(item.subjectId) !== Number(semester))
        return false
      if (!query) return true
      return [
        item.title.fr,
        item.title.ar,
        item.description.fr,
        item.description.ar,
        subjectName(item.subjectId),
      ]
        .join(' ')
        .toLowerCase()
        .includes(query)
    })
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))

  const filteredChapters = chapters.items
    .filter(
      (item) =>
        chapterSubjectId === 'all' || item.subjectId === chapterSubjectId,
    )
    .sort((left, right) => left.order - right.order)

  const openCreate = () => {
    if (!gate.canWrite) return
    setEditing(null)
    setDraft({
      ...emptyDraft,
      subjectId: subjects.items[0]?.id ?? '',
      chapterId: '',
      levelId: levels.items[0]?.id ?? '',
      yearId: years.items[0]?.id ?? '',
      specialtyId: specialties.items[0]?.id ?? '',
    })
    setFormError('')
    setEditorOpen(true)
  }

  const openEdit = (item: ResourceItem) => {
    if (!gate.canWrite) return
    setEditing(item)
    setDraft({
      titleFr: item.title.fr,
      titleAr: item.title.ar,
      descriptionFr: item.description.fr,
      descriptionAr: item.description.ar,
      type: item.type,
      subjectId: item.subjectId,
      chapterId: item.chapterId ?? '',
      levelId: item.levelId,
      fileType: item.fileType,
      size: item.size,
      url: item.url ?? '',
      yearId: item.yearId ?? '',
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
      !draft.descriptionFr.trim() ||
      !draft.descriptionAr.trim() ||
      !draft.subjectId ||
      !draft.levelId
    ) {
      setFormError(copy.common.required)
      return
    }

    const isLink = draft.type === 'video' || draft.type === 'external'
    const payload = {
      title: { fr: draft.titleFr.trim(), ar: draft.titleAr.trim() },
      description: {
        fr: draft.descriptionFr.trim(),
        ar: draft.descriptionAr.trim(),
      },
      type: draft.type,
      subjectId: draft.subjectId,
      chapterId: draft.chapterId || undefined,
      levelId: draft.levelId,
      yearId: draft.yearId || undefined,
      specialtyId: draft.specialtyId || undefined,
      fileType: isLink ? ('LINK' as const) : draft.fileType,
      size: isLink ? '—' : draft.size.trim() || '1 Mo',
      // D1 — the count is only ever incremented by a download; the
      // editor never sets it, so an edit preserves the stored count
      // and a new resource starts at 0.
      downloads: editing ? editing.downloads : 0,
      updatedAt: new Date().toISOString().slice(0, 10),
      url: isLink ? draft.url.trim() || undefined : undefined,
    }

    if (editing) {
      await collection.update(editing.id, payload)
      auditWrite('academic_updated', editing.id, payload.title.fr)
    } else {
      const id = createId('res')
      await collection.create({ id, ...payload })
      auditWrite('academic_created', id, payload.title.fr)
    }

    setEditorOpen(false)
    setSaved(true)
  }

  const download = (item: ResourceItem) => {
    downloadDemoFile(
      `${item.title.fr.replace(/\s+/g, '-').toLowerCase()}.txt`,
      pick(item.title, language),
      [
        `${copy.resources.fields.subject} : ${subjectName(item.subjectId)}`,
        `${copy.resources.fields.level} : ${levelName(item.levelId)}`,
        `${copy.common.type} : ${copy.resources.types[item.type]}`,
        `${copy.common.date} : ${formatDate(item.updatedAt, language)}`,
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
    // D1 — the displayed counter is a real count now: every download
    // increments it in the demo store (cross-instance sync re-renders
    // the new value). It is no longer a static seed figure, and the
    // editor no longer lets anyone type an arbitrary count.
    void collection.update(item.id, { downloads: item.downloads + 1 })
  }

  const loading =
    collection.loading ||
    subjects.loading ||
    levels.loading ||
    years.loading ||
    specialties.loading ||
    chapters.loading ||
    tasks.loading ||
    decks.loading ||
    cards.loading ||
    favourites.loading
  const error =
    collection.error ||
    subjects.error ||
    levels.error ||
    years.error ||
    specialties.error ||
    chapters.error ||
    tasks.error ||
    decks.error ||
    cards.error ||
    favourites.error
  const reload = () => {
    collection.reload()
    subjects.reload()
    levels.reload()
    years.reload()
    specialties.reload()
    chapters.reload()
    tasks.reload()
    decks.reload()
    cards.reload()
    favourites.reload()
  }

  return (
    <DemoPage
      title={coursesView ? copy.courses.title : copy.resources.title}
      description={
        coursesView ? copy.courses.description : copy.resources.description
      }
      actions={
        gate.canWrite ? (
          <Button onClick={openCreate}>{copy.resources.add}</Button>
        ) : undefined
      }
    >
      <WriteGateNote
        kind="teacherOrAdmin"
        canWrite={gate.canWrite}
        permissionOff={gate.permissionOff}
      />
      {coursesView ? (
        <section aria-labelledby="subjects-heading" className="mb-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="subjects-heading"
              className="text-lg font-bold text-campus-navy"
            >
              {copy.courses.workspaceTitle}
            </h2>
            <Link
              to="/matieres"
              className="text-sm font-bold text-campus-blue hover:text-campus-navy"
            >
              {copy.courses.overviewTitle} →
            </Link>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {subjects.items.map((subject) => {
              const count = collection.items.filter(
                (item) => item.subjectId === subject.id,
              ).length
              const completion = subjectCompletion(
                subject.id,
                tasks.items,
                decks.items,
                cards.items,
              )
              return (
                <Link
                  key={subject.id}
                  to={`/cours/${subject.id}`}
                  className="group min-w-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus-blue"
                >
                  <Card className="flex h-full flex-col p-4 transition-all group-hover:-translate-y-0.5 group-hover:border-campus-blue/30">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-bold text-campus-navy">
                        {pick(subject.name, language)}
                      </span>
                      <Badge tone="blue">{subject.code}</Badge>
                    </div>
                    <p className="mt-2 text-xs font-semibold text-campus-navy/55">
                      {copy.resources.fields.semester} S{subject.semester} ·{' '}
                      {subject.credits} {copy.results.credits} ·{' '}
                      {copy.courses.resourcesCount.replace(
                        '{count}',
                        String(count),
                      )}
                    </p>
                    {completion ? (
                      <div className="mt-3">
                        <p className="text-xs font-semibold text-campus-navy/55">
                          {copy.courses.completionLabel
                            .replace('{done}', String(completion.done))
                            .replace('{total}', String(completion.total))
                            .replace('{percent}', String(completion.percent))}
                        </p>
                        <div
                          className="mt-1.5 h-2 overflow-hidden rounded-full bg-campus-navy/10"
                          role="progressbar"
                          aria-valuenow={completion.percent}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div
                            className="h-full rounded-full bg-campus-teal transition-all"
                            style={{ width: `${completion.percent}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <p className="mt-3 text-xs text-campus-navy/45">
                        {copy.courses.noCompletionData}
                      </p>
                    )}
                  </Card>
                </Link>
              )
            })}
          </div>
        </section>
      ) : null}

      <DemoToolbar
        search={search}
        onSearchChange={setSearch}
        placeholder={copy.resources.searchPlaceholder}
        resultCount={filtered.length}
      >
        <DemoFilterSelect
          label={copy.common.type}
          value={type}
          onChange={setType}
          options={[
            { value: 'all', label: `${copy.common.type} — ${copy.common.all}` },
            ...Object.entries(copy.resources.types).map(([value, label]) => ({
              value,
              label,
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.resources.fields.level}
          value={levelId}
          onChange={setLevelId}
          options={[
            { value: 'all', label: `${copy.resources.fields.level} — ${copy.common.all}` },
            ...levels.items.map((item) => ({
              value: item.id,
              label: `${item.code} — ${pick(item.name, language)}`,
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.resources.fields.subject}
          value={subjectId}
          onChange={(value) => {
            setSubjectId(value)
            setChapterId('all')
          }}
          options={[
            { value: 'all', label: `${copy.resources.fields.subject} — ${copy.common.all}` },
            ...subjects.items.map((item) => ({
              value: item.id,
              label: pick(item.name, language),
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.resources.fields.chapter}
          value={chapterId}
          onChange={setChapterId}
          options={[
            { value: 'all', label: `${copy.resources.fields.chapter} — ${copy.common.all}` },
            ...chapterOptions.map((item) => ({
              value: item.id,
              label: pick(item.title, language),
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.resources.fields.year}
          value={yearId}
          onChange={setYearId}
          options={[
            { value: 'all', label: `${copy.resources.fields.year} — ${copy.common.all}` },
            ...years.items.map((item) => ({
              value: item.id,
              label: item.label,
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.resources.fields.specialty}
          value={specialtyId}
          onChange={setSpecialtyId}
          options={[
            { value: 'all', label: `${copy.resources.fields.specialty} — ${copy.common.all}` },
            ...specialties.items.map((item) => ({
              value: item.id,
              label: pick(item.name, language),
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.resources.fields.semester}
          value={semester}
          onChange={setSemester}
          options={[
            { value: 'all', label: `${copy.resources.fields.semester} — ${copy.common.all}` },
            ...[1, 2, 3, 4, 5, 6].map((value) => ({
              value: String(value),
              label: `S${value}`,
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
            title={copy.resources.emptyTitle}
            description={copy.resources.emptyText}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => (
              <Card key={item.id} className="flex min-w-0 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex size-11 items-center justify-center rounded-2xl bg-campus-navy/10 text-[10px] font-extrabold text-campus-navy">
                    {item.fileType}
                  </span>
                  <Badge tone={typeTone[item.type]}>
                    {copy.resources.types[item.type]}
                  </Badge>
                </div>
                <h2 className="mt-3 text-base font-bold leading-snug text-campus-navy">
                  {pick(item.title, language)}
                </h2>
                <p className="mt-2 flex-1 text-sm leading-6 text-campus-navy/60">
                  {pick(item.description, language)}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-campus-navy/50">
                  <Link
                    to={`/cours/${item.subjectId}`}
                    className="rounded-full bg-campus-surface px-2.5 py-1 font-semibold text-campus-blue hover:bg-campus-blue/10"
                  >
                    {subjectName(item.subjectId)} →
                  </Link>
                  {chapterTitle(item.chapterId) ? (
                    <span className="rounded-full bg-campus-surface px-2.5 py-1 font-semibold">
                      {chapterTitle(item.chapterId)}
                    </span>
                  ) : null}
                  <span className="rounded-full bg-campus-surface px-2.5 py-1 font-semibold">
                    {levelName(item.levelId)}
                  </span>
                  {specialtyName(item.specialtyId) ? (
                    <span className="rounded-full bg-campus-surface px-2.5 py-1 font-semibold">
                      {specialtyName(item.specialtyId)}
                    </span>
                  ) : null}
                  {yearLabel(item.yearId) ? (
                    <span className="rounded-full bg-campus-surface px-2.5 py-1 font-semibold">
                      {yearLabel(item.yearId)}
                    </span>
                  ) : null}
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 text-xs text-campus-navy/45">
                  <span>
                    {item.size} · {formatNumber(item.downloads, language)}{' '}
                    {copy.resources.fields.downloads.toLowerCase()}
                  </span>
                  <span>{formatDate(item.updatedAt, language)}</span>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-campus-navy/10 pt-3">
                  {item.type === 'correction' ? (
                    <span className="px-3 py-1.5 text-sm font-semibold text-campus-navy/55">
                      {copy.courses.correctionUnavailable}
                    </span>
                  ) : item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-semibold text-campus-blue transition-colors hover:bg-campus-blue/5"
                    >
                      {copy.resources.openLink}
                    </a>
                  ) : (
                    <Button variant="ghost" size="sm" onClick={() => download(item)}>
                      {copy.common.download} · {copy.common.demoBadge} (.txt)
                    </Button>
                  )}
                  {item.type === 'correction' ? null : (
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-pressed={favourites.isFavourite('resource', item.id)}
                    aria-label={
                      favourites.isFavourite('resource', item.id)
                        ? copy.favourites.removeFavourite
                        : copy.favourites.addFavourite
                    }
                    onClick={() => void favourites.toggle('resource', item.id)}
                  >
                    <HeartIcon
                      className={
                        favourites.isFavourite('resource', item.id)
                          ? 'size-4 fill-red-500 text-red-500'
                          : 'size-4'
                      }
                    />
                  </Button>
                  )}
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
        {copy.resources.downloadNote}
      </p>

      <section aria-labelledby="chapters-heading" className="mt-10">
        <h2
          id="chapters-heading"
          className="text-xl font-bold tracking-tight text-campus-navy rtl:tracking-normal"
        >
          {copy.resources.chaptersTitle}
        </h2>
        <p className="mt-1 text-sm text-campus-navy/55">
          {copy.resources.chaptersHint}
        </p>
        <div className="mt-4 max-w-sm">
          <DemoFilterSelect
            label={copy.resources.fields.subject}
            value={chapterSubjectId}
            onChange={setChapterSubjectId}
            options={[
              { value: 'all', label: `${copy.resources.fields.subject} — ${copy.common.all}` },
              ...subjects.items.map((item) => ({
                value: item.id,
                label: pick(item.name, language),
              })),
            ]}
          />
        </div>
        {filteredChapters.length === 0 ? (
          <p className="mt-4 text-sm text-campus-navy/55">
            {copy.resources.chaptersEmpty}
          </p>
        ) : (
          <ol className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredChapters.map((chapter: Chapter) => (
              <li
                key={chapter.id}
                className="min-w-0 rounded-2xl border border-campus-navy/10 bg-campus-white p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-campus-navy/10 text-sm font-extrabold text-campus-navy">
                    {chapter.order}
                  </span>
                  <span className="text-xs font-semibold text-campus-navy/50">
                    {subjectName(chapter.subjectId)}
                  </span>
                </div>
                <p className="mt-3 text-sm font-bold text-campus-navy">
                  {pick(chapter.title, language)}
                </p>
                <p className="mt-1 text-sm leading-6 text-campus-navy/60">
                  {pick(chapter.description, language)}
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>

      <Modal
        open={editorOpen}
        title={editing ? copy.resources.edit : copy.resources.add}
        description={copy.common.demoActionNote}
        onClose={() => setEditorOpen(false)}
        closeLabel={copy.common.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditorOpen(false)}>
              {copy.common.cancel}
            </Button>
            <Button type="submit" form="resource-form">
              {copy.common.save}
            </Button>
          </>
        }
      >
        <form
          id="resource-form"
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
              label={copy.common.type}
              value={draft.type}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  type: event.target.value as ResourceType,
                }))
              }
              options={Object.entries(copy.resources.types).map(
                ([value, label]) => ({ value, label }),
              )}
            />
            <FormField
              label={copy.resources.fields.fileType}
              value={draft.fileType}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  fileType: event.target.value.toUpperCase() as ResourceItem['fileType'],
                }))
              }
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label={copy.resources.fields.subject}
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
              label={copy.resources.fields.level}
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
          <div className="grid gap-4 sm:grid-cols-3">
            <SelectField
              label={copy.resources.fields.chapter}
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
              label={copy.resources.fields.year}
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
            <SelectField
              label={copy.resources.fields.specialty}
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
          {draft.type === 'video' || draft.type === 'external' ? (
            <FormField
              label={copy.resources.fields.url}
              value={draft.url}
              dir="ltr"
              onChange={(event) =>
                setDraft((current) => ({ ...current, url: event.target.value }))
              }
            />
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={copy.resources.fields.size}
              value={draft.size}
              onChange={(event) =>
                setDraft((current) => ({ ...current, size: event.target.value }))
              }
            />
          </div>
          {draft.type === 'correction' ? (
            <p
              role="note"
              className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900"
            >
              {copy.courses.correctionNotice}
            </p>
          ) : null}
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
          // LOT1-NEW-02 — deleting a favourited resource also removes its
          // favourites entry, otherwise it survives as an orphan in the
          // `favourites` collection (same motif as D14-10 for posts).
          void favourites.removeByItem('resource', deleting.id)
          setDeleting(null)
        }}
      />
    </DemoPage>
  )
}

export default function ResourcesPage({
  coursesView = false,
}: {
  coursesView?: boolean
}) {
  const { language } = useDemoCopy()
  const copy = academicCopy[language]
  // Lot A cut-over: /cours shows real subjects, /modules/resources the
  // real resources; demo mode keeps the labelled demo pages.
  if (isRealModule('resources')) {
    return coursesView ? (
      <RealPage
        title={copy.subjects.title}
        description={copy.subjects.description}
      >
        <RealSubjects />
      </RealPage>
    ) : (
      <RealPage
        title={copy.resources.title}
        description={copy.resources.description}
      >
        <RealResources />
      </RealPage>
    )
  }
  return <DemoResourcesPage coursesView={coursesView} />
}
