import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import { ConfirmDialog } from '../../components/demo/ConfirmDialog'
import { CheckboxField, SelectField, TextareaField } from '../../components/demo/Fields'
import { useAuth } from '../auth'
import { useDemoCopy } from '../demo/useDemoCopy'
import { formatDate } from '../demo/utils'
import type {
  AcademicAnnouncement,
  AnnouncementAudience,
} from '../../types/database'
import {
  canManageAnnouncements,
  createRealAnnouncement,
  deleteRealAnnouncement,
  listRealAnnouncements,
  updateRealAnnouncement,
  validateAnnouncementInput,
  type AnnouncementInput,
} from './announcementsService'
import { connectionCopy } from './copy'
import {
  listAcademicStructure,
  type AcademicStructure,
} from './structureService'

const emptyInput: AnnouncementInput = {
  titleFr: '',
  titleAr: '',
  bodyFr: '',
  bodyAr: '',
  audience: 'all',
  departmentId: null,
  levelId: null,
  groupId: null,
  isPublished: false,
}

/**
 * Real announcements (cut-over module). The list is whatever RLS
 * returns for the signed-in account: published + audience + targeting
 * for students/teachers, everything (incl. drafts) for admins.
 * Anonymous visitors get an honest login state — the real table is
 * authenticated-only by policy.
 */
export function RealAnnouncements({ variant }: { variant: 'public' | 'teacher' | 'admin' }) {
  const { session, role, adminPermissions } = useAuth()
  const { language, copy: demoCopy } = useDemoCopy()
  const copy = connectionCopy[language]
  const [items, setItems] = useState<AcademicAnnouncement[]>([])
  const [structure, setStructure] = useState<AcademicStructure | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<AcademicAnnouncement | null>(null)
  const [input, setInput] = useState<AnnouncementInput>(emptyInput)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<AcademicAnnouncement | null>(null)

  const canManage =
    variant === 'admin' && canManageAnnouncements(role, adminPermissions)

  const [reloadKey, setReloadKey] = useState(0)
  const reload = () => {
    setLoading(true)
    setError(false)
    setReloadKey((key) => key + 1)
  }

  useEffect(() => {
    let active = true
    void (async () => {
      if (!session) {
        if (active) setLoading(false)
        return
      }
      const [announcements, structureResult] = await Promise.all([
        listRealAnnouncements(),
        listAcademicStructure(),
      ])
      if (!active) return
      if (announcements.error) {
        setError(true)
      } else {
        setItems(announcements.data ?? [])
      }
      if (!structureResult.error) {
        setStructure(structureResult.data)
      }
      setLoading(false)
    })()
    return () => {
      active = false
    }
  }, [session, reloadKey])

  if (!session) {
    return (
      <Card className="p-6 text-center">
        <p className="text-sm leading-7 text-campus-navy/70">
          {copy.loginRequired}
        </p>
        <Link
          to="/auth/login"
          className="mt-4 inline-flex rounded-xl bg-campus-navy px-4 py-2.5 text-sm font-semibold text-white"
        >
          {demoCopy.messages.login}
        </Link>
      </Card>
    )
  }

  const openCreate = () => {
    setEditing(null)
    setInput(emptyInput)
    setFormError(null)
    setFormOpen(true)
  }

  const openEdit = (item: AcademicAnnouncement) => {
    setEditing(item)
    setInput({
      titleFr: item.title_fr,
      titleAr: item.title_ar,
      bodyFr: item.body_fr,
      bodyAr: item.body_ar,
      audience: item.audience,
      departmentId: item.department_id,
      levelId: item.level_id,
      groupId: item.group_id,
      isPublished: item.is_published,
    })
    setFormError(null)
    setFormOpen(true)
  }

  const save = async () => {
    if (validateAnnouncementInput(input).length > 0) {
      setFormError(copy.announcements.validation)
      return
    }
    setSaving(true)
    setFormError(null)
    const result = editing
      ? await updateRealAnnouncement(editing.id, input, editing.published_at)
      : await createRealAnnouncement(input)
    setSaving(false)
    if (result.error) {
      setFormError(copy.saveError)
      return
    }
    setFormOpen(false)
    reload()
  }

  const confirmDelete = async () => {
    if (!deleting) return
    const result = await deleteRealAnnouncement(deleting.id)
    setDeleting(null)
    if (!result.error) reload()
  }

  const audienceOptions = (
    Object.entries(demoCopy.announcements.audiences) as [
      AnnouncementAudience,
      string,
    ][]
  ).map(([value, label]) => ({ value, label }))

  return (
    <div>
      {variant === 'admin' && !canManage ? (
        <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
          {copy.announcements.noPermission}
        </p>
      ) : null}

      {canManage && !formOpen ? (
        <div className="mb-5">
          <Button onClick={openCreate}>{copy.announcements.createTitle}</Button>
        </div>
      ) : null}

      {canManage && formOpen ? (
        <Card className="mb-6 p-5">
          <h2 className="text-lg font-bold text-campus-navy">
            {editing ? copy.announcements.editTitle : copy.announcements.createTitle}
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <FormField
              label={copy.announcements.titleFr}
              value={input.titleFr}
              onChange={(event) => setInput({ ...input, titleFr: event.target.value })}
            />
            <FormField
              label={copy.announcements.titleAr}
              value={input.titleAr}
              dir="rtl"
              onChange={(event) => setInput({ ...input, titleAr: event.target.value })}
            />
            <TextareaField
              label={copy.announcements.bodyFr}
              value={input.bodyFr}
              onChange={(event) => setInput({ ...input, bodyFr: event.target.value })}
            />
            <TextareaField
              label={copy.announcements.bodyAr}
              value={input.bodyAr}
              dir="rtl"
              onChange={(event) => setInput({ ...input, bodyAr: event.target.value })}
            />
            <SelectField
              label={copy.announcements.audience}
              value={input.audience}
              options={audienceOptions}
              onChange={(event) =>
                setInput({ ...input, audience: event.target.value as AnnouncementAudience })
              }
            />
            <SelectField
              label={copy.announcements.department}
              value={input.departmentId ?? ''}
              options={[
                { value: '', label: copy.announcements.allDepartments },
                ...(structure?.departments ?? []).map((department) => ({
                  value: department.id,
                  label: language === 'ar' ? department.name_ar : department.name_fr,
                })),
              ]}
              onChange={(event) =>
                setInput({ ...input, departmentId: event.target.value || null })
              }
            />
            <SelectField
              label={copy.announcements.level}
              value={input.levelId ?? ''}
              options={[
                { value: '', label: copy.announcements.allLevels },
                ...(structure?.levels ?? []).map((level) => ({
                  value: level.id,
                  label: language === 'ar' ? level.name_ar : level.name_fr,
                })),
              ]}
              onChange={(event) =>
                setInput({ ...input, levelId: event.target.value || null })
              }
            />
            <SelectField
              label={copy.announcements.group}
              value={input.groupId ?? ''}
              options={[
                { value: '', label: copy.announcements.allGroups },
                ...(structure?.groups ?? []).map((group) => ({
                  value: group.id,
                  label:
                    (language === 'ar' ? group.name_ar : group.name_fr) ??
                    group.code,
                })),
              ]}
              onChange={(event) =>
                setInput({ ...input, groupId: event.target.value || null })
              }
            />
          </div>
          <div className="mt-4">
            <CheckboxField
              label={copy.announcements.publishNow}
              checked={input.isPublished}
              onChange={(checked) => setInput({ ...input, isPublished: checked })}
            />
          </div>
          {formError ? (
            <p className="mt-3 text-sm font-medium text-red-600">{formError}</p>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button onClick={() => void save()} disabled={saving}>
              {input.isPublished
                ? copy.announcements.publishNow
                : copy.announcements.saveDraft}
            </Button>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              {copy.announcements.cancel}
            </Button>
          </div>
        </Card>
      ) : null}

      {loading ? (
        <p className="text-sm text-campus-navy/60">{copy.loading}</p>
      ) : error ? (
        <Card className="p-6 text-center">
          <p className="text-sm text-campus-navy/70">{copy.loadError}</p>
          <Button className="mt-4" variant="outline" onClick={reload}>
            {copy.retry}
          </Button>
        </Card>
      ) : items.length === 0 ? (
        <Card className="p-6 text-center">
          <h2 className="text-lg font-bold text-campus-navy">
            {copy.announcements.emptyTitle}
          </h2>
          <p className="mt-2 text-sm leading-7 text-campus-navy/65">
            {copy.announcements.emptyText}
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {items.map((item) => (
            <Card key={item.id} className="flex flex-col p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="neutral">
                  {demoCopy.announcements.audiences[item.audience]}
                </Badge>
                <Badge tone={item.is_published ? 'teal' : 'accent'}>
                  {item.is_published
                    ? copy.announcements.published
                    : copy.announcements.draft}
                </Badge>
                <span className="ms-auto text-xs text-campus-navy/45">
                  {formatDate(item.published_at ?? item.created_at, language)}
                </span>
              </div>
              <h2 className="mt-3 text-lg font-bold leading-snug text-campus-navy">
                {language === 'ar' ? item.title_ar : item.title_fr}
              </h2>
              <p className="mt-2 flex-1 whitespace-pre-line text-sm leading-7 text-campus-navy/65">
                {language === 'ar' ? item.body_ar : item.body_fr}
              </p>
              {canManage ? (
                <div className="mt-4 flex gap-2 border-t border-campus-navy/10 pt-3">
                  <Button size="sm" variant="outline" onClick={() => openEdit(item)}>
                    {copy.announcements.edit}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setDeleting(item)}>
                    {copy.announcements.delete}
                  </Button>
                </div>
              ) : null}
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title={copy.announcements.delete}
        description={copy.announcements.deleteConfirm}
        confirmLabel={copy.announcements.delete}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  )
}
