import { useState } from 'react'
import { isRealModule } from '../../features/connection/cutover'
import { connectionCopy } from '../../features/connection/copy'
import { RealPage } from '../../features/connection/RealPage'
import { RealStructure } from '../../features/connection/RealStructure'
import { useLanguage } from '../../features/i18n'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import { SelectField } from '../../components/demo/Fields'
import { DemoToolbar } from '../../components/demo/DemoToolbar'
import { DemoPage } from '../../components/demo/DemoPage'
import { ConfirmDialog } from '../../components/demo/ConfirmDialog'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { Modal } from '../../components/demo/Modal'
import { cn } from '../../utils/cn'
import { createId, pick } from '../../features/demo/utils'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import type {
  AcademicGroup,
  AcademicLevel,
  AcademicYear,
  Department,
  Room,
  Specialty,
  Subject,
} from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'
import { WriteGateNote } from '../../components/demo/writeGate'
import { useOfficialWriteGate } from '../../features/auth/useOfficialWriteGate'
import { logAdminAction } from '../../features/demo/permissions'

type StructureTab =
  | 'departments'
  | 'levels'
  | 'groups'
  | 'subjects'
  | 'rooms'
  | 'years'
  | 'specialties'

const tabs: StructureTab[] = [
  'departments',
  'levels',
  'groups',
  'subjects',
  'rooms',
  'years',
  'specialties',
]

interface StructureDraft {
  code: string
  name: string
  nameFr: string
  nameAr: string
  rank: string
  head: string
  departmentId: string
  levelId: string
  studentCount: string
  semester: string
  credits: string
  building: string
  capacity: string
  roomType: Room['type']
  label: string
  startYear: string
}

const emptyDraft: StructureDraft = {
  code: '',
  name: '',
  nameFr: '',
  nameAr: '',
  rank: '1',
  head: '',
  departmentId: '',
  levelId: '',
  studentCount: '0',
  semester: '1',
  credits: '3',
  building: '',
  capacity: '20',
  roomType: 'lecture',
  label: '',
  startYear: String(new Date().getFullYear()),
}

type EditorState = { tab: StructureTab; id?: string } | null

function DemoStructurePage() {
  const { language, copy } = useDemoCopy()
  // Lot 8: academic-structure writes are reserved to the demo admin
  // with the manage_academic_structure switch; reading stays open.
  const gate = useOfficialWriteGate('admin')
  const auditWrite = (
    action: string,
    targetType: string,
    targetId: string,
    targetLabel?: string,
  ) => {
    if (gate.sessionProfileId === null) return
    void logAdminAction({
      actorId: gate.sessionProfileId,
      actorLabel: gate.displayName ?? (language === 'ar' ? 'تجريبي' : 'Démo'),
      action,
      targetType,
      targetId,
      targetLabel,
    })
  }
  const departments = useDemoCollection('departments')
  const levels = useDemoCollection('levels')
  const groups = useDemoCollection('groups')
  const subjects = useDemoCollection('subjects')
  const rooms = useDemoCollection('rooms')
  const years = useDemoCollection('academicYears')
  const specialties = useDemoCollection('specialties')

  const [tab, setTab] = useState<StructureTab>('departments')
  const [search, setSearch] = useState('')
  const [editor, setEditor] = useState<EditorState>(null)
  const [draft, setDraft] = useState<StructureDraft>(emptyDraft)
  const [formError, setFormError] = useState('')
  const [deleting, setDeleting] = useState<EditorState>(null)
  const [saved, setSaved] = useState(false)

  usePageTitle(copy.structure.title)

  const loading =
    departments.loading ||
    levels.loading ||
    groups.loading ||
    subjects.loading ||
    rooms.loading ||
    years.loading ||
    specialties.loading
  const error =
    departments.error ||
    levels.error ||
    groups.error ||
    subjects.error ||
    rooms.error ||
    years.error ||
    specialties.error

  const reload = () => {
    departments.reload()
    levels.reload()
    groups.reload()
    subjects.reload()
    rooms.reload()
    years.reload()
    specialties.reload()
  }

  const departmentName = (id: string) => {
    const item = departments.items.find((entry) => entry.id === id)
    return item ? pick(item.name, language) : copy.common.notSpecified
  }

  const levelName = (id: string) => {
    const item = levels.items.find((entry) => entry.id === id)
    return item ? `${item.code} — ${pick(item.name, language)}` : copy.common.notSpecified
  }

  const query = search.trim().toLowerCase()
  const matches = (...values: string[]) =>
    !query || values.join(' ').toLowerCase().includes(query)

  const filteredDepartments = departments.items.filter((item) =>
    matches(item.code, item.name.fr, item.name.ar, item.head),
  )

  const filteredLevels = levels.items.filter((item) =>
    matches(item.code, item.name.fr, item.name.ar),
  )

  const filteredGroups = groups.items.filter((item) =>
    matches(
      item.name,
      departmentName(item.departmentId),
      levelName(item.levelId),
    ),
  )

  const filteredSubjects = subjects.items.filter((item) =>
    matches(
      item.code,
      item.name.fr,
      item.name.ar,
      departmentName(item.departmentId),
    ),
  )

  const filteredRooms = rooms.items.filter((item) =>
    matches(item.code, item.building),
  )

  const filteredYears = years.items.filter((item) =>
    matches(item.label, String(item.startYear)),
  )

  const filteredSpecialties = specialties.items.filter((item) =>
    matches(
      item.code,
      item.name.fr,
      item.name.ar,
      departmentName(item.departmentId),
    ),
  )

  const counts: Record<StructureTab, number> = {
    departments: filteredDepartments.length,
    levels: filteredLevels.length,
    groups: filteredGroups.length,
    subjects: filteredSubjects.length,
    rooms: filteredRooms.length,
    years: filteredYears.length,
    specialties: filteredSpecialties.length,
  }

  const openCreate = () => {
    if (!gate.canWrite) return
    setDraft({
      ...emptyDraft,
      departmentId: departments.items[0]?.id ?? '',
      levelId: levels.items[0]?.id ?? '',
    })
    setFormError('')
    setEditor({ tab })
  }

  const openEdit = (currentTab: StructureTab, id: string) => {
    if (!gate.canWrite) return
    setFormError('')
    setEditor({ tab: currentTab, id })

    if (currentTab === 'departments') {
      const item = departments.items.find((entry) => entry.id === id)
      if (!item) return
      setDraft({
        ...emptyDraft,
        code: item.code,
        nameFr: item.name.fr,
        nameAr: item.name.ar,
        head: item.head,
      })
    } else if (currentTab === 'levels') {
      const item = levels.items.find((entry) => entry.id === id)
      if (!item) return
      setDraft({
        ...emptyDraft,
        code: item.code,
        nameFr: item.name.fr,
        nameAr: item.name.ar,
        rank: String(item.rank),
      })
    } else if (currentTab === 'groups') {
      const item = groups.items.find((entry) => entry.id === id)
      if (!item) return
      setDraft({
        ...emptyDraft,
        name: item.name,
        departmentId: item.departmentId,
        levelId: item.levelId,
        studentCount: String(item.studentCount),
      })
    } else if (currentTab === 'subjects') {
      const item = subjects.items.find((entry) => entry.id === id)
      if (!item) return
      setDraft({
        ...emptyDraft,
        code: item.code,
        nameFr: item.name.fr,
        nameAr: item.name.ar,
        departmentId: item.departmentId,
        semester: String(item.semester),
        credits: String(item.credits),
      })
    } else if (currentTab === 'years') {
      const item = years.items.find((entry) => entry.id === id)
      if (!item) return
      setDraft({
        ...emptyDraft,
        label: item.label,
        startYear: String(item.startYear),
      })
    } else if (currentTab === 'specialties') {
      const item = specialties.items.find((entry) => entry.id === id)
      if (!item) return
      setDraft({
        ...emptyDraft,
        code: item.code,
        nameFr: item.name.fr,
        nameAr: item.name.ar,
        departmentId: item.departmentId,
      })
    } else {
      const item = rooms.items.find((entry) => entry.id === id)
      if (!item) return
      setDraft({
        ...emptyDraft,
        code: item.code,
        building: item.building,
        capacity: String(item.capacity),
        roomType: item.type,
      })
    }
  }

  const handleSave = async () => {
    if (!editor || !gate.canWrite) return

    if (editor.tab === 'departments') {
      if (!draft.code.trim() || !draft.nameFr.trim() || !draft.nameAr.trim()) {
        setFormError(copy.common.required)
        return
      }
      const payload = {
        code: draft.code.trim().toUpperCase(),
        name: { fr: draft.nameFr.trim(), ar: draft.nameAr.trim() },
        head: draft.head.trim() || copy.common.notSpecified,
      }
      if (editor.id) await departments.update(editor.id, payload)
      else await departments.create({ id: createId('dep'), ...payload })
    } else if (editor.tab === 'levels') {
      if (!draft.code.trim() || !draft.nameFr.trim() || !draft.nameAr.trim()) {
        setFormError(copy.common.required)
        return
      }
      const payload = {
        code: draft.code.trim().toUpperCase(),
        name: { fr: draft.nameFr.trim(), ar: draft.nameAr.trim() },
        rank: Number(draft.rank) || 1,
      }
      if (editor.id) await levels.update(editor.id, payload)
      else await levels.create({ id: createId('level'), ...payload })
    } else if (editor.tab === 'groups') {
      if (
        !draft.name.trim() ||
        !draft.departmentId ||
        !draft.levelId
      ) {
        setFormError(copy.common.required)
        return
      }
      const payload = {
        name: draft.name.trim(),
        departmentId: draft.departmentId,
        levelId: draft.levelId,
        studentCount: Number(draft.studentCount) || 0,
      }
      if (editor.id) await groups.update(editor.id, payload)
      else await groups.create({ id: createId('group'), ...payload })
    } else if (editor.tab === 'subjects') {
      if (
        !draft.code.trim() ||
        !draft.nameFr.trim() ||
        !draft.nameAr.trim() ||
        !draft.departmentId
      ) {
        setFormError(copy.common.required)
        return
      }
      const payload = {
        code: draft.code.trim().toUpperCase(),
        name: { fr: draft.nameFr.trim(), ar: draft.nameAr.trim() },
        departmentId: draft.departmentId,
        semester: Number(draft.semester) || 1,
        credits: Number(draft.credits) || 1,
      }
      if (editor.id) await subjects.update(editor.id, payload)
      else await subjects.create({ id: createId('sub'), ...payload })
    } else if (editor.tab === 'years') {
      if (!draft.label.trim()) {
        setFormError(copy.common.required)
        return
      }
      const payload = {
        label: draft.label.trim(),
        startYear: Number(draft.startYear) || new Date().getFullYear(),
      }
      if (editor.id) await years.update(editor.id, payload)
      else await years.create({ id: createId('year'), ...payload })
    } else if (editor.tab === 'specialties') {
      if (
        !draft.code.trim() ||
        !draft.nameFr.trim() ||
        !draft.nameAr.trim() ||
        !draft.departmentId
      ) {
        setFormError(copy.common.required)
        return
      }
      const payload = {
        code: draft.code.trim().toUpperCase(),
        name: { fr: draft.nameFr.trim(), ar: draft.nameAr.trim() },
        departmentId: draft.departmentId,
      }
      if (editor.id) await specialties.update(editor.id, payload)
      else await specialties.create({ id: createId('spec'), ...payload })
    } else {
      if (!draft.code.trim() || !draft.building.trim()) {
        setFormError(copy.common.required)
        return
      }
      const payload = {
        code: draft.code.trim().toUpperCase(),
        building: draft.building.trim(),
        capacity: Number(draft.capacity) || 0,
        type: draft.roomType,
      }
      if (editor.id) await rooms.update(editor.id, payload)
      else await rooms.create({ id: createId('room'), ...payload })
    }

    auditWrite(
      editor.id ? 'academic_updated' : 'academic_created',
      editor.tab,
      editor.id ?? draft.code.trim().toUpperCase() ?? '',
      draft.nameFr.trim() || draft.name.trim() || draft.label.trim() || draft.code.trim(),
    )
    setEditor(null)
    setSaved(true)
  }

  const handleDelete = async () => {
    if (!deleting || !gate.canWrite) return
    auditWrite(
      'academic_deleted',
      deleting.tab,
      deleting.id ?? '',
      itemName(deleting.tab, deleting.id ?? ''),
    )
    if (deleting.tab === 'departments') await departments.remove(deleting.id!)
    if (deleting.tab === 'levels') await levels.remove(deleting.id!)
    if (deleting.tab === 'groups') await groups.remove(deleting.id!)
    if (deleting.tab === 'subjects') await subjects.remove(deleting.id!)
    if (deleting.tab === 'rooms') await rooms.remove(deleting.id!)
    if (deleting.tab === 'years') await years.remove(deleting.id!)
    if (deleting.tab === 'specialties') await specialties.remove(deleting.id!)
    setDeleting(null)
  }

  const itemName = (currentTab: StructureTab, id: string) => {
    if (currentTab === 'departments') {
      const item = departments.items.find((entry) => entry.id === id)
      return item ? pick(item.name, language) : ''
    }
    if (currentTab === 'levels') {
      const item = levels.items.find((entry) => entry.id === id)
      return item ? pick(item.name, language) : ''
    }
    if (currentTab === 'groups') {
      return groups.items.find((entry) => entry.id === id)?.name ?? ''
    }
    if (currentTab === 'subjects') {
      const item = subjects.items.find((entry) => entry.id === id)
      return item ? pick(item.name, language) : ''
    }
    if (currentTab === 'years') {
      return years.items.find((entry) => entry.id === id)?.label ?? ''
    }
    if (currentTab === 'specialties') {
      const item = specialties.items.find((entry) => entry.id === id)
      return item ? pick(item.name, language) : ''
    }
    return rooms.items.find((entry) => entry.id === id)?.code ?? ''
  }

  const departmentOptions = departments.items.map((item) => ({
    value: item.id,
    label: `${item.code} — ${pick(item.name, language)}`,
  }))
  const levelOptions = levels.items.map((item) => ({
    value: item.id,
    label: `${item.code} — ${pick(item.name, language)}`,
  }))

  return (
    <DemoPage
      title={copy.structure.title}
      description={copy.structure.description}
      actions={
        gate.canWrite ? (
          <Button onClick={openCreate}>{copy.common.add}</Button>
        ) : undefined
      }
    >
      <WriteGateNote
        kind="admin"
        canWrite={gate.canWrite}
        permissionOff={gate.permissionOff}
      />
      <div
        role="tablist"
        aria-label={copy.structure.title}
        className="flex gap-2 overflow-x-auto pb-1"
      >
        {tabs.map((entry) => (
          <button
            key={entry}
            type="button"
            role="tab"
            aria-selected={tab === entry}
            onClick={() => {
              setTab(entry)
              setSearch('')
            }}
            className={cn(
              'shrink-0 rounded-xl px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue',
              tab === entry
                ? 'bg-campus-navy text-white'
                : 'border border-campus-navy/10 bg-campus-white text-campus-navy/70 hover:bg-campus-navy/5',
            )}
          >
            {copy.structure.tabs[entry]}
            <span className="ms-1.5 text-xs opacity-60">
              {entry === 'departments'
                ? departments.items.length
                : entry === 'levels'
                  ? levels.items.length
                  : entry === 'groups'
                    ? groups.items.length
                    : entry === 'subjects'
                      ? subjects.items.length
                      : entry === 'rooms'
                        ? rooms.items.length
                        : entry === 'years'
                          ? years.items.length
                          : specialties.items.length}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-4">
        <DemoToolbar
          search={search}
          onSearchChange={setSearch}
          placeholder={copy.common.searchPlaceholder}
          resultCount={counts[tab]}
        />
      </div>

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
        ) : counts[tab] === 0 ? (
          <DemoEmpty
            title={copy.structure.emptyTitles[tab]}
            description={copy.structure.emptyText}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {tab === 'departments'
              ? filteredDepartments.map((item) => (
                  <DepartmentCard
                    key={item.id}
                    item={item}
                    groupCount={groups.items.filter((g) => g.departmentId === item.id).length}
                    subjectCount={subjects.items.filter((s) => s.departmentId === item.id).length}
                    language={language}
                    labels={{
                      groups: copy.structure.tabs.groups,
                      subjects: copy.structure.tabs.subjects,
                    }}
                    editLabel={copy.common.edit}
                    deleteLabel={copy.common.delete}
                    relatedLabel={copy.structure.related}
                    onEdit={gate.canWrite ? () => openEdit('departments', item.id) : undefined}
                    onDelete={gate.canWrite ? () => setDeleting({ tab: 'departments', id: item.id }) : undefined}
                  />
                ))
              : null}

            {tab === 'levels'
              ? filteredLevels.map((item) => (
                  <LevelCard
                    key={item.id}
                    item={item}
                    groupCount={groups.items.filter((g) => g.levelId === item.id).length}
                    language={language}
                    labels={{
                      groups: copy.structure.tabs.groups,
                      rank: copy.structure.fields.rank,
                    }}
                    editLabel={copy.common.edit}
                    deleteLabel={copy.common.delete}
                    relatedLabel={copy.structure.related}
                    onEdit={gate.canWrite ? () => openEdit('levels', item.id) : undefined}
                    onDelete={gate.canWrite ? () => setDeleting({ tab: 'levels', id: item.id }) : undefined}
                  />
                ))
              : null}

            {tab === 'groups'
              ? filteredGroups.map((item) => (
                  <GroupCard
                    key={item.id}
                    item={item}
                    department={departmentName(item.departmentId)}
                    level={levelName(item.levelId)}
                    labels={{
                      department: copy.structure.fields.department,
                      level: copy.structure.fields.level,
                      studentCount: copy.structure.fields.studentCount,
                    }}
                    editLabel={copy.common.edit}
                    deleteLabel={copy.common.delete}
                    onEdit={gate.canWrite ? () => openEdit('groups', item.id) : undefined}
                    onDelete={gate.canWrite ? () => setDeleting({ tab: 'groups', id: item.id }) : undefined}
                  />
                ))
              : null}

            {tab === 'subjects'
              ? filteredSubjects.map((item) => (
                  <SubjectCard
                    key={item.id}
                    item={item}
                    department={departmentName(item.departmentId)}
                    language={language}
                    labels={{
                      department: copy.structure.fields.department,
                      semester: copy.structure.fields.semester,
                      credits: copy.structure.fields.credits,
                    }}
                    editLabel={copy.common.edit}
                    deleteLabel={copy.common.delete}
                    onEdit={gate.canWrite ? () => openEdit('subjects', item.id) : undefined}
                    onDelete={gate.canWrite ? () => setDeleting({ tab: 'subjects', id: item.id }) : undefined}
                  />
                ))
              : null}

            {tab === 'rooms'
              ? filteredRooms.map((item) => (
                  <RoomCard
                    key={item.id}
                    item={item}
                    typeLabel={copy.structure.roomTypes[item.type]}
                    labels={{
                      building: copy.structure.fields.building,
                      capacity: copy.structure.fields.capacity,
                    }}
                    editLabel={copy.common.edit}
                    deleteLabel={copy.common.delete}
                    onEdit={gate.canWrite ? () => openEdit('rooms', item.id) : undefined}
                    onDelete={gate.canWrite ? () => setDeleting({ tab: 'rooms', id: item.id }) : undefined}
                  />
                ))
              : null}

            {tab === 'years'
              ? filteredYears.map((item) => (
                  <YearCard
                    key={item.id}
                    item={item}
                    labels={{
                      startYear: copy.structure.fields.startYear,
                    }}
                    editLabel={copy.common.edit}
                    deleteLabel={copy.common.delete}
                    onEdit={gate.canWrite ? () => openEdit('years', item.id) : undefined}
                    onDelete={gate.canWrite ? () => setDeleting({ tab: 'years', id: item.id }) : undefined}
                  />
                ))
              : null}

            {tab === 'specialties'
              ? filteredSpecialties.map((item) => (
                  <SpecialtyCard
                    key={item.id}
                    item={item}
                    department={departmentName(item.departmentId)}
                    language={language}
                    labels={{
                      department: copy.structure.fields.department,
                    }}
                    editLabel={copy.common.edit}
                    deleteLabel={copy.common.delete}
                    onEdit={gate.canWrite ? () => openEdit('specialties', item.id) : undefined}
                    onDelete={gate.canWrite ? () => setDeleting({ tab: 'specialties', id: item.id }) : undefined}
                  />
                ))
              : null}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(editor)}
        title={
          editor
            ? editor.id
              ? copy.structure.editTitles[editor.tab]
              : copy.structure.addTitles[editor.tab]
            : ''
        }
        description={copy.common.demoActionNote}
        onClose={() => setEditor(null)}
        closeLabel={copy.common.close}
        footer={
          <>
            <Button variant="outline" onClick={() => setEditor(null)}>
              {copy.common.cancel}
            </Button>
            <Button type="submit" form="structure-form">
              {copy.common.save}
            </Button>
          </>
        }
      >
        <form
          id="structure-form"
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void handleSave()
          }}
        >
          {editor?.tab === 'departments' ? (
            <>
              <FormField
                label={copy.structure.fields.code}
                value={draft.code}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, code: event.target.value }))
                }
                required
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label={copy.structure.fields.nameFr}
                  value={draft.nameFr}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, nameFr: event.target.value }))
                  }
                  required
                />
                <FormField
                  label={copy.structure.fields.nameAr}
                  value={draft.nameAr}
                  dir="rtl"
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, nameAr: event.target.value }))
                  }
                  required
                />
              </div>
              <FormField
                label={copy.structure.fields.head}
                value={draft.head}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, head: event.target.value }))
                }
              />
            </>
          ) : null}

          {editor?.tab === 'levels' ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label={copy.structure.fields.code}
                  value={draft.code}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, code: event.target.value }))
                  }
                  required
                />
                <FormField
                  label={copy.structure.fields.rank}
                  type="number"
                  min={1}
                  value={draft.rank}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, rank: event.target.value }))
                  }
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label={copy.structure.fields.nameFr}
                  value={draft.nameFr}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, nameFr: event.target.value }))
                  }
                  required
                />
                <FormField
                  label={copy.structure.fields.nameAr}
                  value={draft.nameAr}
                  dir="rtl"
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, nameAr: event.target.value }))
                  }
                  required
                />
              </div>
            </>
          ) : null}

          {editor?.tab === 'groups' ? (
            <>
              <FormField
                label={copy.common.name}
                value={draft.name}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, name: event.target.value }))
                }
                required
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField
                  label={copy.structure.fields.department}
                  value={draft.departmentId}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      departmentId: event.target.value,
                    }))
                  }
                  options={departmentOptions}
                />
                <SelectField
                  label={copy.structure.fields.level}
                  value={draft.levelId}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      levelId: event.target.value,
                    }))
                  }
                  options={levelOptions}
                />
              </div>
              <FormField
                label={copy.structure.fields.studentCount}
                type="number"
                min={0}
                value={draft.studentCount}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    studentCount: event.target.value,
                  }))
                }
              />
            </>
          ) : null}

          {editor?.tab === 'subjects' ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label={copy.structure.fields.code}
                  value={draft.code}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, code: event.target.value }))
                  }
                  required
                />
                <SelectField
                  label={copy.structure.fields.department}
                  value={draft.departmentId}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      departmentId: event.target.value,
                    }))
                  }
                  options={departmentOptions}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label={copy.structure.fields.nameFr}
                  value={draft.nameFr}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, nameFr: event.target.value }))
                  }
                  required
                />
                <FormField
                  label={copy.structure.fields.nameAr}
                  value={draft.nameAr}
                  dir="rtl"
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, nameAr: event.target.value }))
                  }
                  required
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label={copy.structure.fields.semester}
                  type="number"
                  min={1}
                  max={6}
                  value={draft.semester}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      semester: event.target.value,
                    }))
                  }
                />
                <FormField
                  label={copy.structure.fields.credits}
                  type="number"
                  min={1}
                  max={12}
                  value={draft.credits}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      credits: event.target.value,
                    }))
                  }
                />
              </div>
            </>
          ) : null}

          {editor?.tab === 'years' ? (
            <>
              <FormField
                label={copy.structure.fields.label}
                value={draft.label}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, label: event.target.value }))
                }
                required
              />
              <FormField
                label={copy.structure.fields.startYear}
                type="number"
                min={2000}
                max={2100}
                value={draft.startYear}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    startYear: event.target.value,
                  }))
                }
              />
            </>
          ) : null}

          {editor?.tab === 'specialties' ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label={copy.structure.fields.code}
                  value={draft.code}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, code: event.target.value }))
                  }
                  required
                />
                <SelectField
                  label={copy.structure.fields.department}
                  value={draft.departmentId}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      departmentId: event.target.value,
                    }))
                  }
                  options={departmentOptions}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label={copy.structure.fields.nameFr}
                  value={draft.nameFr}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, nameFr: event.target.value }))
                  }
                  required
                />
                <FormField
                  label={copy.structure.fields.nameAr}
                  value={draft.nameAr}
                  dir="rtl"
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, nameAr: event.target.value }))
                  }
                  required
                />
              </div>
            </>
          ) : null}

          {editor?.tab === 'rooms' ? (
            <>
              <FormField
                label={copy.structure.fields.code}
                value={draft.code}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, code: event.target.value }))
                }
                required
              />
              <FormField
                label={copy.structure.fields.building}
                value={draft.building}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, building: event.target.value }))
                }
                required
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label={copy.structure.fields.capacity}
                  type="number"
                  min={1}
                  value={draft.capacity}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      capacity: event.target.value,
                    }))
                  }
                />
                <SelectField
                  label={copy.structure.fields.roomType}
                  value={draft.roomType}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      roomType: event.target.value as Room['type'],
                    }))
                  }
                  options={Object.entries(copy.structure.roomTypes).map(
                    ([value, label]) => ({ value, label }),
                  )}
                />
              </div>
            </>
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
        description={
          deleting
            ? `${itemName(deleting.tab, deleting.id ?? '')} — ${copy.common.demoActionNote}`
            : copy.common.demoActionNote
        }
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          void handleDelete()
        }}
      />
    </DemoPage>
  )
}

function CardActions({
  onEdit,
  onDelete,
  editLabel,
  deleteLabel,
}: {
  onEdit?: () => void
  onDelete?: () => void
  editLabel: string
  deleteLabel: string
}) {
  // Lot 8: read-only for non-admins — no write buttons at all.
  if (!onEdit && !onDelete) return null
  return (
    <div className="mt-4 flex items-center gap-1 border-t border-campus-navy/10 pt-3">
      {onEdit ? (
        <Button variant="ghost" size="sm" onClick={onEdit}>
          {editLabel}
        </Button>
      ) : null}
      {onDelete ? (
        <Button
          variant="ghost"
          size="sm"
          className="text-red-600 hover:bg-red-50"
          onClick={onDelete}
        >
          {deleteLabel}
        </Button>
      ) : null}
    </div>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-campus-navy/40 rtl:tracking-normal">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm font-semibold text-campus-navy">{value}</dd>
    </div>
  )
}

function DepartmentCard({
  item,
  groupCount,
  subjectCount,
  language,
  editLabel,
  deleteLabel,
  relatedLabel,
  labels,
  onEdit,
  onDelete,
}: {
  item: Department
  groupCount: number
  subjectCount: number
  language: 'fr' | 'ar'
  editLabel: string
  deleteLabel: string
  relatedLabel: string
  labels: { groups: string; subjects: string }
  onEdit?: () => void
  onDelete?: () => void
}) {
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-campus-teal/10 text-sm font-extrabold text-campus-teal">
          {item.code}
        </span>
        <Badge tone="neutral">{relatedLabel}</Badge>
      </div>
      <h2 className="mt-3 text-lg font-bold text-campus-navy">
        {pick(item.name, language)}
      </h2>
      <p className="mt-1 text-sm text-campus-navy/55">{item.head}</p>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        <Detail label={labels.groups} value={String(groupCount)} />
        <Detail label={labels.subjects} value={String(subjectCount)} />
      </dl>
      <CardActions
        onEdit={onEdit}
        onDelete={onDelete}
        editLabel={editLabel}
        deleteLabel={deleteLabel}
      />
    </Card>
  )
}

function LevelCard({
  item,
  groupCount,
  language,
  editLabel,
  deleteLabel,
  relatedLabel,
  labels,
  onEdit,
  onDelete,
}: {
  item: AcademicLevel
  groupCount: number
  language: 'fr' | 'ar'
  editLabel: string
  deleteLabel: string
  relatedLabel: string
  labels: { groups: string; rank: string }
  onEdit?: () => void
  onDelete?: () => void
}) {
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-campus-blue/10 text-sm font-extrabold text-campus-blue">
          {item.code}
        </span>
        <Badge tone="neutral">{relatedLabel}</Badge>
      </div>
      <h2 className="mt-3 text-lg font-bold text-campus-navy">
        {pick(item.name, language)}
      </h2>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        <Detail label={labels.rank} value={String(item.rank)} />
        <Detail label={labels.groups} value={String(groupCount)} />
      </dl>
      <CardActions
        onEdit={onEdit}
        onDelete={onDelete}
        editLabel={editLabel}
        deleteLabel={deleteLabel}
      />
    </Card>
  )
}

function GroupCard({
  item,
  department,
  level,
  labels,
  editLabel,
  deleteLabel,
  onEdit,
  onDelete,
}: {
  item: AcademicGroup
  department: string
  level: string
  labels: { department: string; level: string; studentCount: string }
  editLabel: string
  deleteLabel: string
  onEdit?: () => void
  onDelete?: () => void
}) {
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-campus-navy/10 text-sm font-extrabold text-campus-navy">
          {item.name}
        </span>
        <Badge tone="teal">{item.studentCount}</Badge>
      </div>
      <dl className="mt-4 grid gap-3">
        <Detail label={labels.department} value={department} />
        <Detail label={labels.level} value={level} />
        <Detail label={labels.studentCount} value={String(item.studentCount)} />
      </dl>
      <CardActions
        onEdit={onEdit}
        onDelete={onDelete}
        editLabel={editLabel}
        deleteLabel={deleteLabel}
      />
    </Card>
  )
}

function SubjectCard({
  item,
  department,
  language,
  labels,
  editLabel,
  deleteLabel,
  onEdit,
  onDelete,
}: {
  item: Subject
  department: string
  language: 'fr' | 'ar'
  labels: { department: string; semester: string; credits: string }
  editLabel: string
  deleteLabel: string
  onEdit?: () => void
  onDelete?: () => void
}) {
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-campus-blue/10 text-[11px] font-extrabold text-campus-blue">
          {item.code}
        </span>
        <Badge tone="accent">S{item.semester}</Badge>
      </div>
      <h2 className="mt-3 text-lg font-bold text-campus-navy">
        {pick(item.name, language)}
      </h2>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        <Detail label={labels.department} value={department} />
        <Detail label={labels.credits} value={String(item.credits)} />
        <Detail label={labels.semester} value={`S${item.semester}`} />
      </dl>
      <CardActions
        onEdit={onEdit}
        onDelete={onDelete}
        editLabel={editLabel}
        deleteLabel={deleteLabel}
      />
    </Card>
  )
}

function RoomCard({
  item,
  typeLabel,
  labels,
  editLabel,
  deleteLabel,
  onEdit,
  onDelete,
}: {
  item: Room
  typeLabel: string
  labels: { building: string; capacity: string }
  editLabel: string
  deleteLabel: string
  onEdit?: () => void
  onDelete?: () => void
}) {
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-campus-teal/10 text-[11px] font-extrabold text-campus-teal">
          {item.code}
        </span>
        <Badge tone="blue">{typeLabel}</Badge>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        <Detail label={labels.building} value={item.building} />
        <Detail label={labels.capacity} value={String(item.capacity)} />
      </dl>
      <CardActions
        onEdit={onEdit}
        onDelete={onDelete}
        editLabel={editLabel}
        deleteLabel={deleteLabel}
      />
    </Card>
  )
}

function YearCard({
  item,
  labels,
  editLabel,
  deleteLabel,
  onEdit,
  onDelete,
}: {
  item: AcademicYear
  labels: { startYear: string }
  editLabel: string
  deleteLabel: string
  onEdit?: () => void
  onDelete?: () => void
}) {
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-campus-navy/10 text-[11px] font-extrabold text-campus-navy">
          {item.startYear}
        </span>
        <Badge tone="blue">{item.label}</Badge>
      </div>
      <h2 className="mt-3 text-lg font-bold text-campus-navy">{item.label}</h2>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        <Detail label={labels.startYear} value={String(item.startYear)} />
      </dl>
      <CardActions
        onEdit={onEdit}
        onDelete={onDelete}
        editLabel={editLabel}
        deleteLabel={deleteLabel}
      />
    </Card>
  )
}

function SpecialtyCard({
  item,
  department,
  language,
  labels,
  editLabel,
  deleteLabel,
  onEdit,
  onDelete,
}: {
  item: Specialty
  department: string
  language: 'fr' | 'ar'
  labels: { department: string }
  editLabel: string
  deleteLabel: string
  onEdit?: () => void
  onDelete?: () => void
}) {
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-campus-teal/10 text-sm font-extrabold text-campus-teal">
          {item.code}
        </span>
        <Badge tone="teal">{department}</Badge>
      </div>
      <h2 className="mt-3 text-lg font-bold text-campus-navy">
        {pick(item.name, language)}
      </h2>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        <Detail label={labels.department} value={department} />
      </dl>
      <CardActions
        onEdit={onEdit}
        onDelete={onDelete}
        editLabel={editLabel}
        deleteLabel={deleteLabel}
      />
    </Card>
  )
}

export default function StructurePage() {
  const { language } = useLanguage()
  const copy = connectionCopy[language]

  // Cut-over module: real departments/levels/groups from Supabase
  // when configured; the labelled demo structure only in Demo Mode.
  if (isRealModule('academicStructure')) {
    return (
      <RealPage title={copy.structure.title} description={copy.structure.description}>
        <RealStructure />
      </RealPage>
    )
  }

  return <DemoStructurePage />
}
