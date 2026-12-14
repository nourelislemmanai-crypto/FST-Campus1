import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Card } from '../../components/ui/Card'
import { DemoPage } from '../../components/demo/DemoPage'
import { DemoError, DemoLoading } from '../../components/demo/States'
import { pick } from '../../features/demo/utils'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { subjectCompletion } from '../../features/demo/progressUtils'
import { usePageTitle } from '../../hooks/usePageTitle'
import { isRealModule } from '../../features/connection/cutover'
import { RealSubjects } from '../../features/connection/RealAcademic'
import { RealPage } from '../../features/connection/RealPage'
import { academicCopy } from '../../features/connection/academicCopy'

/**
 * All-subjects overview ("Matières"): one card per demo subject with
 * counts and a completion indicator (tasks done + flashcards known for
 * the subject), each card leading to the per-subject workspace
 * (/cours/:subjectId). When the demo has no task or card for a subject,
 * the card says so instead of showing a fake 0 %.
 */
function DemoSubjectOverviewPage() {
  const { language, copy } = useDemoCopy()
  const subjects = useDemoCollection('subjects')
  const resources = useDemoCollection('resources')
  const chapters = useDemoCollection('chapters')
  const exams = useDemoCollection('exams')
  const tasks = useDemoCollection('studyTasks')
  const decks = useDemoCollection('flashcardDecks')
  const cards = useDemoCollection('flashcards')

  const [search, setSearch] = useState('')
  const [semester, setSemester] = useState('all')

  usePageTitle(copy.courses.overviewTitle)

  const loading =
    subjects.loading ||
    resources.loading ||
    chapters.loading ||
    exams.loading ||
    tasks.loading ||
    decks.loading ||
    cards.loading
  const error =
    subjects.error ||
    resources.error ||
    chapters.error ||
    exams.error ||
    tasks.error ||
    decks.error ||
    cards.error
  const reload = () => {
    subjects.reload()
    resources.reload()
    chapters.reload()
    exams.reload()
    tasks.reload()
    decks.reload()
    cards.reload()
  }

  const query = search.trim().toLowerCase()
  const ordered = [...subjects.items]
    .filter((subject) => {
      if (semester !== 'all' && subject.semester !== Number(semester))
        return false
      if (!query) return true
      return [pick(subject.name, 'fr'), pick(subject.name, 'ar'), subject.code]
        .join(' ')
        .toLowerCase()
        .includes(query)
    })
    .sort(
      (a, b) => a.semester - b.semester || a.code.localeCompare(b.code),
    )

  return (
    <DemoPage
      title={copy.courses.overviewTitle}
      description={copy.courses.overviewDescription}
    >
      <div className="mt-4 flex max-w-xl flex-wrap items-center gap-3">
        <label htmlFor="subjects-search" className="sr-only">
          {copy.courses.searchPlaceholder}
        </label>
        <input
          id="subjects-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={copy.courses.searchPlaceholder}
          className="min-w-0 flex-1 rounded-xl border border-campus-navy/15 bg-campus-white px-3.5 py-2.5 text-sm text-campus-navy shadow-sm outline-none placeholder:text-campus-navy/40 focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
        />
        <label className="block">
          <span className="sr-only">{copy.resources.fields.semester}</span>
          <select
            value={semester}
            onChange={(event) => setSemester(event.target.value)}
            className="rounded-xl border border-campus-navy/15 bg-campus-white px-3 py-2.5 text-sm font-medium text-campus-navy shadow-sm outline-none focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
          >
            <option value="all">
              {copy.resources.fields.semester} — {copy.common.all}
            </option>
            {[1, 2, 3, 4, 5, 6].map((value) => (
              <option key={value} value={String(value)}>
                S{value}
              </option>
            ))}
          </select>
        </label>
        {search || semester !== 'all' ? (
          <button
            type="button"
            onClick={() => {
              setSearch('')
              setSemester('all')
            }}
            className="rounded-xl border border-campus-navy/15 bg-campus-white px-3.5 py-2.5 text-sm font-semibold text-campus-navy hover:bg-campus-navy/5"
          >
            {copy.common.resetFilters}
          </button>
        ) : null}
      </div>
      {loading ? (
        <DemoLoading />
      ) : error ? (
        <DemoError onRetry={reload} />
      ) : ordered.length === 0 ? (
        <p className="mt-6 text-sm text-campus-navy/55">
          {copy.common.emptyText}
        </p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {ordered.map((subject) => {
            const resourceCount = resources.items.filter(
              (item) => item.subjectId === subject.id,
            ).length
            const chapterCount = chapters.items.filter(
              (item) => item.subjectId === subject.id,
            ).length
            const examCount = exams.items.filter(
              (item) => item.subjectId === subject.id,
            ).length
            const completion = subjectCompletion(
              subject.id,
              tasks.items,
              decks.items,
              cards.items,
            )
            return (
              <Link
                key={subject.id}
                to={`/cours/${subject.id}`}
                className="group rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus-blue"
              >
                <Card className="flex h-full flex-col p-5 transition-all group-hover:-translate-y-0.5 group-hover:border-campus-blue/30 group-hover:shadow-[0_24px_50px_-32px_rgba(23,59,103,0.45)]">
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-campus-blue/10 text-sm font-extrabold text-campus-blue">
                      {subject.code.slice(0, 2)}
                    </span>
                    <Badge tone="blue">{subject.code}</Badge>
                  </div>
                  <h2 className="mt-3 text-lg font-bold leading-snug text-campus-navy">
                    {pick(subject.name, language)}
                  </h2>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge tone="neutral">
                      {copy.resources.fields.semester} S{subject.semester}
                    </Badge>
                    <Badge tone="teal">
                      {subject.credits} {copy.results.credits}
                    </Badge>
                  </div>
                  <p className="mt-3 text-sm text-campus-navy/60">
                    {copy.courses.resourcesCount.replace(
                      '{count}',
                      String(resourceCount),
                    )}
                    {' · '}
                    {copy.courses.chaptersCount.replace(
                      '{count}',
                      String(chapterCount),
                    )}
                    {' · '}
                    {copy.courses.examsCount.replace(
                      '{count}',
                      String(examCount),
                    )}
                  </p>
                  <p className="mt-1.5 text-xs font-semibold text-campus-navy/50">
                    {(['course', 'td', 'tp', 'exam'] as const)
                      .map(
                        (type) =>
                          `${copy.resources.types[type]} : ${resources.items.filter(
                            (item) =>
                              item.subjectId === subject.id &&
                              item.type === type,
                          ).length}`,
                      )
                      .join(' · ')}
                    {' · '}
                    {copy.courses.correctionsSection} :{' '}
                    {copy.courses.correctionUnavailable}
                  </p>
                  {completion ? (
                    <div className="mt-4">
                      <p className="text-xs font-semibold text-campus-navy/55">
                        {copy.courses.completionLabel
                          .replace('{done}', String(completion.done))
                          .replace('{total}', String(completion.total))
                          .replace('{percent}', String(completion.percent))}
                      </p>
                      <div
                        className="mt-2 h-2.5 overflow-hidden rounded-full bg-campus-navy/10"
                        role="progressbar"
                        aria-valuenow={completion.percent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div
                          className="h-full rounded-full bg-campus-teal transition-all"
                          style={{ width: `${completion.percent}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="mt-4 text-xs text-campus-navy/45">
                      {copy.courses.noCompletionData}
                    </p>
                  )}
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-campus-blue">
                    {copy.common.openModule} →
                  </span>
                </Card>
              </Link>
            )
          })}
        </div>
      )}
    </DemoPage>
  )
}

export default function SubjectOverviewPage() {
  const { language } = useDemoCopy()
  const copy = academicCopy[language]
  // Lot A cut-over: real mode serves Supabase data, never the demo store.
  if (isRealModule('resources')) {
    return (
      <RealPage title={copy.subjects.title} description={copy.subjects.description}>
        <RealSubjects />
      </RealPage>
    )
  }
  return <DemoSubjectOverviewPage />
}
