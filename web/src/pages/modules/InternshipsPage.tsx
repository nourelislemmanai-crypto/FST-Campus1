import { useMemo, useState } from 'react'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import { CheckboxField, SelectField, TextareaField } from '../../components/demo/Fields'
import { DemoFilterSelect, DemoToolbar } from '../../components/demo/DemoToolbar'
import { DemoPage } from '../../components/demo/DemoPage'
import { ConfirmDialog } from '../../components/demo/ConfirmDialog'
import { Modal } from '../../components/demo/Modal'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { createId, formatDate, pick } from '../../features/demo/utils'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import type {
  Internship,
  InternshipDomain,
  InternshipType,
} from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'

interface InternshipDraft {
  titleFr: string
  titleAr: string
  descriptionFr: string
  descriptionAr: string
  company: string
  domain: InternshipDomain
  location: string
  duration: string
  deadline: string
  type: InternshipType
  remote: boolean
}

const emptyDraft = (): InternshipDraft => ({
  titleFr: '',
  titleAr: '',
  descriptionFr: '',
  descriptionAr: '',
  company: '',
  domain: 'software',
  location: '',
  duration: '3 mois',
  deadline: new Date().toISOString().slice(0, 10),
  type: 'internship',
  remote: false,
})

export default function InternshipsPage() {
  const { language, copy } = useDemoCopy()
  const collection = useDemoCollection('internships')
  const [search, setSearch] = useState('')
  const [type, setType] = useState('all')
  const [domain, setDomain] = useState('all')
  const [remote, setRemote] = useState('all')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<Internship | null>(null)
  const [draft, setDraft] = useState<InternshipDraft>(emptyDraft)
  const [formError, setFormError] = useState('')
  const [deleting, setDeleting] = useState<Internship | null>(null)
  const [applying, setApplying] = useState<Internship | null>(null)
  const [application, setApplication] = useState({
    name: '',
    email: '',
    message: '',
  })
  const [applicationError, setApplicationError] = useState('')
  const [applicationSent, setApplicationSent] = useState(false)
  const [saved, setSaved] = useState(false)

  usePageTitle(copy.internships.title)

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return collection.items
      .filter((item) => {
        if (type !== 'all' && item.type !== type) return false
        if (domain !== 'all' && item.domain !== domain) return false
        if (remote === 'remote' && !item.remote) return false
        if (remote === 'onsite' && item.remote) return false
        if (!query) return true
        return [
          item.title.fr,
          item.title.ar,
          item.company,
          item.location,
          item.description.fr,
          item.description.ar,
        ]
          .join(' ')
          .toLowerCase()
          .includes(query)
      })
      .sort((left, right) => left.deadline.localeCompare(right.deadline))
  }, [collection.items, search, type, domain, remote])

  const openCreate = () => {
    setEditing(null)
    setDraft(emptyDraft())
    setFormError('')
    setEditorOpen(true)
  }

  const openEdit = (item: Internship) => {
    setEditing(item)
    setDraft({
      titleFr: item.title.fr,
      titleAr: item.title.ar,
      descriptionFr: item.description.fr,
      descriptionAr: item.description.ar,
      company: item.company,
      domain: item.domain,
      location: item.location,
      duration: item.duration,
      deadline: item.deadline,
      type: item.type,
      remote: item.remote,
    })
    setFormError('')
    setEditorOpen(true)
  }

  const handleSave = async () => {
    if (
      !draft.titleFr.trim() ||
      !draft.titleAr.trim() ||
      !draft.company.trim() ||
      !draft.descriptionFr.trim() ||
      !draft.descriptionAr.trim()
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
      company: draft.company.trim(),
      domain: draft.domain,
      location: draft.location.trim() || copy.common.notSpecified,
      duration: draft.duration.trim(),
      deadline: draft.deadline,
      type: draft.type,
      remote: draft.remote,
    }

    if (editing) await collection.update(editing.id, payload)
    else await collection.create({ id: createId('int'), ...payload })

    setEditorOpen(false)
    setSaved(true)
  }

  const openApply = (item: Internship) => {
    setApplying(item)
    setApplication({ name: '', email: '', message: '' })
    setApplicationError('')
    setApplicationSent(false)
  }

  const submitApplication = () => {
    if (
      !application.name.trim() ||
      !application.email.trim() ||
      !application.email.includes('@')
    ) {
      setApplicationError(copy.common.required)
      return
    }
    setApplicationError('')
    setApplicationSent(true)
  }

  return (
    <DemoPage
      title={copy.internships.title}
      description={copy.internships.description}
      actions={<Button onClick={openCreate}>{copy.internships.add}</Button>}
    >
      <DemoToolbar
        search={search}
        onSearchChange={setSearch}
        placeholder={copy.internships.searchPlaceholder}
        resultCount={filtered.length}
      >
        <DemoFilterSelect
          label={copy.common.type}
          value={type}
          onChange={setType}
          options={[
            { value: 'all', label: `${copy.common.type} — ${copy.common.all}` },
            ...Object.entries(copy.internships.types).map(([value, label]) => ({
              value,
              label,
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.common.category}
          value={domain}
          onChange={setDomain}
          options={[
            { value: 'all', label: `${copy.internships.fields.domain} — ${copy.common.all}` },
            ...Object.entries(copy.internships.domains).map(([value, label]) => ({
              value,
              label,
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.internships.fields.remote}
          value={remote}
          onChange={setRemote}
          options={[
            { value: 'all', label: `${copy.internships.fields.remote} — ${copy.common.all}` },
            { value: 'remote', label: copy.internships.remote },
            { value: 'onsite', label: copy.internships.onsite },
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
            title={copy.internships.emptyTitle}
            description={copy.internships.emptyText}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => (
              <Card key={item.id} className="flex flex-col p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={item.type === 'job' ? 'navy' : 'teal'}>
                    {copy.internships.types[item.type]}
                  </Badge>
                  <Badge tone="neutral">
                    {copy.internships.domains[item.domain]}
                  </Badge>
                  <Badge
                    tone={item.remote ? 'blue' : 'neutral'}
                    className="ms-auto"
                  >
                    {item.remote
                      ? copy.internships.remote
                      : copy.internships.onsite}
                  </Badge>
                </div>
                <h2 className="mt-3 text-base font-bold leading-snug text-campus-navy">
                  {pick(item.title, language)}
                </h2>
                <p className="mt-1 text-sm font-semibold text-campus-blue">
                  {item.company}
                </p>
                <p className="mt-2 flex-1 text-sm leading-6 text-campus-navy/60">
                  {pick(item.description, language)}
                </p>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <dt className="text-campus-navy/40">
                      {copy.internships.fields.location}
                    </dt>
                    <dd className="mt-0.5 font-semibold text-campus-navy/70">
                      {item.location}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-campus-navy/40">
                      {copy.internships.fields.duration}
                    </dt>
                    <dd className="mt-0.5 font-semibold text-campus-navy/70">
                      {item.duration}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-campus-navy/40">
                      {copy.internships.fields.deadline}
                    </dt>
                    <dd className="mt-0.5 font-semibold text-campus-navy/70">
                      {formatDate(item.deadline, language)}
                    </dd>
                  </div>
                </dl>
                <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-campus-navy/10 pt-3">
                  <Button size="sm" onClick={() => openApply(item)}>
                    {copy.internships.fields.apply}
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

      <Modal
        open={editorOpen}
        title={editing ? copy.internships.edit : copy.internships.add}
        description={copy.common.demoActionNote}
        onClose={() => setEditorOpen(false)}
        closeLabel={copy.common.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditorOpen(false)}>
              {copy.common.cancel}
            </Button>
            <Button type="submit" form="internship-form">
              {copy.common.save}
            </Button>
          </>
        }
      >
        <form
          id="internship-form"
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
          <FormField
            label={copy.internships.fields.company}
            value={draft.company}
            onChange={(event) =>
              setDraft((current) => ({ ...current, company: event.target.value }))
            }
            required
          />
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
                  type: event.target.value as InternshipType,
                }))
              }
              options={Object.entries(copy.internships.types).map(
                ([value, label]) => ({ value, label }),
              )}
            />
            <SelectField
              label={copy.common.category}
              value={draft.domain}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  domain: event.target.value as InternshipDomain,
                }))
              }
              options={Object.entries(copy.internships.domains).map(
                ([value, label]) => ({ value, label }),
              )}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              label={copy.internships.fields.location}
              value={draft.location}
              onChange={(event) =>
                setDraft((current) => ({ ...current, location: event.target.value }))
              }
            />
            <FormField
              label={copy.internships.fields.duration}
              value={draft.duration}
              onChange={(event) =>
                setDraft((current) => ({ ...current, duration: event.target.value }))
              }
            />
            <FormField
              label={copy.internships.fields.deadline}
              type="date"
              value={draft.deadline}
              onChange={(event) =>
                setDraft((current) => ({ ...current, deadline: event.target.value }))
              }
            />
          </div>
          <CheckboxField
            label={copy.internships.fields.remote}
            checked={draft.remote}
            onChange={(value) =>
              setDraft((current) => ({ ...current, remote: value }))
            }
          />
          {formError ? (
            <p role="alert" className="text-sm font-medium text-red-600">
              {formError}
            </p>
          ) : null}
        </form>
      </Modal>

      <Modal
        open={Boolean(applying)}
        title={copy.internships.fields.applicationTitle}
        description={
          applying ? pick(applying.title, language) : copy.internships.fields.applicationNote
        }
        onClose={() => setApplying(null)}
        closeLabel={copy.common.close}
        footer={
          applicationSent ? (
            <Button onClick={() => setApplying(null)}>
              {copy.common.close}
            </Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => setApplying(null)}>
                {copy.common.cancel}
              </Button>
              <Button type="submit" form="application-form">
                {copy.internships.fields.submitApplication}
              </Button>
            </>
          )
        }
      >
        {applicationSent ? (
          <p
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-800"
          >
            {copy.internships.fields.applicationSent}
          </p>
        ) : (
          <form
            id="application-form"
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault()
              submitApplication()
            }}
          >
            <FormField
              label={copy.internships.fields.applicantName}
              value={application.name}
              onChange={(event) =>
                setApplication((current) => ({
                  ...current,
                  name: event.target.value,
                }))
              }
              required
            />
            <FormField
              label={copy.internships.fields.applicantEmail}
              type="email"
              value={application.email}
              onChange={(event) =>
                setApplication((current) => ({
                  ...current,
                  email: event.target.value,
                }))
              }
              required
            />
            <TextareaField
              label={copy.internships.fields.message}
              value={application.message}
              rows={4}
              onChange={(event) =>
                setApplication((current) => ({
                  ...current,
                  message: event.target.value,
                }))
              }
            />
            <p className="rounded-xl border border-campus-blue/20 bg-campus-blue/5 px-3.5 py-3 text-xs leading-6 text-campus-navy/70">
              {copy.internships.fields.applicationNote}
            </p>
            {applicationError ? (
              <p role="alert" className="text-sm font-medium text-red-600">
                {applicationError}
              </p>
            ) : null}
          </form>
        )}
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
