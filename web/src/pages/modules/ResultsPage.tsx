import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import { SelectField } from '../../components/demo/Fields'
import { DemoPage } from '../../components/demo/DemoPage'
import { ConfirmDialog } from '../../components/demo/ConfirmDialog'
import { Modal } from '../../components/demo/Modal'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { useAuth } from '../../features/auth'
import {
  createId,
  formatDate,
  formatDateTime,
  formatNumber,
  pick,
} from '../../features/demo/utils'
import { adminCopy } from '../../features/demo/adminCopy'
import { useAdminPermissions } from '../../features/demo/permissions'
import {
  gradeStatus,
  weightedAverage,
} from '../../features/demo/gradingRules'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import type {
  GradeWorkflowStatus,
  ResultRecord,
} from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'
import { isRealModule } from '../../features/connection/cutover'
import { RealResults } from '../../features/connection/RealResults'
import { RealPage } from '../../features/connection/RealPage'
import { gradesCopy } from '../../features/connection/gradesCopy'

/**
 * D10 — Demo Mode: the logged-in demo student persona is mapped to
 * exactly one seed student record (REMEDIATION-PHASE0.md §6 decision
 * 3). Which record is chosen at login on `/auth/login` (F3 /
 * QA-D10-10): the session carries `studentId`, defaulting to
 * "student-demo-a" when none was chosen. The mapping is a documented
 * demo convention: a student must never choose whose grades to view
 * once logged in — the persona is the login identity, and the student
 * view then shows exactly that persona's own published results. A real
 * student session has no linked demo student record, so it gets an
 * honest empty state until the Supabase bascule links profiles to
 * student records.
 */
const DEMO_STUDENT_RECORD_ID = 'student-demo-a'

interface ResultDraft {
  studentId: string
  semester: string
  subjectId: string
  cc: string
  exam: string
  credits: string
}

const workflowTone: Record<
  GradeWorkflowStatus,
  'blue' | 'teal' | 'accent' | 'navy' | 'neutral'
> = {
  draft: 'neutral',
  submitted: 'blue',
  under_review: 'accent',
  published: 'teal',
  rejected: 'navy',
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

function DemoResultsPage() {
  const { language, copy } = useDemoCopy()
  const { role, profile, user, demoSession } = useAuth()
  const results = useDemoCollection('results')
  const students = useDemoCollection('students')
  const subjects = useDemoCollection('subjects')
  const audit = useDemoCollection('gradeAudit')

  // The role comes from the session only (demo persona or real
  // profile.role). There is no in-page role switcher: the old one let
  // any visitor read any student's grades and the admin review queue.
  const isStudent = role === 'student'
  const isTeacher = role === 'teacher'
  const isAdmin = role === 'admin'
  const displayName = profile?.full_name ?? user?.email ?? ''

  // The student record a student session may see: the persona chosen
  // at demo login (`demoSession.studentId`, F3), defaulting to the
  // confirmed persona `student-demo-a`; nothing for a real session (no
  // profile ↔ student-record link exists yet — honest empty state,
  // never a picker of other students).
  const linkedStudentId =
    isStudent && demoSession
      ? (demoSession.studentId ?? DEMO_STUDENT_RECORD_ID)
      : null
  const linkedStudent =
    linkedStudentId !== null
      ? (students.items.find((item) => item.id === linkedStudentId) ?? null)
      : null
  const studentUnlinked =
    isStudent && !students.loading && !linkedStudent

  // Teacher/admin keep a working filter over the students they enter
  // or review grades for (demo-local workflow).
  const [searchParams] = useSearchParams()
  const [filterStudentId, setFilterStudentId] = useState('')
  const [semester, setSemester] = useState(
    searchParams.get('semester') ?? '1',
  )
  const [subjectFilter, setSubjectFilter] = useState(
    searchParams.get('subject') ?? 'all',
  )
  const [correctionReason, setCorrectionReason] = useState('')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<ResultRecord | null>(null)
  const [draft, setDraft] = useState<ResultDraft>({
    studentId: '',
    semester: '1',
    subjectId: '',
    cc: '',
    exam: '',
    credits: '3',
  })
  const [formError, setFormError] = useState('')
  const [deleting, setDeleting] = useState<ResultRecord | null>(null)
  const [saved, setSaved] = useState(false)
  // Lot 8: mandatory rejection reason per review-queue row + audit
  // search. The reason is traced in the grade audit log.
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>(
    {},
  )
  const [rejectError, setRejectError] = useState('')
  const [auditSearch, setAuditSearch] = useState('')
  const admin = adminCopy(language)
  const permissions = useAdminPermissions()
  const canViewAudit =
    isTeacher ||
    (isAdmin && permissions.ready && permissions.has('view_audit_logs'))

  usePageTitle(copy.results.title)

  const activeStudentId = isStudent
    ? (linkedStudent?.id ?? '')
    : filterStudentId || students.items[0]?.id || ''
  const workflow = copy.results.workflow

  const subjectName = (id: string) => {
    const item = subjects.items.find((entry) => entry.id === id)
    return item ? pick(item.name, language) : copy.common.notSpecified
  }
  const studentName = (id: string) => {
    const item = students.items.find((entry) => entry.id === id)
    return item ? pick(item.name, language) : copy.common.notSpecified
  }
  const subjectCredits = (id: string) =>
    subjects.items.find((entry) => entry.id === id)?.credits ?? 0

  /** Pre-Batch-C local records have no status; they were visible before. */
  const workflowStatus = (item: ResultRecord): GradeWorkflowStatus =>
    item.status ?? 'published'

  const allForStudent = results.items
    .filter(
      (item) =>
        item.studentId === activeStudentId &&
        item.semester === Number(semester),
    )
    .sort((left, right) =>
      subjectName(left.subjectId).localeCompare(subjectName(right.subjectId)),
    )

  // Student view: only their own published results. Drafts, submitted
  // and under-review records are hidden, never shown to students.
  const records = (
    isStudent && !studentUnlinked
      ? allForStudent.filter((item) => workflowStatus(item) === 'published')
      : isStudent
        ? []
        : allForStudent
  ).filter(
    (item) => subjectFilter === 'all' || item.subjectId === subjectFilter,
  )

  const reviewQueue = results.items
    .filter(
      (item) =>
        workflowStatus(item) === 'submitted' ||
        workflowStatus(item) === 'under_review',
    )
    .sort((left, right) =>
      subjectName(left.subjectId).localeCompare(subjectName(right.subjectId)),
    )

  // Lot 5: the overall average only ever counts PUBLISHED grades —
  // drafts/submitted/rejected rows must not move a student's average.
  const publishedRecords = records.filter(
    (item) => workflowStatus(item) === 'published',
  )
  const totalCredits = publishedRecords.reduce(
    (sum, item) => sum + (item.credits || subjectCredits(item.subjectId)),
    0,
  )
  const weighted = publishedRecords.reduce(
    (sum, item) =>
      sum +
      weightedAverage(item.cc, item.exam) *
        (item.credits || subjectCredits(item.subjectId)),
    0,
  )
  const overall =
    totalCredits === 0
      ? 0
      : Math.round((weighted / totalCredits) * 100) / 100

  const logAudit = async (
    recordId: string,
    action: string,
    actor: string,
    note?: string,
  ) => {
    await audit.create({
      id: createId('audit'),
      recordId,
      action,
      actor,
      at: new Date().toISOString(),
      ...(note ? { note } : {}),
    })
  }

  const transition = async (
    item: ResultRecord,
    status: GradeWorkflowStatus,
    actor: string,
    action: string,
    note?: string,
  ) => {
    // Lot 8 defence in depth: submission is the teacher's step,
    // review/publication/rejection are the admin's. The buttons are
    // already role-gated; the handler refuses as well.
    if (status === 'submitted' && !isTeacher) return
    if (
      (status === 'under_review' ||
        status === 'published' ||
        status === 'rejected') &&
      !isAdmin
    )
      return
    if (status === 'rejected' && !note?.trim()) {
      setRejectError(admin.resultsRejectReasonRequired)
      return
    }
    setRejectError('')
    const patch: Partial<ResultRecord> =
      status === 'published'
        ? { status, reviewedBy: actor, publishedAt: todayIso() }
        : status === 'rejected'
          ? { status, reviewedBy: actor }
          : status === 'submitted'
            ? { status, submittedBy: actor }
            : { status }
    await results.update(item.id, patch)
    await logAudit(item.id, action, actor, note?.trim() || undefined)
    setSaved(true)
  }

  const openCreate = () => {
    if (!isTeacher) return
    setEditing(null)
    setDraft({
      studentId: activeStudentId,
      semester,
      subjectId: subjects.items[0]?.id ?? '',
      cc: '',
      exam: '',
      credits: String(subjects.items[0]?.credits ?? 3),
    })
    setFormError('')
    setEditorOpen(true)
  }

  const openEdit = (item: ResultRecord) => {
    if (!isTeacher) return
    // D18 — a published grade is frozen for the teacher: no in-place
    // edit. The buttons are hidden for published rows; this is
    // defence in depth.
    if (workflowStatus(item) === 'published') return
    setEditing(item)
    setDraft({
      studentId: item.studentId,
      semester: String(item.semester),
      subjectId: item.subjectId,
      cc: String(item.cc),
      exam: String(item.exam),
      credits: String(item.credits),
    })
    setCorrectionReason('')
    setFormError('')
    setEditorOpen(true)
  }

  // Lot 5: the ONLY way a published grade changes — an admin
  // correction with a mandatory justification, traced in the audit
  // log. Teachers and students can never open this editor.
  const openAdminCorrection = (item: ResultRecord) => {
    if (!isAdmin || workflowStatus(item) !== 'published') return
    setEditing(item)
    setDraft({
      studentId: item.studentId,
      semester: String(item.semester),
      subjectId: item.subjectId,
      cc: String(item.cc),
      exam: String(item.exam),
      credits: String(item.credits),
    })
    setCorrectionReason('')
    setFormError('')
    setEditorOpen(true)
  }
  const correctingPublished =
    editing !== null && workflowStatus(editing) === 'published'

  const handleSave = async () => {
    // Teacher entry/edit, or admin correction of a published grade
    // (checked again below). Students/visitors never write grades.
    if (!isTeacher && !isAdmin) return
    const cc = Number(draft.cc)
    const exam = Number(draft.exam)
    if (
      !draft.studentId ||
      !draft.subjectId ||
      Number.isNaN(cc) ||
      Number.isNaN(exam)
    ) {
      setFormError(copy.common.required)
      return
    }
    if (cc < 0 || cc > 20 || exam < 0 || exam > 20) {
      setFormError(copy.common.invalidGradeRange)
      return
    }

    // Lot 5 duplicate guard: one record per student+subject+semester.
    const duplicate = results.items.some(
      (item) =>
        item.id !== editing?.id &&
        item.studentId === draft.studentId &&
        item.subjectId === draft.subjectId &&
        item.semester === Number(draft.semester),
    )
    if (duplicate) {
      setFormError(workflow.duplicateGrade)
      return
    }

    if (editing) {
      const was = workflowStatus(editing)
      if (was === 'published') {
        // Traceable admin correction only (see openAdminCorrection).
        if (!isAdmin) {
          setEditorOpen(false)
          return
        }
        if (!correctionReason.trim()) {
          setFormError(workflow.correctionReasonRequired)
          return
        }
        await results.update(editing.id, {
          cc,
          exam,
          credits:
            Number(draft.credits) || subjectCredits(draft.subjectId) || 1,
        })
        await logAudit(
          editing.id,
          'admin_correction',
          displayName,
          correctionReason.trim(),
        )
        setEditorOpen(false)
        setSaved(true)
        return
      }
      // D18 — editing a grade under review restarts the review: it
      // goes back to draft and the audit log records the edit. Every
      // edit and every deletion writes an audit entry (same logAudit
      // as the transitions).
      await results.update(editing.id, {
        studentId: draft.studentId,
        semester: Number(draft.semester),
        subjectId: draft.subjectId,
        cc,
        exam,
        credits: Number(draft.credits) || subjectCredits(draft.subjectId) || 1,
        ...(was === 'under_review' || was === 'rejected'
          ? { status: 'draft' as const }
          : {}),
      })
      await logAudit(
        editing.id,
        'edited',
        displayName,
        was === 'under_review'
          ? 'Note en révision modifiée : retour en brouillon.'
          : was === 'rejected'
            ? 'Note rejetée corrigée : retour en brouillon.'
            : undefined,
      )
    } else {
      // New grades start as drafts: invisible to students until published.
      await results.create({
        id: createId('result'),
        studentId: draft.studentId,
        semester: Number(draft.semester),
        subjectId: draft.subjectId,
        cc,
        exam,
        credits: Number(draft.credits) || subjectCredits(draft.subjectId) || 1,
        status: 'draft',
        submittedBy: displayName,
      })
    }

    setEditorOpen(false)
    setSaved(true)
  }

  const statusOf = (average: number) => {
    const status = gradeStatus(average)
    if (status === 'validated')
      return { label: copy.results.validated, tone: 'teal' as const }
    if (status === 'compensated')
      return { label: copy.results.compensated, tone: 'accent' as const }
    return { label: copy.results.failed, tone: 'neutral' as const }
  }

  const loading =
    results.loading || students.loading || subjects.loading || audit.loading
  const error =
    results.error || students.error || subjects.error || audit.error
  const reload = () => {
    results.reload()
    students.reload()
    subjects.reload()
    audit.reload()
  }

  const roleHint =
    isTeacher
      ? workflow.teacherHint
      : isAdmin
        ? workflow.adminHint
        : workflow.studentHint

  // Shown when the session role could not be determined (real session
  // without a profile) or when a real student has no linked student
  // record yet. demoTranslations.ts is outside this fix's scope, so
  // these two notices are inline FR/AR copy.
  const roleUnknownNote =
    language === 'ar'
      ? 'تعذّر تحديد دورك: لا يمكن عرض النتائج. تحقّق من حسابك ثم أعد المحاولة.'
      : 'Votre rôle n’a pas pu être déterminé : les résultats ne peuvent pas être affichés. Vérifiez votre compte puis réessayez.'
  const studentUnlinkedNote =
    language === 'ar'
      ? 'لا يوجد ملف طالب مرتبط بهذا الحساب في العرض التجريبي، لذلك لا يمكن عرض أي درجات. تُربط ملفات الطلاب بالحسابات عند ربط التطبيق بقاعدة البيانات.'
      : 'Aucun dossier étudiant n’est lié à ce compte dans la démo : aucune note ne peut donc être affichée. Les dossiers étudiants seront liés aux comptes lors du branchement à la base de données.'

  return (
    <DemoPage
      title={copy.results.title}
      description={copy.results.description}
      actions={
        isTeacher ? (
          <Button onClick={openCreate}>{copy.results.add}</Button>
        ) : undefined
      }
    >
      {/* Session role, read-only: the role comes from the login
          session only. The former in-page role switcher was removed
          (D10) — it let any visitor read any student's grades. */}
      <Card className="p-4 sm:p-5">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-campus-navy/40 rtl:tracking-normal">
          {language === 'ar' ? 'دورك' : 'Votre rôle'}
        </p>
        <p className="mt-2 text-sm font-bold text-campus-navy">
          {role ? workflow.roles[role] : '—'}
          {displayName ? ` — ${displayName}` : ''}
        </p>
        <p className="mt-1 text-xs leading-5 text-campus-navy/50">{roleHint}</p>
        {isStudent ? (
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold leading-5 text-amber-900">
            {workflow.publishedOnlyNote}
          </p>
        ) : null}
      </Card>

      {!role ? (
        <p
          role="alert"
          className="mt-5 rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-4 text-sm font-semibold leading-6 text-amber-900"
        >
          {roleUnknownNote}
        </p>
      ) : studentUnlinked ? (
        <p
          role="note"
          className="mt-5 rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-4 text-sm font-semibold leading-6 text-amber-900"
        >
          {studentUnlinkedNote}
        </p>
      ) : (
        <>
          <Card className="mt-5 p-4 sm:p-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_180px_1fr] lg:items-end">
              {isStudent ? (
                <div>
                  <p className="text-sm font-semibold text-campus-navy/60">
                    {copy.results.student}
                  </p>
                  <p className="mt-1 text-sm font-bold text-campus-navy">
                    {linkedStudent
                      ? pick(linkedStudent.name, language)
                      : '—'}
                  </p>
                </div>
              ) : (
                <SelectField
                  label={copy.results.student}
                  value={activeStudentId}
                  onChange={(event) => setFilterStudentId(event.target.value)}
                  options={students.items.map((item) => ({
                    value: item.id,
                    label: pick(item.name, language),
                  }))}
                />
              )}
              <SelectField
                label={copy.results.semester}
                value={semester}
                onChange={(event) => setSemester(event.target.value)}
                options={[1, 2, 3, 4, 5, 6].map((value) => ({
                  value: String(value),
                  label: `S${value}`,
                }))}
              />
              <SelectField
                label={copy.results.subject}
                value={subjectFilter}
                onChange={(event) => setSubjectFilter(event.target.value)}
                options={[
                  {
                    value: 'all',
                    label: `${copy.results.subject} — ${copy.common.all}`,
                  },
                  ...subjects.items.map((item) => ({
                    value: item.id,
                    label: pick(item.name, language),
                  })),
                ]}
              />
              <div className="rounded-xl bg-campus-navy px-5 py-3 text-white">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/60 rtl:tracking-normal">
                  {copy.results.overall}
                </p>
                <p className="mt-1 text-2xl font-bold">
                  {formatNumber(overall, language)} / 20
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs text-campus-navy/45">
              {copy.results.overallHint} {workflow.overallPublishedOnly}
            </p>
          </Card>

      {/* Prominent demo-rules banner: the weights and thresholds below
          are example demo rules, NOT official FST rules. */}
      <div
        role="note"
        className="mt-5 rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-4"
      >
        <p className="text-sm font-bold leading-6 text-amber-900">
          {copy.results.legendTitle}
        </p>
        <p className="mt-1 text-sm leading-6 text-amber-900/80">
          {copy.results.legend}
        </p>
      </div>

      {isAdmin ? (
        <Card className="mt-5 p-4 sm:p-5">
          <h2 className="text-base font-bold text-campus-navy">
            {workflow.reviewQueue} ({reviewQueue.length})
          </h2>
          {reviewQueue.length === 0 ? (
            <p className="mt-2 text-sm text-campus-navy/55">
              {workflow.reviewQueueEmpty}
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {reviewQueue.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
                >
                  <span className="font-semibold text-campus-navy">
                    {studentName(item.studentId)} — {subjectName(item.subjectId)}
                    {' · S'}
                    {item.semester}
                    {' · '}
                    {formatNumber(weightedAverage(item.cc, item.exam), language)}
                    {' / 20'}
                    {item.submittedBy ? ` · ${item.submittedBy}` : ''}
                  </span>
                  <span className="flex flex-wrap items-center gap-1">
                    <input
                      type="text"
                      value={rejectReasons[item.id] ?? ''}
                      onChange={(event) =>
                        setRejectReasons((current) => ({
                          ...current,
                          [item.id]: event.target.value,
                        }))
                      }
                      placeholder={admin.resultsRejectReasonLabel}
                      aria-label={admin.resultsRejectReasonLabel}
                      className="min-w-44 rounded-lg border border-campus-navy/15 bg-campus-white px-2.5 py-1.5 text-xs text-campus-navy shadow-sm outline-none focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
                    />
                    {workflowStatus(item) === 'submitted' ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          void transition(item, 'under_review', displayName, 'under_review')
                        }
                      >
                        {workflow.startReview}
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          void transition(item, 'published', displayName, 'published')
                        }
                      >
                        {workflow.approvePublish}
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-600 hover:bg-red-50"
                      onClick={() =>
                        void transition(
                          item,
                          'rejected',
                          displayName,
                          'rejected',
                          rejectReasons[item.id] ?? '',
                        )
                      }
                    >
                      {workflow.reject}
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {rejectError ? (
            <p role="alert" className="mt-2 text-sm font-medium text-red-600">
              {rejectError}
            </p>
          ) : null}
        </Card>
      ) : null}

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
        ) : records.length === 0 ? (
          <DemoEmpty
            title={copy.results.emptyTitle}
            description={copy.results.emptyText}
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-campus-navy/10 bg-campus-white">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-campus-navy/10 bg-campus-surface/70 text-start text-xs font-bold uppercase tracking-[0.08em] text-campus-navy/50 rtl:tracking-normal">
                  <th className="px-4 py-3 text-start">{copy.results.subject}</th>
                  <th className="px-4 py-3 text-center">{copy.results.cc}</th>
                  <th className="px-4 py-3 text-center">{copy.results.exam}</th>
                  <th className="px-4 py-3 text-center">{copy.results.average}</th>
                  <th className="px-4 py-3 text-center">{copy.results.credits}</th>
                  <th className="px-4 py-3 text-center">{copy.results.status}</th>
                  <th className="px-4 py-3 text-center">{workflow.workflowStatus}</th>
                  <th className="px-4 py-3 text-end">{copy.common.actions}</th>
                </tr>
              </thead>
              <tbody>
                {records.map((item) => {
                  const average = weightedAverage(item.cc, item.exam)
                  const status = statusOf(average)
                  const wf = workflowStatus(item)
                  return (
                    <tr
                      key={item.id}
                      className="border-b border-campus-navy/5 last:border-0"
                    >
                      <td className="px-4 py-3 font-semibold text-campus-navy">
                        <Link
                          to={`/cours/${item.subjectId}`}
                          className="text-campus-blue hover:text-campus-navy"
                        >
                          {subjectName(item.subjectId)} →
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-center text-campus-navy/70">
                        {formatNumber(item.cc, language)}
                      </td>
                      <td className="px-4 py-3 text-center text-campus-navy/70">
                        {formatNumber(item.exam, language)}
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-campus-navy">
                        {formatNumber(average, language)}
                      </td>
                      <td className="px-4 py-3 text-center text-campus-navy/70">
                        {item.credits}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge tone={status.tone}>{status.label}</Badge>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge tone={workflowTone[wf]}>
                          {workflow.statuses[wf]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          {isTeacher && wf === 'draft' ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                void transition(
                                  item,
                                  'submitted',
                                  displayName,
                                  'submitted',
                                )
                              }
                            >
                              {workflow.submitForReview}
                            </Button>
                          ) : null}
                          {isTeacher && wf === 'rejected' ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                void transition(
                                  item,
                                  'submitted',
                                  displayName,
                                  'resubmitted',
                                )
                              }
                            >
                              {workflow.resubmit}
                            </Button>
                          ) : null}
                          {isAdmin && wf === 'published' ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openAdminCorrection(item)}
                            >
                              {workflow.adminCorrection}
                            </Button>
                          ) : null}
                          {isTeacher &&
                          (wf === 'draft' ||
                            wf === 'submitted' ||
                            wf === 'under_review' ||
                            wf === 'rejected') ? (
                            <>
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
                            </>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isAdmin || isTeacher ? (
        <Card className="mt-6 p-4 sm:p-5">
          <h2 className="text-base font-bold text-campus-navy">
            {workflow.auditLog}
          </h2>
          {!canViewAudit ? (
            <p
              role="note"
              className="mt-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900"
            >
              {admin.auditDenied}
            </p>
          ) : audit.items.length === 0 ? (
            <p className="mt-2 text-sm text-campus-navy/55">
              {workflow.auditEmpty}
            </p>
          ) : (
            <>
            <input
              type="search"
              value={auditSearch}
              onChange={(event) => setAuditSearch(event.target.value)}
              placeholder={admin.resultsAuditSearchPlaceholder}
              aria-label={admin.resultsAuditSearchPlaceholder}
              className="mt-3 w-full rounded-xl border border-campus-navy/15 bg-campus-white px-3 py-2.5 text-sm text-campus-navy shadow-sm outline-none focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
            />
            <ul className="mt-3 space-y-2">
              {[...audit.items]
                .sort((a, b) => b.at.localeCompare(a.at))
                .filter((entry) => {
                  const query = auditSearch.trim().toLowerCase()
                  if (!query) return true
                  const record = results.items.find(
                    (item) => item.id === entry.recordId,
                  )
                  return [
                    entry.action,
                    entry.actor,
                    entry.note ?? '',
                    record ? studentName(record.studentId) : '',
                    record ? subjectName(record.subjectId) : '',
                  ]
                    .join(' ')
                    .toLowerCase()
                    .includes(query)
                })
                .map((entry) => {
                  const record = results.items.find(
                    (item) => item.id === entry.recordId,
                  )
                  return (
                    <li
                      key={entry.id}
                      className="rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
                    >
                      <span className="font-semibold text-campus-navy">
                        {entry.action}
                        {record
                          ? ` — ${studentName(record.studentId)} · ${subjectName(record.subjectId)}`
                          : ''}
                      </span>
                      <span className="mt-0.5 block text-xs text-campus-navy/50">
                        {entry.actor} ·{' '}
                        {entry.at.includes('T')
                          ? formatDateTime(entry.at, language)
                          : formatDate(entry.at, language)}
                        {entry.note ? ` · ${entry.note}` : ''}
                      </span>
                    </li>
                  )
                })}
            </ul>
            </>
          )}
        </Card>
      ) : null}
        </>
      )}

      <Modal
        open={editorOpen}
        title={
          correctingPublished
            ? workflow.adminCorrection
            : editing
              ? copy.results.edit
              : copy.results.add
        }
        description={copy.common.demoActionNote}
        onClose={() => setEditorOpen(false)}
        closeLabel={copy.common.close}
        footer={
          <>
            <Button variant="outline" onClick={() => setEditorOpen(false)}>
              {copy.common.cancel}
            </Button>
            <Button type="submit" form="result-form">
              {copy.common.save}
            </Button>
          </>
        }
      >
        <form
          id="result-form"
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void handleSave()
          }}
        >
          {correctingPublished ? (
            <p className="rounded-xl bg-campus-surface px-4 py-3 text-sm font-semibold text-campus-navy">
              {studentName(draft.studentId)} — {subjectName(draft.subjectId)}{' '}
              · S{draft.semester}
            </p>
          ) : (
            <>
            <SelectField
              label={copy.results.student}
              value={draft.studentId}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  studentId: event.target.value,
                }))
              }
              options={students.items.map((item) => ({
                value: item.id,
                label: pick(item.name, language),
              }))}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                label={copy.results.semester}
                value={draft.semester}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    semester: event.target.value,
                  }))
                }
                options={[1, 2, 3, 4, 5, 6].map((value) => ({
                  value: String(value),
                  label: `S${value}`,
                }))}
              />
              <SelectField
                label={copy.results.subject}
                value={draft.subjectId}
                onChange={(event) => {
                  const id = event.target.value
                  setDraft((current) => ({
                    ...current,
                    subjectId: id,
                    credits: String(subjectCredits(id) || 1),
                  }))
                }}
                options={subjects.items.map((item) => ({
                  value: item.id,
                  label: pick(item.name, language),
                }))}
              />
            </div>
            </>
          )}
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              label={copy.results.cc}
              type="number"
              min={0}
              max={20}
              step="0.25"
              value={draft.cc}
              onChange={(event) =>
                setDraft((current) => ({ ...current, cc: event.target.value }))
              }
              required
            />
            <FormField
              label={copy.results.exam}
              type="number"
              min={0}
              max={20}
              step="0.25"
              value={draft.exam}
              onChange={(event) =>
                setDraft((current) => ({ ...current, exam: event.target.value }))
              }
              required
            />
            <FormField
              label={copy.results.credits}
              type="number"
              min={1}
              value={draft.credits}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  credits: event.target.value,
                }))
              }
            />
          </div>
          {correctingPublished ? (
            <FormField
              label={workflow.correctionReason}
              value={correctionReason}
              onChange={(event) => setCorrectionReason(event.target.value)}
              required
            />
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
        description={copy.common.demoActionNote}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting || !isTeacher) return
          // D18 — defence in depth: a published grade cannot be
          // deleted by anyone in the demo. No admin withdrawal flow
          // is added: the fiche leaves it to a user decision and its
          // default is "published deletion forbidden".
          if (workflowStatus(deleting) === 'published') {
            setDeleting(null)
            return
          }
          void (async () => {
            await logAudit(deleting.id, 'deleted', displayName)
            await results.remove(deleting.id)
          })()
          setDeleting(null)
        }}
      />
    </DemoPage>
  )
}

export default function ResultsPage() {
  const { language } = useDemoCopy()
  const copy = gradesCopy[language]
  // Lot B cut-over: real mode serves Supabase grades, never the demo store.
  if (isRealModule('results')) {
    return (
      <RealPage title={copy.title} description={copy.description}>
        <RealResults />
      </RealPage>
    )
  }
  return <DemoResultsPage />
}
