import { useState, type ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { buttonStyles } from '../../components/ui/buttonStyles'
import { Card } from '../../components/ui/Card'
import { DemoPage } from '../../components/demo/DemoPage'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { HeartIcon } from '../../components/ui/icons'
import { useLanguage } from '../../features/i18n'
import {
  downloadDemoFile,
  formatDate,
  formatNumber,
  pick,
} from '../../features/demo/utils'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useFavourites } from '../../features/demo/useFavourites'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import {
  chapterCompletion,
  subjectCompletion,
} from '../../features/demo/progressUtils'
import type { ResourceItem, ResourceType } from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../utils/cn'
import { isRealModule } from '../../features/connection/cutover'
import { RealSubjectWorkspace } from '../../features/connection/RealAcademic'
import { RealPage } from '../../features/connection/RealPage'
import { academicCopy } from '../../features/connection/academicCopy'

type WorkspaceTab = 'courses' | 'exams' | 'saved'

// Lot 5: the subject workspace is organized as Cours / TD / TP /
// Examens / Corrigés. Examens and Corrigés get their own sections
// below (papers + exam resources; corrigés with the honesty notice),
// so only the three teaching sections use the generic renderer.
const sectionTypes: ResourceType[] = ['course', 'td', 'tp']

function CollapsibleSection({
  id,
  title,
  children,
}: {
  id: string
  title: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(true)
  return (
    <section aria-labelledby={id} className="mt-8">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 rounded-xl text-start"
      >
        <h2 id={id} className="text-lg font-bold text-campus-navy">
          {title}
        </h2>
        <span
          aria-hidden="true"
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-full border border-campus-navy/15 text-lg font-bold text-campus-navy transition-transform',
            open && 'rotate-45',
          )}
        >
          +
        </span>
      </button>
      {open ? <div className="mt-3">{children}</div> : null}
    </section>
  )
}

/**
 * Per-subject workspace: a hero banner with the subject's counts and a
 * "continue the chapter" action, tabs (Cours / Examens /
 * Enregistrements), collapsible resource sections, the subject's
 * chapters with progress, its exam papers, and a side panel with the
 * other subjects and their progress. Reachable from the subject cards
 * on /cours and /matieres.
 */
function DemoSubjectWorkspacePage() {
  const { subjectId } = useParams<{ subjectId: string }>()
  const { t, language } = useLanguage()
  const { copy } = useDemoCopy()
  const subjects = useDemoCollection('subjects')
  const chapters = useDemoCollection('chapters')
  const resources = useDemoCollection('resources')
  const exams = useDemoCollection('exams')
  const tasks = useDemoCollection('studyTasks')
  const decks = useDemoCollection('flashcardDecks')
  const cards = useDemoCollection('flashcards')
  const favourites = useFavourites()
  const [searchParams] = useSearchParams()
  const tabParam = searchParams.get('tab')
  const [tab, setTab] = useState<WorkspaceTab>(
    tabParam === 'exams' || tabParam === 'saved' ? tabParam : 'courses',
  )

  const subject = subjects.items.find((entry) => entry.id === subjectId)

  usePageTitle(
    subject
      ? `${copy.courses.workspaceTitle} — ${pick(subject.name, language)}`
      : copy.courses.workspaceTitle,
  )

  const subjectName = (id: string) => {
    const item = subjects.items.find((entry) => entry.id === id)
    return item ? pick(item.name, language) : copy.common.notSpecified
  }
  const chapterTitle = (id?: string) => {
    if (!id) return null
    const item = chapters.items.find((entry) => entry.id === id)
    return item ? pick(item.title, language) : null
  }

  const subjectResources = resources.items.filter(
    (item) => item.subjectId === subjectId,
  )
  const subjectChapters = chapters.items
    .filter((item) => item.subjectId === subjectId)
    .sort((a, b) => a.order - b.order)
  const subjectExams = exams.items
    .filter((item) => item.subjectId === subjectId)
    .sort((a, b) => b.year - a.year)
  const favouriteResources = subjectResources.filter((item) =>
    favourites.isFavourite('resource', item.id),
  )
  const examResources = subjectResources.filter(
    (item) => item.type === 'exam',
  )
  const correctionResources = subjectResources.filter(
    (item) => item.type === 'correction',
  )
  const otherResources = subjectResources.filter(
    (item) => item.type === 'video' || item.type === 'external',
  )
  const otherSubjects = subjects.items.filter(
    (item) => item.id !== subjectId,
  )
  const completion = subject
    ? subjectCompletion(subject.id, tasks.items, decks.items, cards.items)
    : null
  // Chapter to continue: the first chapter with flashcards still to
  // learn, otherwise the first chapter of the subject.
  const continueChapter =
    subjectChapters.find((chapter) => {
      const progress = chapterCompletion(
        chapter.id,
        decks.items,
        cards.items,
      )
      return progress !== null && progress.percent < 100
    }) ?? subjectChapters[0] ?? null
  const continueHasDeck =
    continueChapter !== null &&
    decks.items.some((deck) => deck.chapterId === continueChapter.id)

  const loading =
    subjects.loading ||
    chapters.loading ||
    resources.loading ||
    exams.loading ||
    tasks.loading ||
    decks.loading ||
    cards.loading ||
    favourites.loading
  const error =
    subjects.error ||
    chapters.error ||
    resources.error ||
    exams.error ||
    tasks.error ||
    decks.error ||
    cards.error ||
    favourites.error
  const reload = () => {
    subjects.reload()
    chapters.reload()
    resources.reload()
    exams.reload()
    tasks.reload()
    decks.reload()
    cards.reload()
    favourites.reload()
  }

  const download = (item: ResourceItem) => {
    downloadDemoFile(
      `${item.title.fr.replace(/\s+/g, '-').toLowerCase()}.txt`,
      pick(item.title, language),
      [
        `${copy.resources.fields.subject} : ${subjectName(item.subjectId)}`,
        `${copy.common.type} : ${copy.resources.types[item.type]}`,
        `${copy.common.date} : ${formatDate(item.updatedAt, language)}`,
        '',
        pick(item.description, language),
      ],
      {
        header: copy.common.demoFileHeader,
        footer: [copy.common.demoFileGenerated, copy.common.demoFileUnofficial],
      },
    )
    // D1 — the displayed counter is a real count now: every download
    // increments it in the demo store (same rule as ResourcesPage).
    void resources.update(item.id, { downloads: item.downloads + 1 })
  }

  const resourceCard = (item: ResourceItem) => (
    <Card key={item.id} className="flex min-w-0 flex-col p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="flex size-10 items-center justify-center rounded-xl bg-campus-navy/10 text-[10px] font-extrabold text-campus-navy">
          {item.fileType}
        </span>
        <Badge tone="blue">{copy.resources.types[item.type]}</Badge>
      </div>
      <h3 className="mt-2.5 text-sm font-bold leading-snug text-campus-navy">
        {pick(item.title, language)}
      </h3>
      <p className="mt-1.5 flex-1 text-sm leading-6 text-campus-navy/60">
        {pick(item.description, language)}
      </p>
      {chapterTitle(item.chapterId) ? (
        <p className="mt-2 text-xs font-semibold text-campus-navy/50">
          {copy.resources.fields.chapter} : {chapterTitle(item.chapterId)}
        </p>
      ) : null}
      <p className="mt-2 text-xs text-campus-navy/45">
        {item.size} · {formatNumber(item.downloads, language)}{' '}
        {copy.resources.fields.downloads.toLowerCase()} ·{' '}
        {formatDate(item.updatedAt, language)}
      </p>
      <div className="mt-3 flex items-center gap-1 border-t border-campus-navy/10 pt-2.5">
        {item.type === 'correction' ? (
          // Lot 5 corrigé honesty: a demo corrigé entry is a fictional
          // placeholder. It is never downloadable and never presented
          // as an available correction.
          <span className="px-3 py-1.5 text-sm font-semibold text-campus-navy/55">
            {copy.courses.correctionUnavailable}
          </span>
        ) : item.url ? (
          <a
            href={item.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-semibold text-campus-blue transition-colors hover:bg-campus-blue/5"
          >
            {copy.resources.openLink}
          </a>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => download(item)}>
            {copy.common.download} · {copy.common.demoBadge} (.txt)
          </Button>
        )}
        {item.type === 'correction' ? null : (
        <Button
          variant="ghost"
          size="sm"
          aria-pressed={favourites.isFavourite('resource', item.id)}
          aria-label={
            favourites.isFavourite('resource', item.id)
              ? copy.favourites.removeFavourite
              : copy.favourites.addFavourite
          }
          onClick={() => void favourites.toggle('resource', item.id)}
        >
          <HeartIcon
            className={
              favourites.isFavourite('resource', item.id)
                ? 'size-4 fill-red-500 text-red-500'
                : 'size-4'
            }
          />
        </Button>
        )}
      </div>
    </Card>
  )

  const resourceSection = (type: ResourceType) => {
    const list = subjectResources.filter((item) => item.type === type)
    return (
      <CollapsibleSection
        key={type}
        id={`section-${type}`}
        title={`${copy.resources.types[type]} · ${copy.courses.resourcesCount.replace('{count}', String(list.length))}`}
      >
        {list.length === 0 ? (
          <p className="text-sm text-campus-navy/55">
            {copy.courses.noResourcesInSection}
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {list.map(resourceCard)}
          </div>
        )}
      </CollapsibleSection>
    )
  }

  return (
    <DemoPage
      title={
        subject
          ? `${copy.courses.workspaceTitle} — ${pick(subject.name, language)}`
          : copy.courses.workspaceTitle
      }
      description={copy.courses.workspaceHint}
      actions={
        <Link to="/cours" className={buttonStyles({ variant: 'outline' })}>
          {copy.courses.backToCourses}
        </Link>
      }
    >
      {loading ? (
        <DemoLoading />
      ) : error ? (
        <DemoError onRetry={reload} />
      ) : !subject ? (
        <DemoEmpty
          title={copy.courses.noSubject}
          description={copy.courses.workspaceHint}
        />
      ) : (
        <>
          <nav aria-label={language === 'ar' ? 'مسار التنقل' : "Fil d'Ariane"}>
            <ol className="flex flex-wrap items-center gap-1.5 text-sm">
              <li>
                <Link
                  to="/"
                  className="font-semibold text-campus-blue hover:text-campus-navy"
                >
                  {t.nav.home}
                </Link>
              </li>
              <li aria-hidden="true" className="text-campus-navy/35">
                ›
              </li>
              <li>
                <Link
                  to="/matieres"
                  className="font-semibold text-campus-blue hover:text-campus-navy"
                >
                  {copy.courses.overviewTitle}
                </Link>
              </li>
              <li aria-hidden="true" className="text-campus-navy/35">
                ›
              </li>
              <li
                aria-current="page"
                className="font-semibold text-campus-navy"
              >
                {pick(subject.name, language)}
              </li>
            </ol>
          </nav>

          <div className="mt-4 overflow-hidden rounded-3xl bg-gradient-to-l from-campus-blue to-campus-navy p-6 text-white sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="teal">{subject.code}</Badge>
              <span className="text-xs font-bold text-white/70">
                {copy.resources.fields.semester} S{subject.semester} ·{' '}
                {subject.credits} {copy.results.credits}
              </span>
            </div>
            <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              {pick(subject.name, language)}
            </h2>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold text-white/80">
              <span>
                {copy.courses.chaptersCount.replace(
                  '{count}',
                  String(subjectChapters.length),
                )}
              </span>
              <span>
                {copy.courses.resourcesCount.replace(
                  '{count}',
                  String(subjectResources.length),
                )}
              </span>
              <span>
                {copy.courses.examsCount.replace(
                  '{count}',
                  String(subjectExams.length),
                )}
              </span>
            </p>
            {completion ? (
              <div className="mt-4 max-w-md">
                <p className="text-xs font-semibold text-white/80">
                  {copy.courses.completionLabel
                    .replace('{done}', String(completion.done))
                    .replace('{total}', String(completion.total))
                    .replace('{percent}', String(completion.percent))}
                </p>
                <div
                  className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/20"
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
              <p className="mt-4 text-xs text-white/70">
                {copy.courses.noCompletionData}
              </p>
            )}
            {continueChapter ? (
              <div className="mt-5">
                <Link
                  to={continueHasDeck ? '/modules/flashcards' : '/modules/planner'}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-campus-navy shadow-sm transition-colors hover:bg-campus-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {copy.courses.continueChapter}
                </Link>
                <p className="mt-2 text-xs font-semibold text-white/75">
                  {pick(continueChapter.title, language)}
                </p>
              </div>
            ) : null}
          </div>

          <nav
            aria-label={copy.courses.subjectLinks}
            className="mt-5 flex flex-wrap gap-2"
          >
            {[
              [
                `/modules/documents?subject=${subject.id}`,
                copy.courses.viewSubjectDocuments,
              ],
              [
                `/modules/timetable?subject=${subject.id}`,
                copy.courses.viewSubjectTimetable,
              ],
              [
                `/modules/exams?subject=${subject.id}`,
                copy.courses.viewSubjectExams,
              ],
              [
                `/modules/resources?subject=${subject.id}`,
                copy.courses.viewSubjectResources,
              ],
            ].map(([to, label]) => (
              <Link
                key={to}
                to={to}
                className="rounded-full border border-campus-navy/15 bg-campus-white px-4 py-2 text-sm font-semibold text-campus-blue transition-colors hover:bg-campus-blue/5"
              >
                {label} →
              </Link>
            ))}
          </nav>

          <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="min-w-0">
              <div
                role="tablist"
                aria-label={copy.courses.workspaceTitle}
                className="flex flex-wrap gap-2"
              >
                {(['courses', 'exams', 'saved'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    role="tab"
                    aria-selected={tab === value}
                    onClick={() => setTab(value)}
                    className={
                      tab === value
                        ? 'rounded-full bg-campus-navy px-4 py-2 text-sm font-bold text-white'
                        : 'rounded-full border border-campus-navy/15 bg-campus-white px-4 py-2 text-sm font-semibold text-campus-navy/70 hover:bg-campus-navy/5'
                    }
                  >
                    {copy.courses.tabs[value]}
                  </button>
                ))}
              </div>

              {/* D1 — the download note was missing on this fourth
                  download surface; it now sits above the tab content
                  so it is visible on every tab. */}
              <p className="mt-4 text-xs text-campus-navy/45">
                {copy.resources.downloadNote}
              </p>

              {tab === 'courses' ? (
                <>
                  {sectionTypes.map(resourceSection)}

                  <CollapsibleSection
                    id="section-exams"
                    title={`${copy.courses.tabs.exams} · ${copy.courses.examsCount.replace('{count}', String(subjectExams.length + examResources.length))}`}
                  >
                    {subjectExams.length === 0 && examResources.length === 0 ? (
                      <p className="text-sm text-campus-navy/55">
                        {copy.courses.noExamsInSubject}
                      </p>
                    ) : (
                      <>
                        {subjectExams.length > 0 ? (
                          <ul className="space-y-3">
                            {subjectExams.map((exam) => (
                              <li
                                key={exam.id}
                                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-campus-navy/10 bg-campus-white p-4"
                              >
                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-campus-navy">
                                    {pick(exam.title, language)}
                                  </p>
                                  <p className="mt-0.5 text-xs text-campus-navy/55">
                                    {copy.exams.sessions[exam.session]} ·{' '}
                                    {exam.year} · {copy.exams.types[exam.type]}{' '}
                                    · {exam.pages} p. ·{' '}
                                    {copy.courses.correctionUnavailable}
                                  </p>
                                </div>
                                <Link
                                  to={`/modules/exams?subject=${subject.id}`}
                                  className={buttonStyles({
                                    variant: 'outline',
                                    size: 'sm',
                                  })}
                                >
                                  {copy.dashboards.viewAll}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                        {examResources.length > 0 ? (
                          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                            {examResources.map(resourceCard)}
                          </div>
                        ) : null}
                      </>
                    )}
                  </CollapsibleSection>

                  <CollapsibleSection
                    id="section-corrections"
                    title={`${copy.courses.correctionsSection} · ${copy.courses.resourcesCount.replace('{count}', String(correctionResources.length))}`}
                  >
                    <p
                      role="note"
                      className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900"
                    >
                      {copy.courses.correctionNotice}
                    </p>
                    {correctionResources.length > 0 ? (
                      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                        {correctionResources.map(resourceCard)}
                      </div>
                    ) : null}
                  </CollapsibleSection>

                  {otherResources.length > 0 ? (
                    <CollapsibleSection
                      id="section-other"
                      title={`${copy.resources.title} · ${copy.courses.resourcesCount.replace('{count}', String(otherResources.length))}`}
                    >
                      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                        {otherResources.map(resourceCard)}
                      </div>
                    </CollapsibleSection>
                  ) : null}

                  <CollapsibleSection
                    id="workspace-chapters"
                    title={`${copy.courses.chaptersSection} · ${copy.courses.chaptersCount.replace('{count}', String(subjectChapters.length))}`}
                  >
                    {subjectChapters.length === 0 ? (
                      <p className="text-sm text-campus-navy/55">
                        {copy.courses.noChaptersInSubject}
                      </p>
                    ) : (
                      <ol className="grid gap-3 md:grid-cols-2">
                        {subjectChapters.map((chapter) => {
                          const chapterProgress = chapterCompletion(
                            chapter.id,
                            decks.items,
                            cards.items,
                          )
                          return (
                            <li
                              key={chapter.id}
                              className="rounded-2xl border border-campus-navy/10 bg-campus-white p-4"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <span className="flex size-9 items-center justify-center rounded-xl bg-campus-navy/10 text-sm font-extrabold text-campus-navy">
                                  {chapter.order}
                                </span>
                                <span className="text-xs font-semibold text-campus-navy/50">
                                  {subjectName(chapter.subjectId)}
                                </span>
                              </div>
                              <p className="mt-3 text-sm font-bold text-campus-navy">
                                {pick(chapter.title, language)}
                              </p>
                              <p className="mt-1 text-sm leading-6 text-campus-navy/60">
                                {pick(chapter.description, language)}
                              </p>
                              {chapterProgress ? (
                                <div className="mt-3">
                                  <p className="text-xs font-semibold text-campus-navy/55">
                                    {copy.flashcards.progressLabel
                                      .replace(
                                        '{known}',
                                        String(chapterProgress.done),
                                      )
                                      .replace(
                                        '{total}',
                                        String(chapterProgress.total),
                                      )}
                                  </p>
                                  <div
                                    className="mt-1.5 h-2 overflow-hidden rounded-full bg-campus-navy/10"
                                    role="progressbar"
                                    aria-valuenow={chapterProgress.percent}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                  >
                                    <div
                                      className="h-full rounded-full bg-campus-teal transition-all"
                                      style={{
                                        width: `${chapterProgress.percent}%`,
                                      }}
                                    />
                                  </div>
                                </div>
                              ) : null}
                            </li>
                          )
                        })}
                      </ol>
                    )}
                  </CollapsibleSection>
                </>
              ) : null}

              {tab === 'exams' ? (
                <section aria-labelledby="workspace-exams" className="mt-8">
                  <h2
                    id="workspace-exams"
                    className="text-lg font-bold text-campus-navy"
                  >
                    {copy.courses.examsSection}
                  </h2>
                  {subjectExams.length === 0 && examResources.length === 0 ? (
                    <p className="mt-2 text-sm text-campus-navy/55">
                      {copy.courses.noExamsInSubject}
                    </p>
                  ) : (
                    <>
                      {subjectExams.length > 0 ? (
                        <ul className="mt-3 space-y-3">
                          {subjectExams.map((exam) => (
                            <li
                              key={exam.id}
                              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-campus-navy/10 bg-campus-white p-4"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-campus-navy">
                                  {pick(exam.title, language)}
                                </p>
                                <p className="mt-0.5 text-xs text-campus-navy/55">
                                  {copy.exams.sessions[exam.session]} ·{' '}
                                  {exam.year} · {copy.exams.types[exam.type]} ·{' '}
                                  {exam.pages} p.
                                  {chapterTitle(exam.chapterId)
                                    ? ` · ${copy.exams.fields.chapter} : ${chapterTitle(exam.chapterId)}`
                                    : ''}
                                  {exam.semester
                                    ? ` · ${copy.exams.fields.semester} S${exam.semester}`
                                    : ''}
                                  {' · '}
                                  {copy.courses.correctionUnavailable}
                                </p>
                              </div>
                              <Link
                                to={`/modules/exams?subject=${subject.id}`}
                                className={buttonStyles({
                                  variant: 'outline',
                                  size: 'sm',
                                })}
                              >
                                {copy.dashboards.viewAll}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      {examResources.length > 0 ? (
                        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                          {examResources.map(resourceCard)}
                        </div>
                      ) : null}
                    </>
                  )}
                </section>
              ) : null}

              {tab === 'saved' ? (
                <section aria-labelledby="workspace-favourites" className="mt-8">
                  <h2
                    id="workspace-favourites"
                    className="text-lg font-bold text-campus-navy"
                  >
                    {copy.courses.favouritesSection}
                  </h2>
                  {favouriteResources.length === 0 ? (
                    <p className="mt-2 text-sm text-campus-navy/55">
                      {copy.courses.noFavouritesInSubject}
                    </p>
                  ) : (
                    <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                      {favouriteResources.map(resourceCard)}
                    </div>
                  )}
                </section>
              ) : null}
            </div>

            <aside aria-labelledby="other-subjects-heading" className="min-w-0">
              <div className="lg:sticky lg:top-24">
                <h2
                  id="other-subjects-heading"
                  className="text-base font-bold text-campus-navy"
                >
                  {copy.courses.otherSubjects}
                </h2>
                <ul className="mt-3 space-y-3">
                  {otherSubjects.map((other) => {
                    const otherCompletion = subjectCompletion(
                      other.id,
                      tasks.items,
                      decks.items,
                      cards.items,
                    )
                    return (
                      <li key={other.id}>
                        <Link
                          to={`/cours/${other.id}`}
                          className="block rounded-2xl border border-campus-navy/10 bg-campus-white p-4 transition-colors hover:border-campus-blue/40"
                        >
                          <span className="flex items-start justify-between gap-2">
                            <span className="text-sm font-bold text-campus-navy">
                              {pick(other.name, language)}
                            </span>
                            <Badge tone="blue">{other.code}</Badge>
                          </span>
                          {otherCompletion ? (
                            <span className="mt-2.5 block">
                              <span className="text-xs font-semibold text-campus-navy/55">
                                {otherCompletion.percent} %
                              </span>
                              <span
                                className="mt-1.5 block h-2 overflow-hidden rounded-full bg-campus-navy/10"
                                role="progressbar"
                                aria-valuenow={otherCompletion.percent}
                                aria-valuemin={0}
                                aria-valuemax={100}
                              >
                                <span
                                  className="block h-full rounded-full bg-campus-teal"
                                  style={{
                                    width: `${otherCompletion.percent}%`,
                                  }}
                                />
                              </span>
                            </span>
                          ) : (
                            <span className="mt-2 block text-xs text-campus-navy/45">
                              {copy.courses.noCompletionData}
                            </span>
                          )}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </aside>
          </div>
        </>
      )}
    </DemoPage>
  )
}

export default function SubjectWorkspacePage() {
  const { language } = useDemoCopy()
  const copy = academicCopy[language]
  // Lot A cut-over: real mode serves Supabase data, never the demo store.
  if (isRealModule('resources')) {
    return (
      <RealPage title={copy.subjects.title} description={copy.subjects.description}>
        <RealSubjectWorkspace />
      </RealPage>
    )
  }
  return <DemoSubjectWorkspacePage />
}
