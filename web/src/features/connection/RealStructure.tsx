import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import { ConfirmDialog } from '../../components/demo/ConfirmDialog'
import { CheckboxField, SelectField } from '../../components/demo/Fields'
import { useAuth } from '../auth'
import { useDemoCopy } from '../demo/useDemoCopy'
import { connectionCopy } from './copy'
import {
  canManageStructure,
  createDepartment,
  createGroup,
  createLevel,
  deleteDepartment,
  deleteGroup,
  deleteLevel,
  listAcademicStructure,
  updateDepartment,
  updateGroup,
  updateLevel,
  validateDepartmentInput,
  validateGroupInput,
  validateLevelInput,
  type AcademicStructure,
} from './structureService'

type Section = 'departments' | 'levels' | 'groups'

interface FormState {
  id: string | null
  code: string
  nameFr: string
  nameAr: string
  rank: string
  departmentId: string
  levelId: string
  isActive: boolean
}

const emptyForm: FormState = {
  id: null,
  code: '',
  nameFr: '',
  nameAr: '',
  rank: '',
  departmentId: '',
  levelId: '',
  isActive: true,
}

/**
 * Real academic structure (cut-over module): departments, levels and
 * groups from Supabase. Read for authenticated users; admin CRUD
 * gated by `manage_academic_structure` (RLS enforces it server-side).
 * Starts empty — official structure is entered by administration,
 * never invented here.
 */
export function RealStructure() {
  const { session, role, adminPermissions } = useAuth()
  const { language, copy: demoCopy } = useDemoCopy()
  const copy = connectionCopy[language]
  const [structure, setStructure] = useState<AcademicStructure | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [section, setSection] = useState<Section>('departments')
  const [form, setForm] = useState<FormState | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<{ section: Section; id: string } | null>(null)

  const canManage = canManageStructure(role, adminPermissions)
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
      const result = await listAcademicStructure()
      if (!active) return
      if (result.error) setError(true)
      else setStructure(result.data)
      setLoading(false)
    })()
    return () => {
      active = false
    }
  }, [session, reloadKey])

  if (!session) {
    return (
      <Card className="p-6 text-center">
        <p className="text-sm leading-7 text-campus-navy/70">{copy.loginRequired}</p>
        <Link
          to="/auth/login"
          className="mt-4 inline-flex rounded-xl bg-campus-navy px-4 py-2.5 text-sm font-semibold text-white"
        >
          {demoCopy.messages.login}
        </Link>
      </Card>
    )
  }

  const nameOf = (fr: string | null, ar: string | null, code: string) =>
    (language === 'ar' ? ar : fr) ?? code

  const save = async () => {
    if (!form) return
    setFormError(null)
    setSaving(true)
    let result
    if (section === 'departments') {
      const input = {
        code: form.code,
        nameFr: form.nameFr,
        nameAr: form.nameAr,
        isActive: form.isActive,
      }
      if (validateDepartmentInput(input).length > 0) {
        setFormError(copy.structure.validation)
        setSaving(false)
        return
      }
      result = form.id
        ? await updateDepartment(form.id, input)
        : await createDepartment(input)
    } else if (section === 'levels') {
      const input = {
        code: form.code,
        nameFr: form.nameFr,
        nameAr: form.nameAr,
        rank: Number(form.rank),
        isActive: form.isActive,
      }
      if (validateLevelInput(input).length > 0) {
        setFormError(copy.structure.validation)
        setSaving(false)
        return
      }
      result = form.id
        ? await updateLevel(form.id, input)
        : await createLevel(input)
    } else {
      const input = {
        code: form.code,
        nameFr: form.nameFr,
        nameAr: form.nameAr,
        departmentId: form.departmentId,
        levelId: form.levelId,
        isActive: form.isActive,
      }
      if (validateGroupInput(input).length > 0) {
        setFormError(copy.structure.validation)
        setSaving(false)
        return
      }
      result = form.id
        ? await updateGroup(form.id, input)
        : await createGroup(input)
    }
    setSaving(false)
    if (result.error) {
      setFormError(copy.saveError)
      return
    }
    setForm(null)
    reload()
  }

  const confirmDelete = async () => {
    if (!deleting) return
    const result =
      deleting.section === 'departments'
        ? await deleteDepartment(deleting.id)
        : deleting.section === 'levels'
          ? await deleteLevel(deleting.id)
          : await deleteGroup(deleting.id)
    setDeleting(null)
    if (!result.error) reload()
  }

  const rows: {
    id: string
    code: string
    label: string
    detail: string
    isActive: boolean
    form: FormState
  }[] =
    section === 'departments'
      ? (structure?.departments ?? []).map((department) => ({
          id: department.id,
          code: department.code,
          label: nameOf(department.name_fr, department.name_ar, department.code),
          detail: department.code,
          isActive: department.is_active,
          form: {
            ...emptyForm,
            id: department.id,
            code: department.code,
            nameFr: department.name_fr,
            nameAr: department.name_ar,
            isActive: department.is_active,
          },
        }))
      : section === 'levels'
        ? (structure?.levels ?? []).map((level) => ({
            id: level.id,
            code: level.code,
            label: nameOf(level.name_fr, level.name_ar, level.code),
            detail: `${level.code} · ${copy.structure.rank} ${level.rank}`,
            isActive: level.is_active,
            form: {
              ...emptyForm,
              id: level.id,
              code: level.code,
              nameFr: level.name_fr,
              nameAr: level.name_ar,
              rank: String(level.rank),
              isActive: level.is_active,
            },
          }))
        : (structure?.groups ?? []).map((group) => {
            const department = structure?.departments.find(
              (item) => item.id === group.department_id,
            )
            const level = structure?.levels.find(
              (item) => item.id === group.level_id,
            )
            return {
              id: group.id,
              code: group.code,
              label: nameOf(group.name_fr, group.name_ar, group.code),
              detail: [
                group.code,
                department
                  ? nameOf(department.name_fr, department.name_ar, department.code)
                  : null,
                level ? nameOf(level.name_fr, level.name_ar, level.code) : null,
              ]
                .filter(Boolean)
                .join(' · '),
              isActive: group.is_active,
              form: {
                ...emptyForm,
                id: group.id,
                code: group.code,
                nameFr: group.name_fr ?? '',
                nameAr: group.name_ar ?? '',
                departmentId: group.department_id,
                levelId: group.level_id,
                isActive: group.is_active,
              },
            }
          })

  const emptyText =
    section === 'departments'
      ? copy.structure.emptyDepartments
      : section === 'levels'
        ? copy.structure.emptyLevels
        : copy.structure.emptyGroups

  return (
    <div>
      {!canManage ? (
        <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
          {copy.structure.noPermission}
        </p>
      ) : null}

      <div className="mb-5 flex flex-wrap gap-2" role="tablist">
        {(
          [
            ['departments', copy.structure.departments],
            ['levels', copy.structure.levels],
            ['groups', copy.structure.groups],
          ] as [Section, string][]
        ).map(([value, label]) => (
          <Button
            key={value}
            variant={section === value ? 'primary' : 'outline'}
            onClick={() => {
              setSection(value)
              setForm(null)
            }}
          >
            {label}
          </Button>
        ))}
        {canManage && !form ? (
          <Button className="ms-auto" onClick={() => setForm(emptyForm)}>
            {copy.structure.add}
          </Button>
        ) : null}
      </div>

      {canManage && form ? (
        <Card className="mb-6 p-5">
          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              label={copy.structure.code}
              value={form.code}
              onChange={(event) => setForm({ ...form, code: event.target.value })}
            />
            {section === 'levels' ? (
              <FormField
                label={copy.structure.rank}
                type="number"
                min={1}
                value={form.rank}
                onChange={(event) => setForm({ ...form, rank: event.target.value })}
              />
            ) : null}
            <FormField
              label={copy.structure.nameFr}
              value={form.nameFr}
              onChange={(event) => setForm({ ...form, nameFr: event.target.value })}
            />
            <FormField
              label={copy.structure.nameAr}
              value={form.nameAr}
              dir="rtl"
              onChange={(event) => setForm({ ...form, nameAr: event.target.value })}
            />
            {section === 'groups' ? (
              <>
                <SelectField
                  label={copy.structure.department}
                  value={form.departmentId}
                  options={[
                    { value: '', label: copy.structure.department },
                    ...(structure?.departments ?? []).map((department) => ({
                      value: department.id,
                      label: nameOf(
                        department.name_fr,
                        department.name_ar,
                        department.code,
                      ),
                    })),
                  ]}
                  onChange={(event) =>
                    setForm({ ...form, departmentId: event.target.value })
                  }
                />
                <SelectField
                  label={copy.structure.level}
                  value={form.levelId}
                  options={[
                    { value: '', label: copy.structure.level },
                    ...(structure?.levels ?? []).map((level) => ({
                      value: level.id,
                      label: nameOf(level.name_fr, level.name_ar, level.code),
                    })),
                  ]}
                  onChange={(event) =>
                    setForm({ ...form, levelId: event.target.value })
                  }
                />
              </>
            ) : null}
          </div>
          <div className="mt-4">
            <CheckboxField
              label={copy.structure.active}
              checked={form.isActive}
              onChange={(checked) => setForm({ ...form, isActive: checked })}
            />
          </div>
          {formError ? (
            <p className="mt-3 text-sm font-medium text-red-600">{formError}</p>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button onClick={() => void save()} disabled={saving}>
              {copy.structure.save}
            </Button>
            <Button variant="outline" onClick={() => setForm(null)}>
              {copy.structure.cancel}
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
      ) : rows.length === 0 ? (
        <Card className="p-6 text-center">
          <p className="text-sm leading-7 text-campus-navy/65">{emptyText}</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((row) => (
            <Card key={row.id} className="flex flex-col p-5">
              <div className="flex items-center gap-2">
                <Badge tone="blue">{row.code}</Badge>
                <Badge tone={row.isActive ? 'teal' : 'neutral'}>
                  {row.isActive ? copy.structure.active : copy.structure.inactive}
                </Badge>
              </div>
              <h2 className="mt-3 text-lg font-bold text-campus-navy">{row.label}</h2>
              <p className="mt-1 flex-1 text-sm text-campus-navy/60">{row.detail}</p>
              {canManage ? (
                <div className="mt-4 flex gap-2 border-t border-campus-navy/10 pt-3">
                  <Button size="sm" variant="outline" onClick={() => setForm(row.form)}>
                    {copy.structure.edit}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setDeleting({ section, id: row.id })}
                  >
                    {copy.structure.delete}
                  </Button>
                </div>
              ) : null}
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title={copy.structure.delete}
        description={copy.structure.deleteConfirm}
        confirmLabel={copy.structure.delete}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  )
}
