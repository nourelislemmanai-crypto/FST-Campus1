import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { buttonStyles } from '../../components/ui/buttonStyles'
import { FormField } from '../../components/ui/FormField'
import { SelectField } from '../../components/demo/Fields'
import { DemoFilterSelect, DemoToolbar } from '../../components/demo/DemoToolbar'
import { DemoPage } from '../../components/demo/DemoPage'
import { ConfirmDialog } from '../../components/demo/ConfirmDialog'
import { Modal } from '../../components/demo/Modal'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { cn } from '../../utils/cn'
import { createId, pick } from '../../features/demo/utils'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import type { TimetableEntry, TimetableType } from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'
import { WriteGateNote } from '../../components/demo/writeGate'
import { useOfficialWriteGate } from '../../features/auth/useOfficialWriteGate'
import { logAdminAction } from '../../features/demo/permissions'
import { isRealModule } from '../../features/connection/cutover'
import { RealTimetable } from '../../features/connection/RealAcademic'
import { RealPage } from '../../features/connection/RealPage'
import { academicCopy } from '../../features/connection/academicCopy'

type ViewMode = 'week' | 'list'

interface TimetableDraft {
  day: string
  start: string
  end: string
  subjectId: string
  groupId: string
  teacher: string
  roomId: string
  type: TimetableType
}

const emptyDraft: TimetableDraft = {
  day: '0',
  start: '08:00',
  end: '10:00',
  subjectId: '',
  groupId: '',
  teacher: '',
  roomId: '',
  type: 'course',
}

const typeTone: Record<TimetableType, 'blue' | 'teal' | 'accent' | 'navy'> = {
  course: 'blue',
  td: 'teal',
  tp: 'accent',
  exam: 'navy',
}

function DemoTimetablePage() {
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
      targetType: 'timetable',
      targetId,
      targetLabel,
    })
  }
  const collection = useDemoCollection('timetable')
  const subjects = useDemoCollection('subjects')
  const groups = useDemoCollection('groups')
  const rooms = useDemoCollection('rooms')

  // Lot 5 deep links: ?subject=…&group=…&type=…&q=…
  const [searchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('q') ?? '')
  const [subjectFilter, setSubjectFilter] = useState(
    searchParams.get('subject') ?? 'all',
  )
  const [typeFilter, setTypeFilter] = useState(
    searchParams.get('type') ?? 'all',
  )
  const [groupFilter, setGroupFilter] = useState(
    searchParams.get('group') ?? 'all',
  )
  const [teacherFilter, setTeacherFilter] = useState('all')
  const [roomFilter, setRoomFilter] = useState('all')
  const resetFilters = () => {
    setSearch('')
    setSubjectFilter('all')
    setTypeFilter('all')
    setGroupFilter('all')
    setTeacherFilter('all')
    setRoomFilter('all')
  }
  const [view, setView] = useState<ViewMode>('week')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<TimetableEntry | null>(null)
  const [draft, setDraft] = useState<TimetableDraft>(emptyDraft)
  const [formError, setFormError] = useState('')
  const [detail, setDetail] = useState<TimetableEntry | null>(null)
  const [deleting, setDeleting] = useState<TimetableEntry | null>(null)
  const [saved, setSaved] = useState(false)

  usePageTitle(copy.timetable.title)

  const subjectName = (id: string) => {
    const item = subjects.items.find((entry) => entry.id === id)
    return item ? pick(item.name, language) : copy.common.notSpecified
  }
  const groupName = (id: string) =>
    groups.items.find((entry) => entry.id === id)?.name ??
    copy.common.notSpecified
  const roomName = (id: string) =>
    rooms.items.find((entry) => entry.id === id)?.code ??
    copy.common.notSpecified

  const teachers = [...new Set(collection.items.map((item) => item.teacher))].sort()

  const query = search.trim().toLowerCase()
  const filtered = collection.items
    .filter((item) => {
      if (subjectFilter !== 'all' && item.subjectId !== subjectFilter)
        return false
      if (typeFilter !== 'all' && item.type !== typeFilter) return false
      if (groupFilter !== 'all' && item.groupId !== groupFilter) return false
      if (teacherFilter !== 'all' && item.teacher !== teacherFilter)
        return false
      if (roomFilter !== 'all' && item.roomId !== roomFilter) return false
      if (!query) return true
      return [
        subjectName(item.subjectId),
        subjects.items.find((entry) => entry.id === item.subjectId)?.code ??
          '',
        copy.timetable.types[item.type],
        groupName(item.groupId),
        roomName(item.roomId),
        item.teacher,
      ]
        .join(' ')
        .toLowerCase()
        .includes(query)
    })
    .sort((left, right) =>
      left.day === right.day
        ? left.start.localeCompare(right.start)
        : left.day - right.day,
    )

  const openCreate = () => {
    if (!gate.canWrite) return
    setEditing(null)
    setDraft({
      ...emptyDraft,
      subjectId: subjects.items[0]?.id ?? '',
      groupId: groups.items[0]?.id ?? '',
      roomId: rooms.items[0]?.id ?? '',
      teacher: teachers[0] ?? '',
    })
    setFormError('')
    setEditorOpen(true)
  }

  const openEdit = (item: TimetableEntry) => {
    if (!gate.canWrite) return
    setEditing(item)
    setDraft({
      day: String(item.day),
      start: item.start,
      end: item.end,
      subjectId: item.subjectId,
      groupId: item.groupId,
      teacher: item.teacher,
      roomId: item.roomId,
      type: item.type,
    })
    setFormError('')
    setDetail(null)
    setEditorOpen(true)
  }

  const handleSave = async () => {
    if (!gate.canWrite) return
    if (
      !draft.subjectId ||
      !draft.groupId ||
      !draft.roomId ||
      !draft.teacher.trim() ||
      !draft.start ||
      !draft.end
    ) {
      setFormError(copy.common.required)
      return
    }
    if (draft.end <= draft.start) {
      setFormError(copy.common.invalidTimeRange)
      return
    }

    const payload = {
      day: Number(draft.day),
      start: draft.start,
      end: draft.end,
      subjectId: draft.subjectId,
      groupId: draft.groupId,
      teacher: draft.teacher.trim(),
      roomId: draft.roomId,
      type: draft.type,
    }

    if (editing) {
      await collection.update(editing.id, payload)
      auditWrite('academic_updated', editing.id, subjectName(payload.subjectId))
    } else {
      const id = createId('tt')
      await collection.create({ id, ...payload })
      auditWrite('academic_created', id, subjectName(payload.subjectId))
    }

    setEditorOpen(false)
    setSaved(true)
  }

  const loading =
    collection.loading || subjects.loading || groups.loading || rooms.loading
  const error =
    collection.error || subjects.error || groups.error || rooms.error

  const reload = () => {
    collection.reload()
    subjects.reload()
    groups.reload()
    rooms.reload()
  }

  return (
    <DemoPage
      title={copy.timetable.title}
      description={copy.timetable.description}
      actions={
        gate.canWrite ? (
          <Button onClick={openCreate}>{copy.timetable.add}</Button>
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
        placeholder={copy.common.searchPlaceholder}
        resultCount={filtered.length}
        actions={
          <div
            role="group"
            aria-label={copy.timetable.filters.view}
            className="inline-flex rounded-xl border border-campus-navy/10 bg-campus-surface p-1"
          >
            {(['week', 'list'] as ViewMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={view === mode}
                onClick={() => setView(mode)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                  view === mode
                    ? 'bg-campus-white text-campus-navy shadow-sm'
                    : 'text-campus-navy/55 hover:text-campus-navy',
                )}
              >
                {copy.timetable.views[mode]}
              </button>
            ))}
          </div>
        }
      >
        <DemoFilterSelect
          label={copy.resources.fields.subject}
          value={subjectFilter}
          onChange={setSubjectFilter}
          options={[
            {
              value: 'all',
              label: `${copy.resources.fields.subject} — ${copy.common.all}`,
            },
            ...subjects.items.map((item) => ({
              value: item.id,
              label: pick(item.name, language),
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.common.type}
          value={typeFilter}
          onChange={setTypeFilter}
          options={[
            { value: 'all', label: `${copy.common.type} — ${copy.common.all}` },
            ...Object.entries(copy.timetable.types).map(([value, label]) => ({
              value,
              label,
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.timetable.filters.group}
          value={groupFilter}
          onChange={setGroupFilter}
          options={[
            { value: 'all', label: `${copy.timetable.filters.group} — ${copy.common.all}` },
            ...groups.items.map((item) => ({ value: item.id, label: item.name })),
          ]}
        />
        <DemoFilterSelect
          label={copy.timetable.filters.teacher}
          value={teacherFilter}
          onChange={setTeacherFilter}
          options={[
            { value: 'all', label: `${copy.timetable.filters.teacher} — ${copy.common.all}` },
            ...teachers.map((teacher) => ({ value: teacher, label: teacher })),
          ]}
        />
        <DemoFilterSelect
          label={copy.timetable.filters.room}
          value={roomFilter}
          onChange={setRoomFilter}
          options={[
            { value: 'all', label: `${copy.timetable.filters.room} — ${copy.common.all}` },
            ...rooms.items.map((item) => ({ value: item.id, label: item.code })),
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
        {loading ? (
          <DemoLoading />
        ) : error ? (
          <DemoError onRetry={reload} />
        ) : filtered.length === 0 ? (
          <DemoEmpty
            title={copy.timetable.emptyTitle}
            description={copy.timetable.emptyText}
          />
        ) : view === 'week' ? (
          <div className="overflow-x-auto pb-2">
            <div className="grid min-w-[960px] grid-cols-6 gap-3">
              {copy.timetable.days.map((day, dayIndex) => {
                const entries = filtered.filter(
                  (entry) => entry.day === dayIndex,
                )
                return (
                  <div
                    key={day}
                    className="rounded-2xl border border-campus-navy/10 bg-campus-surface/60 p-2"
                  >
                    <p className="px-2 py-2 text-center text-xs font-bold uppercase tracking-[0.12em] text-campus-navy/50 rtl:tracking-normal">
                      {day}
                    </p>
                    <div className="space-y-2">
                      {entries.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-campus-navy/15 px-2 py-4 text-center text-[11px] text-campus-navy/35">
                          {copy.common.none}
                        </p>
                      ) : (
                        entries.map((entry) => (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => setDetail(entry)}
                            className="w-full rounded-xl border border-campus-navy/10 bg-campus-white p-2.5 text-start shadow-sm transition-colors hover:border-campus-blue/40 hover:bg-campus-blue/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                          >
                            <span className="block text-[11px] font-bold text-campus-blue">
                              {entry.start}–{entry.end}
                            </span>
                            <span className="mt-1 block text-xs font-bold leading-snug text-campus-navy">
                              {subjectName(entry.subjectId)}
                            </span>
                            <span className="mt-1 flex items-center justify-between gap-1">
                              <Badge
                                tone={typeTone[entry.type]}
                                className="px-2 py-0.5 text-[10px]"
                              >
                                {copy.timetable.types[entry.type]}
                              </Badge>
                              <span className="text-[10px] text-campus-navy/45">
                                {roomName(entry.roomId)}
                              </span>
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setDetail(entry)}
                className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-campus-navy/10 bg-campus-white p-4 text-start shadow-sm transition-colors hover:border-campus-blue/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
              >
                <span className="w-24 shrink-0 text-xs font-bold text-campus-blue">
                  {entry.start}–{entry.end}
                </span>
                <span className="min-w-40 flex-1">
                  <span className="block text-sm font-bold text-campus-navy">
                    {subjectName(entry.subjectId)}
                  </span>
                  <span className="block text-xs text-campus-navy/50">
                    {copy.timetable.days[entry.day]} · {groupName(entry.groupId)}
                  </span>
                </span>
                <Badge tone={typeTone[entry.type]}>
                  {copy.timetable.types[entry.type]}
                </Badge>
                <span className="text-xs text-campus-navy/50">
                  {roomName(entry.roomId)} · {entry.teacher}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <p className="mt-4 text-xs text-campus-navy/45">
        {copy.timetable.weekHint}
      </p>

      <Modal
        open={Boolean(detail)}
        title={detail ? subjectName(detail.subjectId) : ''}
        description={
          detail
            ? `${copy.timetable.days[detail.day]} · ${detail.start}–${detail.end}`
            : ''
        }
        onClose={() => setDetail(null)}
        closeLabel={copy.common.close}
        footer={
          detail && gate.canWrite ? (
            <>
              <Button
                variant="outline"
                className="text-red-600"
                onClick={() => {
                  setDeleting(detail)
                  setDetail(null)
                }}
              >
                {copy.common.delete}
              </Button>
              <Button onClick={() => openEdit(detail)}>
                {copy.common.edit}
              </Button>
            </>
          ) : null
        }
      >
        {detail ? (
          <>
          <dl className="grid gap-4 sm:grid-cols-2">
            {[
              [copy.timetable.fields.group, groupName(detail.groupId)],
              [copy.timetable.fields.teacher, detail.teacher],
              [copy.timetable.fields.room, roomName(detail.roomId)],
              [copy.timetable.fields.type, copy.timetable.types[detail.type]],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl border border-campus-navy/10 bg-campus-surface/60 p-3"
              >
                <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-campus-navy/40 rtl:tracking-normal">
                  {label}
                </dt>
                <dd className="mt-1 text-sm font-semibold text-campus-navy">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to={`/cours/${detail.subjectId}`}
              className={buttonStyles({ variant: 'outline', size: 'sm' })}
            >
              {copy.courses.workspaceTitle} →
            </Link>
            <Link
              to={`/modules/documents?subject=${detail.subjectId}`}
              className={buttonStyles({ variant: 'outline', size: 'sm' })}
            >
              {copy.courses.viewSubjectDocuments} →
            </Link>
          </div>
          </>
        ) : null}
      </Modal>

      <Modal
        open={editorOpen}
        title={editing ? copy.timetable.edit : copy.timetable.add}
        description={copy.common.demoActionNote}
        onClose={() => setEditorOpen(false)}
        closeLabel={copy.common.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditorOpen(false)}>
              {copy.common.cancel}
            </Button>
            <Button type="submit" form="timetable-form">
              {copy.common.save}
            </Button>
          </>
        }
      >
        <form
          id="timetable-form"
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void handleSave()
          }}
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <SelectField
              label={copy.timetable.fields.day}
              value={draft.day}
              onChange={(event) =>
                setDraft((current) => ({ ...current, day: event.target.value }))
              }
              options={copy.timetable.days.map((day, index) => ({
                value: String(index),
                label: day,
              }))}
            />
            <FormField
              label={copy.timetable.fields.start}
              type="time"
              value={draft.start}
              onChange={(event) =>
                setDraft((current) => ({ ...current, start: event.target.value }))
              }
              required
            />
            <FormField
              label={copy.timetable.fields.end}
              type="time"
              value={draft.end}
              onChange={(event) =>
                setDraft((current) => ({ ...current, end: event.target.value }))
              }
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label={copy.timetable.fields.subject}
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
              label={copy.timetable.fields.group}
              value={draft.groupId}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  groupId: event.target.value,
                }))
              }
              options={groups.items.map((item) => ({
                value: item.id,
                label: item.name,
              }))}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={copy.timetable.fields.teacher}
              value={draft.teacher}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  teacher: event.target.value,
                }))
              }
              required
            />
            <SelectField
              label={copy.timetable.fields.room}
              value={draft.roomId}
              onChange={(event) =>
                setDraft((current) => ({ ...current, roomId: event.target.value }))
              }
              options={rooms.items.map((item) => ({
                value: item.id,
                label: `${item.code} — ${item.building}`,
              }))}
            />
          </div>
          <SelectField
            label={copy.timetable.fields.type}
            value={draft.type}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                type: event.target.value as TimetableType,
              }))
            }
            options={Object.entries(copy.timetable.types).map(
              ([value, label]) => ({ value, label }),
            )}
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
          if (!deleting || !gate.canWrite) return
          auditWrite(
            'academic_deleted',
            deleting.id,
            subjectName(deleting.subjectId),
          )
          void collection.remove(deleting.id)
          setDeleting(null)
        }}
      />
    </DemoPage>
  )
}

export default function TimetablePage() {
  const { language } = useDemoCopy()
  const copy = academicCopy[language]
  // Lot A cut-over: real mode serves Supabase data, never the demo store.
  if (isRealModule('timetable')) {
    return (
      <RealPage title={copy.timetable.title} description={copy.timetable.description}>
        <RealTimetable />
      </RealPage>
    )
  }
  return <DemoTimetablePage />
}
