import { useMemo, useState } from 'react'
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
})

export default function DocumentsPage() {
  const { language, copy } = useDemoCopy()
  const collection = useDemoCollection('documents')
  const favourites = useFavourites()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<string>('all')
  const [audience, setAudience] = useState<string>('all')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<DocumentItem | null>(null)
  const [draft, setDraft] = useState<DocumentDraft>(emptyDraft)
  const [formError, setFormError] = useState('')
  const [preview, setPreview] = useState<DocumentItem | null>(null)
  const [deleting, setDeleting] = useState<DocumentItem | null>(null)
  const [saved, setSaved] = useState(false)

  usePageTitle(copy.documents.title)

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return collection.items
      .filter((item) => {
        if (category !== 'all' && item.category !== category) return false
        if (audience !== 'all' && item.audience !== audience) return false
        if (!query) return true
        return [
          item.title.fr,
          item.title.ar,
          item.description.fr,
          item.description.ar,
          item.fileName,
        ]
          .join(' ')
          .toLowerCase()
          .includes(query)
      })
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
  }, [collection.items, search, category, audience])

  const openCreate = () => {
    setEditing(null)
    setDraft(emptyDraft())
    setFormError('')
    setEditorOpen(true)
  }

  const openEdit = (item: DocumentItem) => {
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
    }

    if (editing) await collection.update(editing.id, payload)
    else await collection.create({ id: createId('doc'), ...payload })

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
      actions={<Button onClick={openCreate}>{copy.documents.add}</Button>}
    >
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
            ...Object.entries(copy.announcements.audiences).map(([value, label]) => ({
              value,
              label,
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
        {collection.loading || favourites.loading ? (
          <DemoLoading />
        ) : collection.error || favourites.error ? (
          <DemoError
            onRetry={() => {
              collection.reload()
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
                    {copy.common.download}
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
                {copy.common.download}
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
          if (!deleting) return
          void collection.remove(deleting.id)
          setDeleting(null)
        }}
      />
    </DemoPage>
  )
}
