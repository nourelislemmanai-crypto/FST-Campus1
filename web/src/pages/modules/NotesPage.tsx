import { useState } from 'react'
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
import {
  createId,
  formatDate,
  localTodayIso,
  pick,
} from '../../features/demo/utils'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import type { StudyNote } from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'
import { isRealModule } from '../../features/connection/cutover'
import { productivityCopy } from '../../features/connection/productivityCopy'
import { RealNotes } from '../../features/connection/RealProductivity'
import { RealPage } from '../../features/connection/RealPage'

interface NoteDraft {
  title: string
  content: string
  subjectId: string
  chapterId: string
}

const emptyDraft: NoteDraft = {
  title: '',
  content: '',
  subjectId: '',
  chapterId: '',
}

function DemoNotesPage() {
  const { language, copy } = useDemoCopy()
  const collection = useDemoCollection('studyNotes')
  const subjects = useDemoCollection('subjects')
  const chapters = useDemoCollection('chapters')

  const [search, setSearch] = useState('')
  const [subjectId, setSubjectId] = useState('all')
  const [pinnedFilter, setPinnedFilter] = useState<'all' | 'pinned'>('all')
  const [selected, setSelected] = useState<StudyNote | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<StudyNote | null>(null)
  const [draft, setDraft] = useState<NoteDraft>(emptyDraft)
  const [formError, setFormError] = useState('')
  const [deleting, setDeleting] = useState<StudyNote | null>(null)
  const [saved, setSaved] = useState(false)

  usePageTitle(copy.notes.title)

  const subjectName = (id?: string) => {
    if (!id) return copy.notes.noSubject
    const item = subjects.items.find((entry) => entry.id === id)
    return item ? pick(item.name, language) : copy.common.notSpecified
  }
  const chapterTitle = (id?: string) => {
    if (!id) return null
    const item = chapters.items.find((entry) => entry.id === id)
    return item ? pick(item.title, language) : null
  }

  const query = search.trim().toLowerCase()
  const filtered = collection.items
    .filter((item) => {
      if (subjectId !== 'all' && item.subjectId !== subjectId) return false
      if (pinnedFilter === 'pinned' && !item.pinned) return false
      if (!query) return true
      return [item.title, item.content, subjectName(item.subjectId)]
        .join(' ')
        .toLowerCase()
        .includes(query)
    })
    .sort(
      (left, right) =>
        Number(right.pinned ?? false) - Number(left.pinned ?? false) ||
        right.updatedAt.localeCompare(left.updatedAt),
    )

  const draftChapters = chapters.items.filter(
    (chapter) => !draft.subjectId || chapter.subjectId === draft.subjectId,
  )

  const openCreate = () => {
    setEditing(null)
    setDraft(emptyDraft)
    setFormError('')
    setEditorOpen(true)
  }

  const openEdit = (item: StudyNote) => {
    setEditing(item)
    setDraft({
      title: item.title,
      content: item.content,
      subjectId: item.subjectId ?? '',
      chapterId: item.chapterId ?? '',
    })
    setFormError('')
    setEditorOpen(true)
  }

  const handleSave = async () => {
    if (!draft.title.trim() || !draft.content.trim()) {
      setFormError(copy.common.required)
      return
    }
    const now = localTodayIso()
    const payload = {
      title: draft.title.trim(),
      content: draft.content.trim(),
      subjectId: draft.subjectId || undefined,
      chapterId: draft.chapterId || undefined,
      updatedAt: now,
    }
    if (editing) {
      await collection.update(editing.id, payload)
      setSelected((current) =>
        current && current.id === editing.id
          ? { ...current, ...payload }
          : current,
      )
    } else {
      await collection.create({
        id: createId('note'),
        ...payload,
        createdAt: now,
      })
    }
    setEditorOpen(false)
    setSaved(true)
  }

  const togglePin = (item: StudyNote) => {
    const pinned = !item.pinned
    void collection.update(item.id, { pinned })
    setSelected((current) =>
      current && current.id === item.id ? { ...current, pinned } : current,
    )
  }

  const loading =
    collection.loading || subjects.loading || chapters.loading
  const error =
    collection.error || subjects.error || chapters.error
  const reload = () => {
    collection.reload()
    subjects.reload()
    chapters.reload()
  }

  return (
    <DemoPage
      title={copy.notes.title}
      description={copy.notes.description}
      actions={<Button onClick={openCreate}>{copy.notes.add}</Button>}
    >
      <DemoToolbar
        search={search}
        onSearchChange={setSearch}
        placeholder={copy.notes.searchPlaceholder}
        resultCount={filtered.length}
      >
        <DemoFilterSelect
          label={copy.notes.fields.subject}
          value={subjectId}
          onChange={setSubjectId}
          options={[
            { value: 'all', label: `${copy.notes.fields.subject} — ${copy.common.all}` },
            ...subjects.items.map((item) => ({
              value: item.id,
              label: pick(item.name, language),
            })),
          ]}
        />
        <DemoFilterSelect
          label={copy.notes.pinnedFilterLabel}
          value={pinnedFilter}
          onChange={(value) => setPinnedFilter(value as 'all' | 'pinned')}
          options={(
            Object.entries(copy.notes.pinnedFilters) as [
              'all' | 'pinned',
              string,
            ][]
          ).map(([value, label]) => ({ value, label }))}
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

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div>
          {loading ? (
            <DemoLoading />
          ) : error ? (
            <DemoError onRetry={reload} />
          ) : filtered.length === 0 ? (
            <DemoEmpty
              title={copy.notes.emptyTitle}
              description={copy.notes.emptyText}
            />
          ) : (
            <ul className="space-y-3">
              {filtered.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(item)}
                    aria-pressed={selected?.id === item.id}
                    className={
                      selected?.id === item.id
                        ? 'block w-full rounded-2xl border-2 border-campus-blue bg-campus-white p-4 text-start shadow-sm'
                        : 'block w-full rounded-2xl border border-campus-navy/10 bg-campus-white p-4 text-start hover:border-campus-blue/40'
                    }
                  >
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-campus-navy">
                        {item.title}
                      </span>
                      {item.pinned ? (
                        <Badge tone="accent">{copy.notes.pinned}</Badge>
                      ) : null}
                      <Badge tone="neutral">
                        {subjectName(item.subjectId)}
                      </Badge>
                      {chapterTitle(item.chapterId) ? (
                        <Badge tone="blue">{chapterTitle(item.chapterId)}</Badge>
                      ) : null}
                    </span>
                    <span className="mt-1.5 line-clamp-2 block text-sm leading-6 text-campus-navy/60">
                      {item.content}
                    </span>
                    <span className="mt-2 block text-xs text-campus-navy/45">
                      {copy.notes.fields.updatedAt} :{' '}
                      {formatDate(item.updatedAt, language)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          {selected ? (
            <Card className="p-5 lg:sticky lg:top-24">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-lg font-bold leading-snug text-campus-navy">
                  {selected.title}
                </h2>
                <Badge tone="neutral">
                  {subjectName(selected.subjectId)}
                </Badge>
              </div>
              {chapterTitle(selected.chapterId) ? (
                <p className="mt-1 text-xs font-semibold text-campus-navy/50">
                  {copy.notes.fields.chapter} : {chapterTitle(selected.chapterId)}
                </p>
              ) : null}
              <p className="mt-3 whitespace-pre-line text-sm leading-7 text-campus-navy/70">
                {selected.content}
              </p>
              <p className="mt-4 text-xs text-campus-navy/45">
                {copy.notes.fields.createdAt} :{' '}
                {formatDate(selected.createdAt, language)}
                {' · '}
                {copy.notes.fields.updatedAt} :{' '}
                {formatDate(selected.updatedAt, language)}
              </p>
              <div className="mt-4 flex flex-wrap gap-1 border-t border-campus-navy/10 pt-3">
                <Button
                  variant="ghost"
                  size="sm"
                  aria-pressed={Boolean(selected.pinned)}
                  onClick={() => togglePin(selected)}
                >
                  {selected.pinned ? copy.notes.unpin : copy.notes.pin}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => openEdit(selected)}
                >
                  {copy.common.edit}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-red-600 hover:bg-red-50"
                  onClick={() => setDeleting(selected)}
                >
                  {copy.common.delete}
                </Button>
              </div>
            </Card>
          ) : (
            <Card className="p-5">
              <p className="text-sm text-campus-navy/55">
                {copy.notes.emptyText}
              </p>
            </Card>
          )}
        </div>
      </div>

      <Modal
        open={editorOpen}
        title={editing ? copy.notes.edit : copy.notes.add}
        description={copy.common.demoActionNote}
        onClose={() => setEditorOpen(false)}
        closeLabel={copy.common.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditorOpen(false)}>
              {copy.common.cancel}
            </Button>
            <Button type="submit" form="note-form">
              {copy.common.save}
            </Button>
          </>
        }
      >
        <form
          id="note-form"
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void handleSave()
          }}
        >
          <FormField
            label={copy.notes.fields.title}
            value={draft.title}
            maxLength={120}
            onChange={(event) =>
              setDraft((current) => ({ ...current, title: event.target.value }))
            }
            required
          />
          <TextareaField
            label={copy.notes.fields.content}
            value={draft.content}
            rows={6}
            onChange={(event) =>
              setDraft((current) => ({ ...current, content: event.target.value }))
            }
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label={copy.notes.fields.subject}
              value={draft.subjectId}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  subjectId: event.target.value,
                  chapterId: '',
                }))
              }
              options={[
                { value: '', label: copy.common.none },
                ...subjects.items.map((item) => ({
                  value: item.id,
                  label: pick(item.name, language),
                })),
              ]}
            />
            <SelectField
              label={copy.notes.fields.chapter}
              value={draft.chapterId}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  chapterId: event.target.value,
                }))
              }
              options={[
                { value: '', label: copy.common.none },
                ...draftChapters.map((item) => ({
                  value: item.id,
                  label: pick(item.title, language),
                })),
              ]}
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
        title={copy.notes.deleteNote}
        description={copy.common.demoActionNote}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return
          void collection.remove(deleting.id)
          setSelected((current) =>
            current?.id === deleting.id ? null : current,
          )
          setDeleting(null)
        }}
      />
    </DemoPage>
  )
}

export default function NotesPage() {
  const { language } = useDemoCopy()
  const copy = productivityCopy[language]
  // Lot F cut-over: real mode serves owner-only Supabase productivity
  // (SQL 16), never the demo store. Demo Mode keeps the labelled
  // local demo unchanged.
  if (isRealModule('productivity')) {
    return (
      <RealPage title={copy.notesTitle} description={copy.notesDescription}>
        <RealNotes />
      </RealPage>
    )
  }
  return <DemoNotesPage />
}
