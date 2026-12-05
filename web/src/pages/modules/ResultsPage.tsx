import { useState } from 'react'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import { SelectField } from '../../components/demo/Fields'
import { DemoPage } from '../../components/demo/DemoPage'
import { ConfirmDialog } from '../../components/demo/ConfirmDialog'
import { Modal } from '../../components/demo/Modal'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import {
  createId,
  formatNumber,
  pick,
} from '../../features/demo/utils'
import {
  gradeStatus,
  weightedAverage,
} from '../../features/demo/gradingRules'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import type { ResultRecord } from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'

interface ResultDraft {
  studentId: string
  semester: string
  subjectId: string
  cc: string
  exam: string
  credits: string
}

export default function ResultsPage() {
  const { language, copy } = useDemoCopy()
  const results = useDemoCollection('results')
  const students = useDemoCollection('students')
  const subjects = useDemoCollection('subjects')

  const [studentId, setStudentId] = useState('')
  const [semester, setSemester] = useState('1')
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

  usePageTitle(copy.results.title)

  const activeStudentId = studentId || students.items[0]?.id || ''

  const subjectName = (id: string) => {
    const item = subjects.items.find((entry) => entry.id === id)
    return item ? pick(item.name, language) : copy.common.notSpecified
  }
  const subjectCredits = (id: string) =>
    subjects.items.find((entry) => entry.id === id)?.credits ?? 0

  const records = results.items
    .filter(
      (item) =>
        item.studentId === activeStudentId &&
        item.semester === Number(semester),
    )
    .sort((left, right) =>
      subjectName(left.subjectId).localeCompare(subjectName(right.subjectId)),
    )

  const totalCredits = records.reduce(
    (sum, item) => sum + (item.credits || subjectCredits(item.subjectId)),
    0,
  )
  const weighted = records.reduce(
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

  const openCreate = () => {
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
    setEditing(item)
    setDraft({
      studentId: item.studentId,
      semester: String(item.semester),
      subjectId: item.subjectId,
      cc: String(item.cc),
      exam: String(item.exam),
      credits: String(item.credits),
    })
    setFormError('')
    setEditorOpen(true)
  }

  const handleSave = async () => {
    const cc = Number(draft.cc)
    const exam = Number(draft.exam)
    if (
      !draft.studentId ||
      !draft.subjectId ||
      Number.isNaN(cc) ||
      Number.isNaN(exam) ||
      cc < 0 ||
      cc > 20 ||
      exam < 0 ||
      exam > 20
    ) {
      setFormError(copy.common.required)
      return
    }

    const payload = {
      studentId: draft.studentId,
      semester: Number(draft.semester),
      subjectId: draft.subjectId,
      cc,
      exam,
      credits: Number(draft.credits) || subjectCredits(draft.subjectId) || 1,
    }

    if (editing) await results.update(editing.id, payload)
    else await results.create({ id: createId('result'), ...payload })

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
    results.loading || students.loading || subjects.loading
  const error = results.error || students.error || subjects.error
  const reload = () => {
    results.reload()
    students.reload()
    subjects.reload()
  }

  return (
    <DemoPage
      title={copy.results.title}
      description={copy.results.description}
      actions={<Button onClick={openCreate}>{copy.results.add}</Button>}
    >
      <Card className="p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_180px_1fr] lg:items-end">
          <SelectField
            label={copy.results.student}
            value={activeStudentId}
            onChange={(event) => setStudentId(event.target.value)}
            options={students.items.map((item) => ({
              value: item.id,
              label: pick(item.name, language),
            }))}
          />
          <SelectField
            label={copy.results.semester}
            value={semester}
            onChange={(event) => setSemester(event.target.value)}
            options={[1, 2, 3, 4, 5, 6].map((value) => ({
              value: String(value),
              label: `S${value}`,
            }))}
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
          {copy.results.overallHint}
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
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-campus-navy/10 bg-campus-surface/70 text-start text-xs font-bold uppercase tracking-[0.08em] text-campus-navy/50 rtl:tracking-normal">
                  <th className="px-4 py-3 text-start">{copy.results.subject}</th>
                  <th className="px-4 py-3 text-center">{copy.results.cc}</th>
                  <th className="px-4 py-3 text-center">{copy.results.exam}</th>
                  <th className="px-4 py-3 text-center">{copy.results.average}</th>
                  <th className="px-4 py-3 text-center">{copy.results.credits}</th>
                  <th className="px-4 py-3 text-center">{copy.results.status}</th>
                  <th className="px-4 py-3 text-end">{copy.common.actions}</th>
                </tr>
              </thead>
              <tbody>
                {records.map((item) => {
                  const average = weightedAverage(item.cc, item.exam)
                  const status = statusOf(average)
                  return (
                    <tr
                      key={item.id}
                      className="border-b border-campus-navy/5 last:border-0"
                    >
                      <td className="px-4 py-3 font-semibold text-campus-navy">
                        {subjectName(item.subjectId)}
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
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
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
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={editorOpen}
        title={editing ? copy.results.edit : copy.results.add}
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
          void results.remove(deleting.id)
          setDeleting(null)
        }}
      />
    </DemoPage>
  )
}
