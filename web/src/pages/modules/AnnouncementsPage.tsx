import { useMemo, useState } from 'react'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import { CheckboxField, SelectField, TextareaField } from '../../components/demo/Fields'
import { DemoToolbar, DemoFilterSelect } from '../../components/demo/DemoToolbar'
import { DemoPage } from '../../components/demo/DemoPage'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { ConfirmDialog } from '../../components/demo/ConfirmDialog'
import { Modal } from '../../components/demo/Modal'
import { Link } from 'react-router-dom'
import { createId, formatDate, pick } from '../../features/demo/utils'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { connectionCopy } from '../../features/connection/copy'
import { useDemoIdentity } from '../../features/auth/useDemoIdentity'
import { adminCopy } from '../../features/demo/adminCopy'
import {
  logAdminAction,
  useAdminPermissions,
} from '../../features/demo/permissions'
import type {
  Announcement,
  AnnouncementCategory,
  Audience,
} from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'
import { isRealModule } from '../../features/connection/cutover'
import { RealAnnouncements } from '../../features/connection/RealAnnouncements'
import { RealPage } from '../../features/connection/RealPage'
import { useAuth } from '../../features/auth'

type CategoryFilter = AnnouncementCategory | 'all'
type AudienceFilter = Audience | 'all'

interface AnnouncementDraft {
  titleFr: string
  titleAr: string
  bodyFr: string
  bodyAr: string
  category: AnnouncementCategory
  audience: Audience
  pinned: boolean
  status: 'draft' | 'published'
}

const emptyDraft: AnnouncementDraft = {
  titleFr: '',
  titleAr: '',
  bodyFr: '',
  bodyAr: '',
  category: 'campus',
  audience: 'all',
  pinned: false,
  status: 'published',
}

function DemoAnnouncementsPage() {
  const { language, copy } = useDemoCopy()
  const { isDemoAdmin, role, sessionProfileId, displayName } =
    useDemoIdentity()
  const admin = adminCopy(language)
  const permissions = useAdminPermissions()
  // Lot 8: announcement writes need the demo admin session AND the
  // manage_announcements switch. While permissions load, write
  // controls stay hidden (no flash of enabled controls).
  const canWrite =
    isDemoAdmin && permissions.ready && permissions.has('manage_announcements')
  const permissionOff =
    isDemoAdmin && permissions.ready && !permissions.has('manage_announcements')
  const collection = useDemoCollection('announcements')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<CategoryFilter>('all')
  const [audience, setAudience] = useState<AudienceFilter>('all')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<Announcement | null>(null)
  const [draft, setDraft] = useState<AnnouncementDraft>(emptyDraft)
  const [formError, setFormError] = useState('')
  const [deleting, setDeleting] = useState<Announcement | null>(null)
  const [saved, setSaved] = useState(false)

  usePageTitle(copy.announcements.title)

  // D16 — announcement writes are reserved to the admin demo
  // session. Anyone else (visitor, student, teacher) reads the page
  // with an honest note linking to login; no approval flow is
  // invented — the admin demo publishes directly, as before.
  // demoTranslations.ts is outside this fix's scope, so the note is
  // inline FR/AR copy.
  const adminOnlyNote =
    language === 'ar'
      ? 'إدارة الإعلانات محصورة بإدارة العرض التجريبي — سجّل الدخول بدور المسؤول للنشر أو التعديل أو الحذف.'
      : 'La gestion des annonces est réservée à l’administration démo — connectez-vous avec le rôle administrateur pour publier, modifier ou supprimer.'
  const loginLabel = language === 'ar' ? 'تسجيل الدخول' : 'Se connecter'

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()

    return collection.items
      .filter((item) => {
        // Lot 8 audience/draft visibility: the demo admin sees
        // everything (drafts included); anyone else sees published
        // announcements aimed at everyone or at their own role. A
        // visitor (no role) sees audience 'all' only.
        if (!isDemoAdmin) {
          if ((item.status ?? 'published') !== 'published') return false
          if (item.audience !== 'all' && item.audience !== role) return false
        }
        if (category !== 'all' && item.category !== category) return false
        if (audience !== 'all' && item.audience !== audience) return false
        if (!query) return true
        return [item.title.fr, item.title.ar, item.body.fr, item.body.ar, item.author]
          .join(' ')
          .toLowerCase()
          .includes(query)
      })
      .sort((left, right) => {
        if (left.pinned !== right.pinned) return left.pinned ? -1 : 1
        return right.publishedAt.localeCompare(left.publishedAt)
      })
  }, [collection.items, search, category, audience, isDemoAdmin, role])

  const openCreate = () => {
    if (!canWrite) return
    setEditing(null)
    setDraft(emptyDraft)
    setFormError('')
    setEditorOpen(true)
  }

  const openEdit = (item: Announcement) => {
    // Defence in depth: the buttons are hidden for non-admins, but
    // the handler refuses as well. Seeded ownerless announcements
    // (authorId null, D14) are read-only even for the admin.
    if (!canWrite || item.authorId == null) return
    setEditing(item)
    setDraft({
      titleFr: item.title.fr,
      titleAr: item.title.ar,
      bodyFr: item.body.fr,
      bodyAr: item.body.ar,
      category: item.category,
      audience: item.audience,
      pinned: item.pinned,
      status: item.status ?? 'published',
    })
    setFormError('')
    setEditorOpen(true)
  }

  const handleSave = async () => {
    if (!canWrite || sessionProfileId === null) return
    if (editing && editing.authorId == null) return
    if (
      !draft.titleFr.trim() ||
      !draft.titleAr.trim() ||
      !draft.bodyFr.trim() ||
      !draft.bodyAr.trim()
    ) {
      setFormError(copy.common.required)
      return
    }

    const payload = {
      title: { fr: draft.titleFr.trim(), ar: draft.titleAr.trim() },
      body: { fr: draft.bodyFr.trim(), ar: draft.bodyAr.trim() },
      category: draft.category,
      audience: draft.audience,
      pinned: draft.pinned,
      status: draft.status,
    }
    const actorLabel = displayName ?? (language === 'ar' ? 'المسؤول التجريبي' : 'Administrateur Démo')

    if (editing) {
      await collection.update(editing.id, payload)
      await logAdminAction({
        actorId: sessionProfileId,
        actorLabel,
        action: 'announcement_updated',
        targetType: 'announcement',
        targetId: editing.id,
        targetLabel: payload.title.fr,
      })
    } else {
      const id = createId('ann')
      await collection.create({
        id,
        ...payload,
        author: language === 'ar' ? 'إدارة تجريبية' : 'Administration démo',
        authorId: sessionProfileId,
        publishedAt: new Date().toISOString().slice(0, 10),
      })
      await logAdminAction({
        actorId: sessionProfileId,
        actorLabel,
        action:
          draft.status === 'draft'
            ? 'announcement_created'
            : 'announcement_published',
        targetType: 'announcement',
        targetId: id,
        targetLabel: payload.title.fr,
      })
    }

    setEditorOpen(false)
    setSaved(true)
  }

  const togglePublish = async (item: Announcement) => {
    if (!canWrite || sessionProfileId === null || item.authorId == null) return
    const next = (item.status ?? 'published') === 'draft' ? 'published' : 'draft'
    await collection.update(item.id, { status: next })
    await logAdminAction({
      actorId: sessionProfileId,
      actorLabel: displayName ?? (language === 'ar' ? 'المسؤول التجريبي' : 'Administrateur Démo'),
      action:
        next === 'published'
          ? 'announcement_published'
          : 'announcement_unpublished',
      targetType: 'announcement',
      targetId: item.id,
      targetLabel: item.title.fr,
    })
    setSaved(true)
  }

  const categoryOptions = [
    { value: 'all', label: `${copy.common.category} — ${copy.common.all}` },
    ...Object.entries(copy.announcements.categories).map(([value, label]) => ({
      value,
      label,
    })),
  ]

  const audienceOptions = [
    { value: 'all', label: `${copy.announcements.fields.audience} — ${copy.common.all}` },
    // `audiences` already contains `all` — filter it out so the key
    // `all` appears only once (QA-CON-01/02: duplicate React key).
    ...Object.entries(copy.announcements.audiences)
      .filter(([value]) => value !== 'all')
      .map(([value, label]) => ({
        value,
        label,
      })),
  ]

  return (
    <DemoPage
      title={copy.announcements.title}
      description={copy.announcements.description}
      actions={
        canWrite ? (
          <Button onClick={openCreate}>{copy.announcements.add}</Button>
        ) : undefined
      }
    >
      {!isDemoAdmin ? (
        <p
          role="note"
          className="mb-5 rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-4 text-sm font-semibold leading-6 text-amber-900"
        >
          {adminOnlyNote}{' '}
          <Link
            to="/auth/login"
            className="underline underline-offset-2 hover:text-amber-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
          >
            {loginLabel}
          </Link>
        </p>
      ) : null}
      {permissionOff ? (
        <p
          role="note"
          className="mb-5 rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-4 text-sm font-semibold leading-6 text-amber-900"
        >
          {admin.permissionOffNote}
        </p>
      ) : null}
      {!isDemoAdmin ? (
        <p className="mb-5 text-xs font-semibold text-campus-navy/50">
          {admin.announcementAudienceHiddenNote}
        </p>
      ) : null}
      <DemoToolbar
        search={search}
        onSearchChange={setSearch}
        placeholder={copy.announcements.searchPlaceholder}
        resultCount={filtered.length}
      >
        <DemoFilterSelect
          label={copy.announcements.fields.category}
          value={category}
          onChange={(value) => setCategory(value as CategoryFilter)}
          options={categoryOptions}
        />
        <DemoFilterSelect
          label={copy.announcements.fields.audience}
          value={audience}
          onChange={(value) => setAudience(value as AudienceFilter)}
          options={audienceOptions}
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
            title={copy.announcements.emptyTitle}
            description={copy.announcements.emptyText}
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {filtered.map((item) => (
              <Card key={item.id} className="flex flex-col p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={item.pinned ? 'accent' : 'blue'}>
                    {copy.announcements.categories[item.category]}
                  </Badge>
                  <Badge tone="neutral">
                    {copy.announcements.audiences[item.audience]}
                  </Badge>
                  {item.pinned ? (
                    <Badge tone="teal">★ {copy.announcements.fields.pinned}</Badge>
                  ) : null}
                  {isDemoAdmin && (item.status ?? 'published') === 'draft' ? (
                    <Badge tone="accent">{admin.announcementDraft}</Badge>
                  ) : null}
                  <span className="ms-auto text-xs text-campus-navy/45">
                    {formatDate(item.publishedAt, language)}
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-bold leading-snug tracking-tight text-campus-navy rtl:tracking-normal">
                  {pick(item.title, language)}
                </h2>
                <p className="mt-2 flex-1 text-sm leading-7 text-campus-navy/65">
                  {pick(item.body, language)}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-campus-navy/10 pt-3">
                  <span className="text-xs text-campus-navy/45">{item.author}</span>
                  {isDemoAdmin && item.authorId == null ? (
                    <span className="text-xs font-semibold text-amber-700">
                      {admin.announcementSeededReadOnly}
                    </span>
                  ) : null}
                  {canWrite && item.authorId != null ? (
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void togglePublish(item)}
                      >
                        {(item.status ?? 'published') === 'draft'
                          ? admin.announcementPublish
                          : admin.announcementUnpublish}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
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
                  ) : null}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <p className="mt-4 text-xs text-campus-navy/45">
        {copy.announcements.manageHint}
      </p>

      <Modal
        open={editorOpen}
        title={editing ? copy.announcements.edit : copy.announcements.add}
        description={copy.common.demoActionNote}
        onClose={() => setEditorOpen(false)}
        closeLabel={copy.common.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditorOpen(false)}>
              {copy.common.cancel}
            </Button>
            <Button type="submit" form="announcement-form">
              {copy.common.save}
            </Button>
          </>
        }
      >
        <form
          id="announcement-form"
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
              maxLength={120}
              onChange={(event) =>
                setDraft((current) => ({ ...current, titleFr: event.target.value }))
              }
              required
            />
            <FormField
              label={copy.announcements.fields.titleAr}
              value={draft.titleAr}
              maxLength={120}
              dir="rtl"
              onChange={(event) =>
                setDraft((current) => ({ ...current, titleAr: event.target.value }))
              }
              required
            />
          </div>
          <TextareaField
            label={copy.announcements.fields.bodyFr}
            value={draft.bodyFr}
            rows={4}
            onChange={(event) =>
              setDraft((current) => ({ ...current, bodyFr: event.target.value }))
            }
            required
          />
          <TextareaField
            label={copy.announcements.fields.bodyAr}
            value={draft.bodyAr}
            rows={4}
            dir="rtl"
            onChange={(event) =>
              setDraft((current) => ({ ...current, bodyAr: event.target.value }))
            }
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label={copy.announcements.fields.category}
              value={draft.category}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  category: event.target.value as AnnouncementCategory,
                }))
              }
              options={Object.entries(copy.announcements.categories).map(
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
          <CheckboxField
            label={copy.announcements.fields.pinned}
            checked={draft.pinned}
            onChange={(pinned) =>
              setDraft((current) => ({ ...current, pinned }))
            }
          />
          <SelectField
            label={admin.announcementStatusLabel}
            value={draft.status}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                status: event.target.value as 'draft' | 'published',
              }))
            }
            options={[
              { value: 'published', label: admin.announcementPublished },
              { value: 'draft', label: admin.announcementDraft },
            ]}
          />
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
          if (!deleting || !canWrite || deleting.authorId == null) return
          const target = deleting
          void (async () => {
            await collection.remove(target.id)
            if (sessionProfileId !== null) {
              await logAdminAction({
                actorId: sessionProfileId,
                actorLabel: displayName ?? (language === 'ar' ? 'المسؤول التجريبي' : 'Administrateur Démo'),
                action: 'announcement_deleted',
                targetType: 'announcement',
                targetId: target.id,
                targetLabel: target.title.fr,
              })
            }
          })()
          setDeleting(null)
        }}
      />
    </DemoPage>
  )
}

export default function AnnouncementsPage() {
  const { language, copy } = useDemoCopy()
  const { role } = useAuth()

  // Cut-over module: in real mode this route serves the real
  // announcements (admin variant includes management), never the
  // local demo collection.
  if (isRealModule('announcements')) {
    return (
      <RealPage
        title={copy.announcements.title}
        description={connectionCopy[language].announcements.publicDescription}
      >
        <RealAnnouncements
          variant={role === 'admin' ? 'admin' : role === 'teacher' ? 'teacher' : 'public'}
        />
      </RealPage>
    )
  }

  return <DemoAnnouncementsPage />
}
