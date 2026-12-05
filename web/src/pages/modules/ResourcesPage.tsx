import { useState } from 'react'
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
import type { ResourceItem, ResourceType } from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'

interface ResourceDraft {
  titleFr: string
  titleAr: string
  descriptionFr: string
  descriptionAr: string
  type: ResourceType
  subjectId: string
  levelId: string
  fileType: ResourceItem['fileType']
  size: string
  downloads: string
}

const emptyDraft: ResourceDraft = {
  titleFr: '',
  titleAr: '',
  descriptionFr: '',
  descriptionAr: '',
  type: 'course',
  subjectId: '',
  levelId: '',
  fileType: 'PDF',
  size: '1 Mo',
  downloads: '0',
}

const typeTone: Record<ResourceType, 'blue' | 'teal' | 'accent' | 'navy' | 'neutral'> = {
  course: 'blue',
  td: 'teal',
  tp: 'accent',
  exam: 'navy',
  correction: 'neutral',
}

export default function ResourcesPage({ coursesView = false }: { coursesView?: boolean }) {
  const { language, copy } = useDemoCopy()
  const collection = useDemoCollection('resources')
  const subjects = useDemoCollection('subjects')
  const levels = useDemoCollection('levels')
  const favourites = useFavourites()

  const [search, setSearch] = useState('')
  const [type, setType] = useState('all')
  const [levelId, setLevelId] = useState('all')
  const [subjectId, setSubjectId] = useState('all')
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

  const query = search.trim().toLowerCase()
  const filtered = collection.items
    .filter((item) => {
      if (type !== 'all' && item.type !== type) return false
      if (levelId !== 'all' && item.levelId !== levelId) return false
      if (subjectId !== 'all' && item.subjectId !== subjectId) return false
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

  const openCreate = () => {
    setEditing(null)
    setDraft({
      ...emptyDraft,
      subjectId: subjects.items[0]?.id ?? '',
      levelId: levels.items[0]?.id ?? '',
    })
    setFormError('')
    setEditorOpen(true)
  }

  const openEdit = (item: ResourceItem) => {
    setEditing(item)
    setDraft({
      titleFr: item.title.fr,
      titleAr: item.title.ar,
      descriptionFr: item.description.fr,
      descriptionAr: item.description.ar,
      type: item.type,
      subjectId: item.subjectId,
      levelId: item.levelId,
      fileType: item.fileType,
      size: item.size,
      downloads: String(item.downloads),
    })
    setFormError('')
    setEditorOpen(true)
  }

  const handleSave = async () => {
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

    const payload = {
      title: { fr: draft.titleFr.trim(), ar: draft.titleAr.trim() },
      description: {
        fr: draft.descriptionFr.trim(),
        ar: draft.descriptionAr.trim(),
      },
      type: draft.type,
      subjectId: draft.subjectId,
      levelId: draft.levelId,
      fileType: draft.fileType,
      size: draft.size.trim() || '1 Mo',
      downloads: Number(draft.downloads) || 0,
      updatedAt: new Date().toISOString().slice(0, 10),
    }

    if (editing) await collection.update(editing.id, payload)
    else await collection.create({ id: createId('res'), ...payload })

    setEditorOpen(false)
    setSaved(true)
  }

  const download = (item: ResourceItem) => {
    downloadDemoFile(
      `${item.title.fr.replace(/\s+/g, '-').toLowerCase()}.pdf`,
      pick(item.title, language),
      [
        `Matière : ${subjectName(item.subjectId)}`,
        `Niveau : ${levelName(item.levelId)}`,
        `Type : ${copy.resources.types[item.type]}`,
        `Mise à jour : ${formatDate(item.updatedAt, language)}`,
        '',
        pick(item.description, language),
      ],
    )
  }

  const loading =
    collection.loading ||
    subjects.loading ||
    levels.loading ||
    favourites.loading
  const error =
    collection.error || subjects.error || levels.error || favourites.error
  const reload = () => {
    collection.reload()
    subjects.reload()
    levels.reload()
    favourites.reload()
  }

  return (
    <DemoPage
      title={coursesView ? copy.courses.title : copy.resources.title}
      description={
        coursesView ? copy.courses.description : copy.resources.description
      }
      actions={<Button onClick={openCreate}>{copy.resources.add}</Button>}
    >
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
          onChange={setSubjectId}
          options={[
            { value: 'all', label: `${copy.resources.fields.subject} — ${copy.common.all}` },
            ...subjects.items.map((item) => ({
              value: item.id,
              label: pick(item.name, language),
            })),
          ]}
        />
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
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => (
              <Card key={item.id} className="flex flex-col p-5">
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
                  <span className="rounded-full bg-campus-surface px-2.5 py-1 font-semibold">
                    {subjectName(item.subjectId)}
                  </span>
                  <span className="rounded-full bg-campus-surface px-2.5 py-1 font-semibold">
                    {levelName(item.levelId)}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 text-xs text-campus-navy/45">
                  <span>
                    {item.size} · {formatNumber(item.downloads, language)}{' '}
                    {copy.resources.fields.downloads.toLowerCase()}
                  </span>
                  <span>{formatDate(item.updatedAt, language)}</span>
                </div>
                <div className="mt-4 flex items-center gap-1 border-t border-campus-navy/10 pt-3">
                  <Button variant="ghost" size="sm" onClick={() => download(item)}>
                    {copy.common.download}
                  </Button>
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
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <p className="mt-4 text-xs text-campus-navy/45">
        {copy.resources.downloadNote}
      </p>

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
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={copy.resources.fields.size}
              value={draft.size}
              onChange={(event) =>
                setDraft((current) => ({ ...current, size: event.target.value }))
              }
            />
            <FormField
              label={copy.resources.fields.downloads}
              type="number"
              min={0}
              value={draft.downloads}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  downloads: event.target.value,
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
          if (!deleting) return
          void collection.remove(deleting.id)
          setDeleting(null)
        }}
      />
    </DemoPage>
  )
}
