import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import { ConfirmDialog } from '../../components/demo/ConfirmDialog'
import { SelectField, TextareaField } from '../../components/demo/Fields'
import { useAuth } from '../auth'
import { useDemoCopy } from '../demo/useDemoCopy'
import { formatDate, formatNumber } from '../demo/utils'
import type {
  AcademicSubject,
  GradeAssessment,
  GradeAssessmentStatus,
  GradeAssessmentType,
  GradeAuditEvent,
  GradeEntry,
  GradeRosterStudent,
} from '../../types/database'
import { connectionCopy } from './copy'
import { gradesCopy } from './gradesCopy'
import {
  allowedTransitions,
  canCreateAssessment,
  canEditEntries,
  canReviewGrades,
  canViewGradeAudit,
  createAssessment,
  deleteAssessment,
  deleteEntry,
  gradeRoster,
  isEntryFilled,
  isOwnerEditable,
  listAdminAssessments,
  listAssessmentEntries,
  listEntryNotes,
  listGradeAudit,
  listProfileNames,
  listStudentResults,
  listTeacherAssessments,
  provisionalAverage,
  transitionAssessment,
  transitionNeedsReason,
  updateAssessmentDraft,
  upsertEntries,
  upsertEntryNote,
  validateAssessmentInput,
  validateEntryInput,
  validateReason,
  type AssessmentInput,
  type EntryInput,
  type StudentResult,
} from './gradesService'
import {
  listSubjects,
  listMyTaughtSubjectIds,
} from './academicService'
import {
  listAcademicStructure,
  type AcademicStructure,
} from './structureService'

/**
 * Real (cut-over) results/grades, Lot B (SQL 12).
 *
 * Role views mirror the SQL circuit: student = own published entries
 * only; teacher = own assessments + entry grid + submit; admin with
 * publish_grades = review/publish/correction queue + audit. Lists are
 * whatever RLS returns; no demo data is ever shown here.
 */

function useCtx() {
  const { session, profile, role, adminPermissions } = useAuth()
  const { language, copy: demoCopy } = useDemoCopy()
  return {
    session,
    userId: profile?.id ?? session?.user.id ?? null,
    role,
    adminPermissions,
    language,
    demoCopy,
    copy: gradesCopy[language],
    base: connectionCopy[language],
  }
}

type Ctx = ReturnType<typeof useCtx>

function localized(language: string, fr: string | null, ar: string | null) {
  return (language === 'ar' ? ar : fr) ?? fr ?? ar ?? ''
}

const statusTone: Record<
  GradeAssessmentStatus,
  'blue' | 'teal' | 'accent' | 'navy' | 'neutral'
> = {
  draft: 'neutral',
  submitted: 'blue',
  under_review: 'accent',
  approved: 'blue',
  rejected: 'navy',
  published: 'teal',
  correcting: 'accent',
}

function StatusBadge({ ctx, status }: { ctx: Ctx; status: GradeAssessmentStatus }) {
  return <Badge tone={statusTone[status]}>{ctx.copy.statuses[status]}</Badge>
}

function Notice({ children }: { children: string }) {
  return (
    <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
      {children}
    </p>
  )
}

function LoginRequired({ ctx }: { ctx: Ctx }) {
  return (
    <Card className="p-6 text-center">
      <p className="text-sm leading-7 text-campus-navy/70">
        {ctx.base.loginRequired}
      </p>
      <Link
        to="/auth/login"
        className="mt-4 inline-flex rounded-xl bg-campus-navy px-4 py-2.5 text-sm font-semibold text-white"
      >
        {ctx.demoCopy.messages.login}
      </Link>
    </Card>
  )
}

interface SharedData {
  subjects: AcademicSubject[]
  structure: AcademicStructure | null
  taughtSubjectIds: string[]
}

function useSharedData(ctx: Ctx, reloadKey: number) {
  const [data, setData] = useState<SharedData>({
    subjects: [],
    structure: null,
    taughtSubjectIds: [],
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  useEffect(() => {
    if (!ctx.userId) return
    let cancelled = false
    void (async () => {
      setLoading(true)
      const [subjects, structure, taught] = await Promise.all([
        listSubjects(),
        listAcademicStructure(),
        ctx.role === 'teacher'
          ? listMyTaughtSubjectIds(ctx.userId as string)
          : Promise.resolve({ data: [] as string[], error: null }),
      ])
      if (cancelled) return
      setLoading(false)
      if (subjects.error || structure.error || taught.error) {
        setError(true)
        return
      }
      setError(false)
      setData({
        subjects: subjects.data ?? [],
        structure: structure.data,
        taughtSubjectIds: taught.data ?? [],
      })
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx.userId, ctx.role, reloadKey])
  return { data, loading, error }
}

function subjectName(
  ctx: Ctx,
  subjects: AcademicSubject[],
  subjectId: string,
): string {
  const subject = subjects.find((item) => item.id === subjectId)
  return subject
    ? `${subject.code} — ${localized(ctx.language, subject.name_fr, subject.name_ar)}`
    : subjectId
}

function targetName(
  ctx: Ctx,
  structure: AcademicStructure | null,
  assessment: GradeAssessment,
): string {
  if (!structure) return ''
  const parts: string[] = []
  const department = structure.departments.find(
    (item) => item.id === assessment.department_id,
  )
  const level = structure.levels.find((item) => item.id === assessment.level_id)
  const group = structure.groups.find((item) => item.id === assessment.group_id)
  if (department)
    parts.push(localized(ctx.language, department.name_fr, department.name_ar))
  if (level) parts.push(localized(ctx.language, level.name_fr, level.name_ar))
  if (group) parts.push(group.code)
  return parts.join(' · ')
}

/* ------------------------------------------------------------------ */
/* Assessment form (create / edit draft)                               */
/* ------------------------------------------------------------------ */

function emptyInput(subjectId: string): AssessmentInput {
  return {
    subjectId,
    departmentId: null,
    levelId: null,
    groupId: null,
    titleFr: '',
    titleAr: '',
    assessmentType: 'ds',
    semester: null,
    academicYear: null,
    assessmentDate: null,
    maxScore: 20,
    coefficient: null,
  }
}

function inputFromAssessment(assessment: GradeAssessment): AssessmentInput {
  return {
    subjectId: assessment.subject_id,
    departmentId: assessment.department_id,
    levelId: assessment.level_id,
    groupId: assessment.group_id,
    titleFr: assessment.title_fr,
    titleAr: assessment.title_ar,
    assessmentType: assessment.assessment_type,
    semester: assessment.semester,
    academicYear: assessment.academic_year,
    assessmentDate: assessment.assessment_date,
    maxScore: assessment.max_score,
    coefficient: assessment.coefficient,
  }
}

function AssessmentForm({
  ctx,
  subjects,
  structure,
  initial,
  subjectLocked,
  onSave,
  onCancel,
}: {
  ctx: Ctx
  subjects: AcademicSubject[]
  structure: AcademicStructure | null
  initial: AssessmentInput
  subjectLocked: boolean
  onSave: (input: AssessmentInput) => Promise<boolean>
  onCancel: () => void
}) {
  const copy = ctx.copy
  const [input, setInput] = useState<AssessmentInput>(initial)
  const [maxScoreText, setMaxScoreText] = useState(String(initial.maxScore))
  const [coefficientText, setCoefficientText] = useState(
    initial.coefficient === null ? '' : String(initial.coefficient),
  )
  const [invalid, setInvalid] = useState(false)
  const [saving, setSaving] = useState(false)

  const set = (patch: Partial<AssessmentInput>) =>
    setInput((current) => ({ ...current, ...patch }))

  const submit = async () => {
    const candidate: AssessmentInput = {
      ...input,
      maxScore: Number(maxScoreText.replace(',', '.')),
      coefficient: coefficientText.trim()
        ? Number(coefficientText.replace(',', '.'))
        : null,
    }
    if (validateAssessmentInput(candidate).length > 0) {
      setInvalid(true)
      return
    }
    setInvalid(false)
    setSaving(true)
    const saved = await onSave(candidate)
    setSaving(false)
    if (!saved) setInvalid(true)
  }

  return (
    <Card className="mb-6 p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label={copy.form.subject}
          value={input.subjectId}
          disabled={subjectLocked}
          onChange={(event) => set({ subjectId: event.target.value })}
          options={subjects.map((subject) => ({
            value: subject.id,
            label: `${subject.code} — ${localized(ctx.language, subject.name_fr, subject.name_ar)}`,
          }))}
        />
        <SelectField
          label={copy.form.type}
          value={input.assessmentType}
          onChange={(event) =>
            set({
              assessmentType: event.target.value as GradeAssessmentType,
            })
          }
          options={(['ds', 'tp', 'exam', 'other'] as const).map((type) => ({
            value: type,
            label: copy.types[type],
          }))}
        />
        <FormField
          label={copy.form.titleFr}
          value={input.titleFr}
          onChange={(event) => set({ titleFr: event.target.value })}
        />
        <FormField
          label={copy.form.titleAr}
          value={input.titleAr}
          dir="rtl"
          onChange={(event) => set({ titleAr: event.target.value })}
        />
        <SelectField
          label={copy.form.group}
          value={input.groupId ?? ''}
          onChange={(event) =>
            set({ groupId: event.target.value || null })
          }
          options={[
            { value: '', label: copy.form.noGroup },
            ...(structure?.groups ?? []).map((group) => ({
              value: group.id,
              label: group.code,
            })),
          ]}
        />
        <SelectField
          label={copy.form.level}
          value={input.levelId ?? ''}
          onChange={(event) =>
            set({ levelId: event.target.value || null })
          }
          options={[
            { value: '', label: copy.form.noLevel },
            ...(structure?.levels ?? []).map((level) => ({
              value: level.id,
              label: localized(ctx.language, level.name_fr, level.name_ar),
            })),
          ]}
        />
        <SelectField
          label={copy.form.department}
          value={input.departmentId ?? ''}
          onChange={(event) =>
            set({ departmentId: event.target.value || null })
          }
          options={[
            { value: '', label: copy.form.noDepartment },
            ...(structure?.departments ?? []).map((department) => ({
              value: department.id,
              label: localized(
                ctx.language,
                department.name_fr,
                department.name_ar,
              ),
            })),
          ]}
        />
        <SelectField
          label={copy.form.semester}
          value={input.semester === null ? '' : String(input.semester)}
          onChange={(event) =>
            set({
              semester: event.target.value
                ? Number(event.target.value)
                : null,
            })
          }
          options={[
            { value: '', label: copy.form.noSemester },
            { value: '1', label: 'S1' },
            { value: '2', label: 'S2' },
          ]}
        />
        <FormField
          label={copy.form.academicYear}
          value={input.academicYear ?? ''}
          onChange={(event) =>
            set({ academicYear: event.target.value || null })
          }
        />
        <FormField
          label={copy.form.date}
          type="date"
          value={input.assessmentDate ?? ''}
          onChange={(event) =>
            set({ assessmentDate: event.target.value || null })
          }
        />
        <FormField
          label={copy.form.maxScore}
          inputMode="decimal"
          value={maxScoreText}
          onChange={(event) => setMaxScoreText(event.target.value)}
        />
        <FormField
          label={copy.form.coefficient}
          inputMode="decimal"
          hint={copy.form.coefficientHint}
          value={coefficientText}
          onChange={(event) => setCoefficientText(event.target.value)}
        />
      </div>
      <p className="mt-3 text-xs leading-5 text-campus-navy/55">
        {copy.form.targetHint}
      </p>
      {invalid ? (
        <p className="mt-3 text-sm font-medium text-red-600">
          {copy.form.validation}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={() => void submit()} disabled={saving}>
          {copy.form.save}
        </Button>
        <Button variant="outline" onClick={onCancel}>
          {copy.form.cancel}
        </Button>
      </div>
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/* Assessment detail: entry grid + workflow actions                    */
/* ------------------------------------------------------------------ */

interface GridRow {
  studentId: string
  fullName: string
  studentNumber: string | null
  entryId: string | null
  scoreText: string
  isAbsent: boolean
  note: string
  hadNote: boolean
}

function AssessmentDetail({
  ctx,
  assessment,
  subjects,
  structure,
  actor,
  onChanged,
}: {
  ctx: Ctx
  assessment: GradeAssessment
  subjects: AcademicSubject[]
  structure: AcademicStructure | null
  actor: 'owner' | 'reviewer'
  onChanged: () => void
}) {
  const copy = ctx.copy
  const [rows, setRows] = useState<GridRow[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [actionError, setActionError] = useState(false)
  const [pendingTransition, setPendingTransition] =
    useState<GradeAssessmentStatus | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const editable = canEditEntries(
    assessment,
    ctx.userId,
    ctx.role,
    ctx.adminPermissions,
  )
  const transitions = allowedTransitions(assessment.status, actor)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoading(true)
      const [roster, entries] = await Promise.all([
        gradeRoster(assessment.id),
        listAssessmentEntries(assessment.id),
      ])
      if (cancelled) return
      if (roster.error || entries.error) {
        setLoadError(true)
        setLoading(false)
        return
      }
      const entryList = entries.data ?? []
      const notes = await listEntryNotes(entryList.map((entry) => entry.id))
      if (cancelled) return
      const noteByEntry = new Map(
        (notes.data ?? []).map((note) => [note.entry_id, note.note]),
      )
      const entryByStudent = new Map(
        entryList.map((entry) => [entry.student_id, entry]),
      )
      const rosterList: GradeRosterStudent[] = roster.data ?? []
      const known = new Set(rosterList.map((student) => student.student_id))
      // Entries whose student left the target still show (admin names).
      const orphanEntries = entryList.filter(
        (entry) => !known.has(entry.student_id),
      )
      let orphanNames: Record<string, string> = {}
      if (orphanEntries.length > 0 && ctx.role === 'admin') {
        const names = await listProfileNames(
          orphanEntries.map((entry) => entry.student_id),
        )
        orphanNames = names.data ?? {}
      }
      if (cancelled) return
      const toRow = (
        studentId: string,
        fullName: string,
        studentNumber: string | null,
        entry: GradeEntry | undefined,
      ): GridRow => ({
        studentId,
        fullName,
        studentNumber,
        entryId: entry?.id ?? null,
        scoreText:
          entry && entry.score !== null ? String(entry.score) : '',
        isAbsent: entry?.is_absent ?? false,
        note: entry ? (noteByEntry.get(entry.id) ?? '') : '',
        hadNote: entry ? noteByEntry.has(entry.id) : false,
      })
      setRows([
        ...rosterList.map((student) =>
          toRow(
            student.student_id,
            student.full_name,
            student.student_number,
            entryByStudent.get(student.student_id),
          ),
        ),
        ...orphanEntries.map((entry) =>
          toRow(
            entry.student_id,
            orphanNames[entry.student_id] ?? entry.student_id,
            null,
            entry,
          ),
        ),
      ])
      setLoadError(false)
      setLoading(false)
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assessment.id, assessment.status, reloadKey])

  const setRow = (studentId: string, patch: Partial<GridRow>) =>
    setRows((current) =>
      current.map((row) =>
        row.studentId === studentId ? { ...row, ...patch } : row,
      ),
    )

  const filledCount = rows.filter(
    (row) => row.isAbsent || row.scoreText.trim().length > 0,
  ).length

  const saveEntries = async (): Promise<boolean> => {
    const inputs: EntryInput[] = rows.map((row) => ({
      studentId: row.studentId,
      scoreText: row.scoreText,
      isAbsent: row.isAbsent,
    }))
    for (const input of inputs) {
      if (validateEntryInput(input, assessment.max_score) !== null) {
        setMessage(copy.grid.entryError)
        return false
      }
    }
    setBusy(true)
    const upserted = await upsertEntries(
      assessment.id,
      inputs,
      assessment.max_score,
    )
    if (upserted.error) {
      setBusy(false)
      setMessage(ctx.base.saveError)
      return false
    }
    const idByStudent = new Map(
      (upserted.data ?? []).map((entry) => [entry.student_id, entry.id]),
    )
    for (const row of rows) {
      const filled = isEntryFilled({
        studentId: row.studentId,
        scoreText: row.scoreText,
        isAbsent: row.isAbsent,
      })
      if (!filled && row.entryId) {
        const removed = await deleteEntry(row.entryId)
        if (removed.error) {
          setBusy(false)
          setMessage(ctx.base.saveError)
          return false
        }
        continue
      }
      const entryId = idByStudent.get(row.studentId) ?? row.entryId
      if (filled && entryId && (row.note.trim() || row.hadNote)) {
        const noted = await upsertEntryNote(entryId, row.note)
        if (noted.error) {
          setBusy(false)
          setMessage(ctx.base.saveError)
          return false
        }
      }
    }
    setBusy(false)
    setMessage(copy.grid.saved)
    setReloadKey((key) => key + 1)
    return true
  }

  const runTransition = async (to: GradeAssessmentStatus) => {
    if (transitionNeedsReason(to) && validateReason(reason) !== null) {
      setActionError(true)
      return
    }
    setActionError(false)
    setBusy(true)
    // Owner submitting: persist the grid first so nothing is lost.
    if (to === 'submitted' && editable) {
      const saved = await saveEntries()
      if (!saved) {
        setBusy(false)
        return
      }
    }
    const result = await transitionAssessment(assessment.id, to, reason)
    setBusy(false)
    if (result.error) {
      setActionError(true)
      return
    }
    setPendingTransition(null)
    setReason('')
    onChanged()
  }

  const transitionLabel = (to: GradeAssessmentStatus): string => {
    if (actor === 'owner') {
      return assessment.status === 'rejected'
        ? copy.teacher.resubmit
        : copy.teacher.submit
    }
    switch (to) {
      case 'under_review':
        return copy.admin.underReview
      case 'approved':
        return copy.admin.approve
      case 'rejected':
        return copy.admin.reject
      case 'correcting':
        return copy.admin.startCorrection
      case 'published':
        return assessment.status === 'correcting'
          ? copy.admin.republish
          : copy.admin.publish
      default:
        return copy.statuses[to]
    }
  }

  return (
    <div className="mt-4 border-t border-campus-navy/10 pt-4">
      <p className="text-sm text-campus-navy/65">
        {subjectName(ctx, subjects, assessment.subject_id)}
        {targetName(ctx, structure, assessment)
          ? ` · ${targetName(ctx, structure, assessment)}`
          : ''}
        {' · '}
        {copy.types[assessment.assessment_type]}
        {' · '}
        {copy.form.maxScore}:{' '}
        {formatNumber(assessment.max_score, ctx.language)}
        {' · '}
        {copy.student.coefficient}:{' '}
        {assessment.coefficient === null
          ? copy.student.noCoefficient
          : formatNumber(assessment.coefficient, ctx.language)}
        {assessment.semester ? ` · S${assessment.semester}` : ''}
        {assessment.academic_year ? ` · ${assessment.academic_year}` : ''}
      </p>

      {assessment.status === 'rejected' && assessment.rejection_reason ? (
        <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-900">
          {copy.teacher.rejectedReason} : {assessment.rejection_reason}
        </p>
      ) : null}
      {assessment.status === 'correcting' && assessment.correction_reason ? (
        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
          {copy.admin.correctionReason} : {assessment.correction_reason}
          <br />
          {copy.admin.correctionHint}
        </p>
      ) : null}

      <h3 className="mt-5 text-sm font-bold text-campus-navy">
        {copy.grid.roster} · {filledCount} {copy.grid.entriesCount}
      </h3>
      {loading ? (
        <p className="mt-2 text-sm text-campus-navy/60">{ctx.base.loading}</p>
      ) : loadError ? (
        <p className="mt-2 text-sm text-red-600">{ctx.base.loadError}</p>
      ) : rows.length === 0 ? (
        <p className="mt-2 text-sm leading-6 text-campus-navy/65">
          {copy.grid.rosterEmpty}
        </p>
      ) : (
        <div className="mt-3 space-y-2">
          {rows.map((row) => (
            <div
              key={row.studentId}
              className="grid items-end gap-3 rounded-xl bg-campus-surface px-3.5 py-3 sm:grid-cols-[1fr_8rem_7rem_1fr]"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-campus-navy">
                  {row.fullName}
                </p>
                {row.studentNumber ? (
                  <p className="text-xs text-campus-navy/50">
                    {copy.grid.studentNumber} : {row.studentNumber}
                  </p>
                ) : null}
              </div>
              <FormField
                label={`${copy.grid.score} / ${formatNumber(assessment.max_score, ctx.language)}`}
                inputMode="decimal"
                disabled={!editable || row.isAbsent}
                value={row.scoreText}
                onChange={(event) =>
                  setRow(row.studentId, { scoreText: event.target.value })
                }
              />
              <label className="flex items-center gap-2 pb-2.5 text-sm font-semibold text-campus-navy">
                <input
                  type="checkbox"
                  className="size-4"
                  disabled={!editable}
                  checked={row.isAbsent}
                  onChange={(event) =>
                    setRow(row.studentId, {
                      isAbsent: event.target.checked,
                      scoreText: event.target.checked ? '' : row.scoreText,
                    })
                  }
                />
                {copy.grid.absent}
              </label>
              <FormField
                label={copy.grid.privateNote}
                disabled={!editable}
                value={row.note}
                onChange={(event) =>
                  setRow(row.studentId, { note: event.target.value })
                }
              />
            </div>
          ))}
        </div>
      )}

      {!editable && !loading ? (
        <p className="mt-3 text-xs leading-5 text-campus-navy/55">
          {copy.grid.readOnly}
        </p>
      ) : null}
      {message ? (
        <p className="mt-3 text-sm font-medium text-campus-navy">{message}</p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        {editable ? (
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => void saveEntries()}
          >
            {copy.grid.saveEntries}
          </Button>
        ) : null}
        {transitions.map((to) => (
          <Button
            key={to}
            variant={to === 'rejected' ? 'outline' : 'primary'}
            disabled={busy || (to === 'submitted' && filledCount === 0)}
            onClick={() => {
              if (transitionNeedsReason(to)) {
                setPendingTransition(to)
              } else {
                void runTransition(to)
              }
            }}
          >
            {transitionLabel(to)}
          </Button>
        ))}
      </div>
      {actor === 'owner' && transitions.includes('submitted') ? (
        <p className="mt-2 text-xs leading-5 text-campus-navy/55">
          {copy.teacher.submitHint}
        </p>
      ) : null}

      {pendingTransition ? (
        <div className="mt-4">
          <TextareaField
            label={
              pendingTransition === 'rejected'
                ? copy.admin.rejectionReason
                : copy.admin.correctionReason
            }
            placeholder={copy.admin.reasonPlaceholder}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              disabled={busy}
              onClick={() => void runTransition(pendingTransition)}
            >
              {transitionLabel(pendingTransition)}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setPendingTransition(null)
                setReason('')
              }}
            >
              {copy.form.cancel}
            </Button>
          </div>
        </div>
      ) : null}
      {actionError ? (
        <p className="mt-3 text-sm font-medium text-red-600">
          {ctx.base.saveError}
        </p>
      ) : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Assessment list (teacher own / admin queue)                         */
/* ------------------------------------------------------------------ */

function AssessmentList({
  ctx,
  assessments,
  subjects,
  structure,
  actor,
  emptyText,
  onChanged,
}: {
  ctx: Ctx
  assessments: GradeAssessment[]
  subjects: AcademicSubject[]
  structure: AcademicStructure | null
  actor: 'owner' | 'reviewer'
  emptyText: string
  onChanged: () => void
}) {
  const [openId, setOpenId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<GradeAssessment | null>(null)

  if (assessments.length === 0) {
    return (
      <Card className="p-6 text-center">
        <p className="text-sm leading-7 text-campus-navy/65">{emptyText}</p>
      </Card>
    )
  }

  return (
    <div className="space-y-3">
      {assessments.map((assessment) => (
        <Card key={assessment.id} className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-bold text-campus-navy">
                {localized(
                  ctx.language,
                  assessment.title_fr,
                  assessment.title_ar,
                )}
              </p>
              <p className="mt-1 text-sm text-campus-navy/60">
                {subjectName(ctx, subjects, assessment.subject_id)}
                {targetName(ctx, structure, assessment)
                  ? ` · ${targetName(ctx, structure, assessment)}`
                  : ''}
                {' · '}
                {ctx.copy.types[assessment.assessment_type]}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge ctx={ctx} status={assessment.status} />
              {actor === 'owner' && isOwnerEditable(assessment.status) ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setEditingId(
                      editingId === assessment.id ? null : assessment.id,
                    )
                  }
                >
                  {ctx.copy.teacher.editDraft}
                </Button>
              ) : null}
              {actor === 'owner' && assessment.status === 'draft' ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setDeleting(assessment)}
                >
                  {ctx.copy.teacher.deleteDraft}
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setOpenId(openId === assessment.id ? null : assessment.id)
                }
              >
                {ctx.copy.grid.roster}
              </Button>
            </div>
          </div>
          {editingId === assessment.id ? (
            <div className="mt-4">
              <AssessmentForm
                ctx={ctx}
                subjects={subjects}
                structure={structure}
                initial={inputFromAssessment(assessment)}
                subjectLocked
                onCancel={() => setEditingId(null)}
                onSave={async (input) => {
                  const result = await updateAssessmentDraft(
                    assessment.id,
                    input,
                  )
                  if (result.error) return false
                  setEditingId(null)
                  onChanged()
                  return true
                }}
              />
            </div>
          ) : null}
          {openId === assessment.id ? (
            <AssessmentDetail
              ctx={ctx}
              assessment={assessment}
              subjects={subjects}
              structure={structure}
              actor={actor}
              onChanged={onChanged}
            />
          ) : null}
        </Card>
      ))}
      <ConfirmDialog
        open={deleting !== null}
        title={ctx.copy.teacher.deleteDraft}
        description={ctx.copy.teacher.deleteConfirm}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return
          void (async () => {
            await deleteAssessment(deleting.id)
            setDeleting(null)
            onChanged()
          })()
        }}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Student view: own published entries only                            */
/* ------------------------------------------------------------------ */

function StudentView({ ctx, shared }: { ctx: Ctx; shared: SharedData }) {
  const copy = ctx.copy
  const [results, setResults] = useState<StudentResult[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!ctx.userId) return
    let cancelled = false
    void (async () => {
      setLoading(true)
      const result = await listStudentResults(ctx.userId as string)
      if (cancelled) return
      setLoading(false)
      if (result.error) {
        setError(true)
        return
      }
      setError(false)
      setResults(result.data ?? [])
    })()
    return () => {
      cancelled = true
    }
  }, [ctx.userId, reloadKey])

  const average = provisionalAverage(
    results.map(({ entry, assessment }) => ({
      score: entry.score,
      isAbsent: entry.is_absent,
      maxScore: assessment.max_score,
      coefficient: assessment.coefficient,
    })),
  )

  return (
    <div>
      <Notice>{copy.notOfficial}</Notice>
      <p className="mb-5 text-sm leading-6 text-campus-navy/65">
        {copy.student.ownOnly}
      </p>
      {loading ? (
        <p className="text-sm text-campus-navy/60">{ctx.base.loading}</p>
      ) : error ? (
        <Card className="p-6 text-center">
          <p className="text-sm text-campus-navy/70">{ctx.base.loadError}</p>
          <Button
            className="mt-4"
            variant="outline"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            {ctx.base.retry}
          </Button>
        </Card>
      ) : results.length === 0 ? (
        <Card className="p-6 text-center">
          <p className="text-sm leading-7 text-campus-navy/65">
            {copy.student.empty}
          </p>
        </Card>
      ) : (
        <>
          <div className="space-y-3">
            {results.map(({ entry, assessment }) => (
              <Card key={entry.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-campus-navy">
                      {localized(
                        ctx.language,
                        assessment.title_fr,
                        assessment.title_ar,
                      )}
                    </p>
                    <p className="mt-1 text-sm text-campus-navy/60">
                      {subjectName(ctx, shared.subjects, assessment.subject_id)}
                      {' · '}
                      {copy.types[assessment.assessment_type]}
                      {assessment.semester
                        ? ` · S${assessment.semester}`
                        : ''}
                      {assessment.academic_year
                        ? ` · ${assessment.academic_year}`
                        : ''}
                    </p>
                    <p className="mt-1 text-xs text-campus-navy/50">
                      {copy.student.coefficient} :{' '}
                      {assessment.coefficient === null
                        ? copy.student.noCoefficient
                        : formatNumber(assessment.coefficient, ctx.language)}
                      {assessment.published_at
                        ? ` · ${copy.student.publishedOn} ${formatDate(assessment.published_at, ctx.language)}`
                        : ''}
                    </p>
                  </div>
                  <p className="text-lg font-bold text-campus-navy">
                    {entry.is_absent
                      ? copy.student.absent
                      : `${formatNumber(entry.score ?? 0, ctx.language)} / ${formatNumber(assessment.max_score, ctx.language)}`}
                  </p>
                </div>
              </Card>
            ))}
          </div>
          <Card className="mt-5 p-5">
            {average !== null ? (
              <>
                <p className="font-bold text-campus-navy">
                  {copy.provisionalAverage} :{' '}
                  {formatNumber(average, ctx.language)} / 20
                </p>
                <p className="mt-1 text-xs leading-5 text-campus-navy/55">
                  {copy.provisionalNote}
                </p>
              </>
            ) : (
              <p className="text-sm leading-6 text-campus-navy/65">
                {copy.provisionalIncomplete}
              </p>
            )}
          </Card>
        </>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Teacher / admin views                                               */
/* ------------------------------------------------------------------ */

function useAssessments(
  ctx: Ctx,
  kind: 'own' | 'admin',
  reloadKey: number,
  enabled: boolean,
) {
  const [assessments, setAssessments] = useState<GradeAssessment[]>([])
  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState(false)
  useEffect(() => {
    if (!ctx.userId || !enabled) {
      return
    }
    let cancelled = false
    void (async () => {
      setLoading(true)
      const result =
        kind === 'own'
          ? await listTeacherAssessments(ctx.userId as string)
          : await listAdminAssessments()
      if (cancelled) return
      setLoading(false)
      if (result.error) {
        setError(true)
        return
      }
      setError(false)
      setAssessments(result.data ?? [])
    })()
    return () => {
      cancelled = true
    }
  }, [ctx.userId, kind, reloadKey, enabled])
  return { assessments, loading, error }
}

function CreateAssessment({
  ctx,
  shared,
  onCreated,
}: {
  ctx: Ctx
  shared: SharedData
  onCreated: () => void
}) {
  const [open, setOpen] = useState(false)
  const allowedSubjects =
    ctx.role === 'teacher'
      ? shared.subjects.filter((subject) =>
          shared.taughtSubjectIds.includes(subject.id),
        )
      : shared.subjects
  const canCreate =
    allowedSubjects.length > 0 &&
    canCreateAssessment(
      ctx.role,
      ctx.adminPermissions,
      shared.taughtSubjectIds,
      allowedSubjects[0]?.id ?? '',
    )

  if (ctx.role === 'teacher' && allowedSubjects.length === 0) {
    return <Notice>{ctx.copy.teacher.noTaughtSubjects}</Notice>
  }
  if (!canCreate) return null
  if (!open) {
    return (
      <div className="mb-5">
        <Button onClick={() => setOpen(true)}>{ctx.copy.teacher.create}</Button>
      </div>
    )
  }
  return (
    <AssessmentForm
      ctx={ctx}
      subjects={allowedSubjects}
      structure={shared.structure}
      initial={emptyInput(allowedSubjects[0]?.id ?? '')}
      subjectLocked={false}
      onCancel={() => setOpen(false)}
      onSave={async (input) => {
        if (!ctx.userId) return false
        const result = await createAssessment(input, ctx.userId)
        if (result.error) return false
        setOpen(false)
        onCreated()
        return true
      }}
    />
  )
}

function TeacherView({ ctx, shared }: { ctx: Ctx; shared: SharedData }) {
  const [reloadKey, setReloadKey] = useState(0)
  const reload = () => setReloadKey((key) => key + 1)
  const { assessments, loading, error } = useAssessments(
    ctx,
    'own',
    reloadKey,
    true,
  )
  return (
    <div>
      <Notice>{ctx.copy.notOfficial}</Notice>
      <CreateAssessment ctx={ctx} shared={shared} onCreated={reload} />
      <h2 className="mb-3 text-lg font-bold text-campus-navy">
        {ctx.copy.teacher.myAssessments}
      </h2>
      {loading ? (
        <p className="text-sm text-campus-navy/60">{ctx.base.loading}</p>
      ) : error ? (
        <Card className="p-6 text-center">
          <p className="text-sm text-campus-navy/70">{ctx.base.loadError}</p>
          <Button className="mt-4" variant="outline" onClick={reload}>
            {ctx.base.retry}
          </Button>
        </Card>
      ) : (
        <AssessmentList
          ctx={ctx}
          assessments={assessments}
          subjects={shared.subjects}
          structure={shared.structure}
          actor="owner"
          emptyText={ctx.copy.teacher.empty}
          onChanged={reload}
        />
      )}
    </div>
  )
}

function AuditTrail({ ctx, reloadKey }: { ctx: Ctx; reloadKey: number }) {
  const [events, setEvents] = useState<GradeAuditEvent[]>([])
  const [names, setNames] = useState<Record<string, string>>({})
  useEffect(() => {
    let cancelled = false
    void (async () => {
      const result = await listGradeAudit(null)
      if (cancelled || result.error) return
      const list = result.data ?? []
      setEvents(list)
      const actorIds = [
        ...new Set(
          list
            .map((event) => event.actor_id)
            .filter((id): id is string => id !== null),
        ),
      ]
      const nameResult = await listProfileNames(actorIds)
      if (!cancelled && !nameResult.error) setNames(nameResult.data ?? {})
    })()
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  return (
    <div className="mt-8">
      <h2 className="mb-3 text-lg font-bold text-campus-navy">
        {ctx.copy.admin.audit}
      </h2>
      {events.length === 0 ? (
        <Card className="p-6 text-center">
          <p className="text-sm text-campus-navy/65">
            {ctx.copy.admin.auditEmpty}
          </p>
        </Card>
      ) : (
        <Card className="p-5">
          <ul className="space-y-2.5">
            {events.slice(0, 30).map((event) => (
              <li key={event.id} className="text-sm text-campus-navy/75">
                <span className="font-semibold text-campus-navy">
                  {event.action}
                </span>
                {event.from_status || event.to_status
                  ? ` · ${event.from_status ?? '—'} → ${event.to_status ?? '—'}`
                  : ''}
                {event.actor_id
                  ? ` · ${names[event.actor_id] ?? event.actor_id}`
                  : ''}
                {` · ${formatDate(event.created_at, ctx.language)}`}
                {event.reason ? ` · ${event.reason}` : ''}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}

function AdminView({ ctx, shared }: { ctx: Ctx; shared: SharedData }) {
  const [reloadKey, setReloadKey] = useState(0)
  const reload = () => setReloadKey((key) => key + 1)
  const reviewer = canReviewGrades(ctx.role, ctx.adminPermissions)
  const queue = useAssessments(ctx, 'admin', reloadKey, reviewer)
  const own = useAssessments(ctx, 'own', reloadKey, true)

  return (
    <div>
      <Notice>{ctx.copy.notOfficial}</Notice>
      {!reviewer ? <Notice>{ctx.copy.admin.noPermission}</Notice> : null}
      <CreateAssessment ctx={ctx} shared={shared} onCreated={reload} />
      {reviewer ? (
        <>
          <h2 className="mb-3 text-lg font-bold text-campus-navy">
            {ctx.copy.admin.queue}
          </h2>
          {queue.loading ? (
            <p className="text-sm text-campus-navy/60">{ctx.base.loading}</p>
          ) : queue.error ? (
            <Card className="p-6 text-center">
              <p className="text-sm text-campus-navy/70">
                {ctx.base.loadError}
              </p>
              <Button className="mt-4" variant="outline" onClick={reload}>
                {ctx.base.retry}
              </Button>
            </Card>
          ) : (
            <AssessmentList
              ctx={ctx}
              assessments={queue.assessments}
              subjects={shared.subjects}
              structure={shared.structure}
              actor="reviewer"
              emptyText={ctx.copy.admin.empty}
              onChanged={reload}
            />
          )}
        </>
      ) : null}
      <h2 className="mb-3 mt-8 text-lg font-bold text-campus-navy">
        {ctx.copy.admin.myAssessments}
      </h2>
      <AssessmentList
        ctx={ctx}
        assessments={own.assessments}
        subjects={shared.subjects}
        structure={shared.structure}
        actor="owner"
        emptyText={ctx.copy.teacher.empty}
        onChanged={reload}
      />
      {canViewGradeAudit(ctx.role, ctx.adminPermissions) ? (
        <AuditTrail ctx={ctx} reloadKey={reloadKey} />
      ) : null}
    </div>
  )
}

export function RealResults() {
  const ctx = useCtx()
  const [reloadKey] = useState(0)
  const shared = useSharedData(ctx, reloadKey)

  if (!ctx.session || !ctx.userId || !ctx.role) {
    return <LoginRequired ctx={ctx} />
  }
  if (shared.loading) {
    return <p className="text-sm text-campus-navy/60">{ctx.base.loading}</p>
  }
  if (shared.error) {
    return (
      <Card className="p-6 text-center">
        <p className="text-sm text-campus-navy/70">{ctx.base.loadError}</p>
      </Card>
    )
  }
  if (ctx.role === 'student') {
    return <StudentView ctx={ctx} shared={shared.data} />
  }
  if (ctx.role === 'teacher') {
    return <TeacherView ctx={ctx} shared={shared.data} />
  }
  return <AdminView ctx={ctx} shared={shared.data} />
}
