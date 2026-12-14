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
import { createId, formatDate, pick } from '../../features/demo/utils'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import type {
  LostFoundCategory,
  LostFoundItem,
  LostFoundStatus,
  LostFoundType,
} from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'
import { isRealModule } from '../../features/connection/cutover'
import { campusLifeCopy } from '../../features/connection/campusLifeCopy'
import { RealLostFound } from '../../features/connection/RealCampusLife'
import { RealPage } from '../../features/connection/RealPage'

interface LostFoundDraft {
  titleFr: string
  titleAr: string
  descriptionFr: string
  descriptionAr: string
  type: LostFoundType
  category: LostFoundCategory
  location: string
  reportedAt: string
  status: LostFoundStatus
  contact: string
}

/**
 * D7 — contact shapes: an email renders as a mailto: link, a phone
 * number as a tel: link, anything else as plain text. Seeded items
 * carry no contact at all (empty string): the old default was a dead
 * `.invalid` address that could never receive mail.
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^\+?[0-9][0-9\s().-]*$/

const emptyDraft = (): LostFoundDraft => ({
  titleFr: '',
  titleAr: '',
  descriptionFr: '',
  descriptionAr: '',
  type: 'lost',
  category: 'other',
  location: '',
  reportedAt: new Date().toISOString().slice(0, 10),
  status: 'open',
  contact: '',
})

function DemoLostFoundPage() {
  const { language, copy } = useDemoCopy()
  const collection = useDemoCollection('lostFound')
  const [search, setSearch] = useState('')
  const [type, setType] = useState('all')
  const [category, setCategory] = useState('all')
  const [status, setStatus] = useState('all')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<LostFoundItem | null>(null)
  const [draft, setDraft] = useState<LostFoundDraft>(emptyDraft)
  const [formError, setFormError] = useState('')
  const [deleting, setDeleting] = useState<LostFoundItem | null>(null)
  const [saved, setSaved] = useState(false)

  usePageTitle(copy.lostFound.title)

  // D7 — render the contact as what it actually is. An empty contact
  // is an honest empty state, never a dead address.
  const contactNode = (contact: string) => {
    const value = contact.trim()
    if (!value) {
      return (
        <span className="font-normal text-campus-navy/45">
          {language === 'ar' ? 'لا توجد جهة اتصال' : 'Aucun contact fourni'}
        </span>
      )
    }
    if (EMAIL_RE.test(value)) {
      return (
        <a
          href={`mailto:${value}`}
          className="text-campus-blue hover:underline"
        >
          {value}
        </a>
      )
    }
    if (PHONE_RE.test(value) && value.replace(/\D/g, '').length >= 6) {
      return (
        <a
          href={`tel:${value.replace(/[^+0-9]/g, '')}`}
          className="text-campus-blue hover:underline"
        >
          {value}
        </a>
      )
    }
    return <>{value}</>
  }

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return collection.items
      .filter((item) => {
        if (type !== 'all' && item.type !== type) return false
        if (category !== 'all' && item.category !== category) return false
        if (status !== 'all' && item.status !== status) return false
        if (!query) return true
        return [
          item.title.fr,
          item.title.ar,
          item.description.fr,
          item.description.ar,
          item.location,
        ]
          .join(' ')
          .toLowerCase()
          .includes(query)
      })
      .sort((left, right) => {
        if (left.status !== right.status)
          return left.status === 'open' ? -1 : 1
        return right.reportedAt.localeCompare(left.reportedAt)
      })
  }, [collection.items, search, type, category, status])

  const openCreate = () => {
    setEditing(null)
    setDraft(emptyDraft())
    setFormError('')
    setEditorOpen(true)
  }

  const openEdit = (item: LostFoundItem) => {
    setEditing(item)
    setDraft({
      titleFr: item.title.fr,
      titleAr: item.title.ar,
      descriptionFr: item.description.fr,
      descriptionAr: item.description.ar,
      type: item.type,
      category: item.category,
      location: item.location,
      reportedAt: item.reportedAt,
      status: item.status,
      contact: item.contact,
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
      !draft.location.trim()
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
      category: draft.category,
      location: draft.location.trim(),
      reportedAt: draft.reportedAt,
      status: draft.status,
      contact: draft.contact.trim(),
    }

    if (editing) await collection.update(editing.id, payload)
    else await collection.create({ id: createId('lf'), ...payload })

    setEditorOpen(false)
    setSaved(true)
  }

  return (
    <DemoPage
      title={copy.lostFound.title}
      description={copy.lostFound.description}
      actions={<Button onClick={openCreate}>{copy.lostFound.add}</Button>}
    >
      <DemoToolbar
        search={search}
        onSearchChange={setSearch}
        placeholder={copy.lostFound.searchPlaceholder}
        resultCount={filtered.length}
      >
        <DemoFilterSelect
          label={copy.common.type}
          value={type}
          onChange={setType}
          options={[
            { value: 'all', label: `${copy.common.type} — ${copy.common.all}` },
            ...Object.entries(copy.lostFound.types).map(([value, label]) => ({
              value,
              label,
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.common.category}
          value={category}
          onChange={setCategory}
          options={[
            { value: 'all', label: `${copy.common.category} — ${copy.common.all}` },
            ...Object.entries(copy.lostFound.categories).map(([value, label]) => ({
              value,
              label,
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.common.status}
          value={status}
          onChange={setStatus}
          options={[
            { value: 'all', label: `${copy.common.status} — ${copy.common.all}` },
            ...Object.entries(copy.lostFound.statuses).map(([value, label]) => ({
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
        {collection.loading ? (
          <DemoLoading />
        ) : collection.error ? (
          <DemoError onRetry={collection.reload} />
        ) : filtered.length === 0 ? (
          <DemoEmpty
            title={copy.lostFound.emptyTitle}
            description={copy.lostFound.emptyText}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => (
              <Card
                key={item.id}
                className="flex flex-col p-5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={item.type === 'lost' ? 'accent' : 'teal'}>
                    {copy.lostFound.types[item.type]}
                  </Badge>
                  <Badge tone="neutral">
                    {copy.lostFound.categories[item.category]}
                  </Badge>
                  <Badge
                    tone={item.status === 'open' ? 'blue' : 'neutral'}
                    className="ms-auto"
                  >
                    {copy.lostFound.statuses[item.status]}
                  </Badge>
                </div>
                <h2 className="mt-3 text-base font-bold leading-snug text-campus-navy">
                  {pick(item.title, language)}
                </h2>
                <p className="mt-2 flex-1 text-sm leading-6 text-campus-navy/60">
                  {pick(item.description, language)}
                </p>
                <dl className="mt-3 grid gap-1.5 text-xs">
                  <div className="flex gap-1">
                    <dt className="text-campus-navy/40">
                      {copy.lostFound.fields.location} :
                    </dt>
                    <dd className="font-semibold text-campus-navy/70">
                      {item.location}
                    </dd>
                  </div>
                  <div className="flex gap-1">
                    <dt className="text-campus-navy/40">
                      {copy.lostFound.fields.reportedAt} :
                    </dt>
                    <dd className="font-semibold text-campus-navy/70">
                      {formatDate(item.reportedAt, language)}
                    </dd>
                  </div>
                  <div className="flex gap-1">
                    <dt className="text-campus-navy/40">
                      {copy.lostFound.fields.contact} :
                    </dt>
                    <dd className="min-w-0 break-words font-semibold text-campus-navy/70">
                      {contactNode(item.contact)}
                    </dd>
                  </div>
                </dl>
                <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-campus-navy/10 pt-3">
                  {item.status === 'open' ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        void collection.update(item.id, { status: 'resolved' })
                        setSaved(true)
                      }}
                    >
                      {copy.lostFound.markResolved}
                    </Button>
                  ) : null}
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
        {copy.lostFound.privacyNote}
      </p>

      <Modal
        open={editorOpen}
        title={editing ? copy.lostFound.edit : copy.lostFound.add}
        description={copy.common.demoActionNote}
        onClose={() => setEditorOpen(false)}
        closeLabel={copy.common.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditorOpen(false)}>
              {copy.common.cancel}
            </Button>
            <Button type="submit" form="lostfound-form">
              {copy.common.save}
            </Button>
          </>
        }
      >
        <form
          id="lostfound-form"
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
                  type: event.target.value as LostFoundType,
                }))
              }
              options={Object.entries(copy.lostFound.types).map(
                ([value, label]) => ({ value, label }),
              )}
            />
            <SelectField
              label={copy.common.category}
              value={draft.category}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  category: event.target.value as LostFoundCategory,
                }))
              }
              options={Object.entries(copy.lostFound.categories).map(
                ([value, label]) => ({ value, label }),
              )}
            />
          </div>
          <FormField
            label={copy.lostFound.fields.location}
            value={draft.location}
            onChange={(event) =>
              setDraft((current) => ({ ...current, location: event.target.value }))
            }
            required
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              label={copy.lostFound.fields.reportedAt}
              type="date"
              value={draft.reportedAt}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  reportedAt: event.target.value,
                }))
              }
            />
            <SelectField
              label={copy.common.status}
              value={draft.status}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  status: event.target.value as LostFoundStatus,
                }))
              }
              options={Object.entries(copy.lostFound.statuses).map(
                ([value, label]) => ({ value, label }),
              )}
            />
            <FormField
              label={copy.lostFound.fields.contact}
              value={draft.contact}
              placeholder={
                language === 'ar'
                  ? 'مثال: prenom.nom@exemple.tn — مرئي لجميع الزوار'
                  : 'ex. prenom.nom@exemple.tn — visible par tous les visiteurs'
              }
              hint={
                language === 'ar'
                  ? 'ستكون جهة الاتصال هذه مرئية لجميع الزوار: أدرج فقط ما تقبل أن يكون علنيًا.'
                  : 'Ce contact sera visible par tous les visiteurs : n’indiquez que ce que vous acceptez de rendre public.'
              }
              onChange={(event) =>
                setDraft((current) => ({ ...current, contact: event.target.value }))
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

export default function LostFoundPage() {
  const { language } = useDemoCopy()
  const copy = campusLifeCopy[language]
  // Lot G cut-over: real mode serves Supabase campus life (SQL 17),
  // never the demo store. Demo Mode keeps the labelled local demo.
  if (isRealModule('lostFound')) {
    return (
      <RealPage title={copy.lostFoundTitle} description={copy.lostFoundDescription}>
        <RealLostFound />
      </RealPage>
    )
  }
  return <DemoLostFoundPage />
}
