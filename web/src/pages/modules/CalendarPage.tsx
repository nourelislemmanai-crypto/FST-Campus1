import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import { SelectField, TextareaField } from '../../components/demo/Fields'
import { DemoPage } from '../../components/demo/DemoPage'
import { ConfirmDialog } from '../../components/demo/ConfirmDialog'
import { Modal } from '../../components/demo/Modal'
import { DemoError, DemoLoading } from '../../components/demo/States'
import { DemoFilterSelect } from '../../components/demo/DemoToolbar'
import {
  createId,
  formatDate,
  localTodayIso,
  pick,
} from '../../features/demo/utils'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { OFFICIAL_URLS } from '../../features/demo/officialLinks'
import {
  OfficialLink,
  OfficialSectionHeading,
} from '../../components/demo/OfficialLinks'
import {
  mergeCalendarItems,
  upcomingItems,
  type CalendarItem,
} from '../../features/demo/calendarUtils'
import type {
  CalendarEvent,
  CalendarEventKind,
  CalendarEventSource,
} from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../utils/cn'
import { isRealModule } from '../../features/connection/cutover'
import { productivityCopy } from '../../features/connection/productivityCopy'
import { RealCalendar } from '../../features/connection/RealProductivity'
import { RealPage } from '../../features/connection/RealPage'

type CalendarView = 'month' | 'week' | 'day'

function toIso(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

/** Monday of the week containing `date` (French week start). */
function startOfWeek(date: Date): Date {
  const day = (date.getDay() + 6) % 7
  return addDays(date, -day)
}

function monthCells(cursor: Date): Date[] {
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
  const start = startOfWeek(first)
  return Array.from({ length: 42 }, (_, index) => addDays(start, index))
}

const kindTone: Record<CalendarEventKind, 'blue' | 'teal' | 'accent' | 'navy'> = {
  exam: 'accent',
  deadline: 'navy',
  event: 'blue',
  session: 'teal',
}

interface EventDraft {
  titleFr: string
  titleAr: string
  descriptionFr: string
  descriptionAr: string
  date: string
  kind: CalendarEventKind
  location: string
}

const emptyDraft = (): EventDraft => ({
  titleFr: '',
  titleAr: '',
  descriptionFr: '',
  descriptionAr: '',
  date: localTodayIso(),
  kind: 'event',
  location: '',
})

function DemoCalendarPage() {
  const { language, copy } = useDemoCopy()
  const manualEvents = useDemoCollection('calendarEvents')
  const tasks = useDemoCollection('studyTasks')
  const clubEvents = useDemoCollection('events')

  const [view, setView] = useState<CalendarView>('month')
  const [cursor, setCursor] = useState<Date>(() => new Date())
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    localTodayIso(),
  )
  const [sourceFilter, setSourceFilter] = useState<'all' | CalendarEventSource>(
    'all',
  )
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<CalendarEvent | null>(null)
  const [draft, setDraft] = useState<EventDraft>(emptyDraft)
  const [formError, setFormError] = useState('')
  const [deleting, setDeleting] = useState<CalendarEvent | null>(null)
  const [saved, setSaved] = useState(false)

  usePageTitle(copy.calendar.title)

  const allItems = useMemo(
    () =>
      mergeCalendarItems(manualEvents.items, tasks.items, clubEvents.items),
    [manualEvents.items, tasks.items, clubEvents.items],
  )
  // Lot 6: source filter (manual demo events / derived task deadlines
  // / derived club events) applied to every view and to "upcoming".
  const items = useMemo(
    () =>
      sourceFilter === 'all'
        ? allItems
        : allItems.filter((item) => item.source === sourceFilter),
    [allItems, sourceFilter],
  )
  const byDate = useMemo(() => {
    const map = new Map<string, CalendarItem[]>()
    for (const item of items) {
      const list = map.get(item.date) ?? []
      list.push(item)
      map.set(item.date, list)
    }
    return map
  }, [items])

  const [today] = useState(() => localTodayIso())
  const upcoming = upcomingItems(items, today, 6)

  const weekdayShort = (date: Date) =>
    new Intl.DateTimeFormat(language === 'ar' ? 'ar-TN' : 'fr-FR', {
      weekday: 'short',
    }).format(date)

  const monthLabel = new Intl.DateTimeFormat(
    language === 'ar' ? 'ar-TN' : 'fr-FR',
    { month: 'long', year: 'numeric' },
  ).format(cursor)

  const shift = (direction: 1 | -1) => {
    const next =
      view === 'month'
        ? new Date(cursor.getFullYear(), cursor.getMonth() + direction, 1)
        : addDays(cursor, (view === 'week' ? 7 : 1) * direction)
    setCursor(next)
    // Lot 6 fix: the day view lists `selectedDate`; shifting in day
    // view must move it too (previously the header date moved but the
    // listed events stayed on the old day).
    if (view === 'day') setSelectedDate(toIso(next))
  }

  const goToday = () => {
    const now = new Date()
    setCursor(now)
    setSelectedDate(toIso(now))
  }

  const openCreate = (date?: string) => {
    setEditing(null)
    setDraft({ ...emptyDraft(), date: date ?? toIso(new Date()) })
    setFormError('')
    setEditorOpen(true)
  }

  const openEdit = (item: CalendarEvent) => {
    setEditing(item)
    setDraft({
      titleFr: item.title.fr,
      titleAr: item.title.ar,
      descriptionFr: item.description.fr,
      descriptionAr: item.description.ar,
      date: item.date,
      kind: item.kind,
      location: item.location ?? '',
    })
    setFormError('')
    setEditorOpen(true)
  }

  const handleSave = async () => {
    if (!draft.titleFr.trim() || !draft.titleAr.trim() || !draft.date) {
      setFormError(copy.common.required)
      return
    }
    const payload = {
      title: { fr: draft.titleFr.trim(), ar: draft.titleAr.trim() },
      description: {
        fr: draft.descriptionFr.trim(),
        ar: draft.descriptionAr.trim(),
      },
      date: draft.date,
      kind: draft.kind,
      source: 'manual' as const,
      location: draft.location.trim() || undefined,
    }
    if (editing) await manualEvents.update(editing.id, payload)
    else await manualEvents.create({ id: createId('cal'), ...payload })
    setEditorOpen(false)
    setSaved(true)
  }

  const findManual = (item: CalendarItem): CalendarEvent | undefined =>
    item.source === 'manual'
      ? manualEvents.items.find((entry) => entry.id === item.id)
      : undefined

  const loading =
    manualEvents.loading || tasks.loading || clubEvents.loading
  const error = manualEvents.error || tasks.error || clubEvents.error
  const reload = () => {
    manualEvents.reload()
    tasks.reload()
    clubEvents.reload()
  }

  const cells = view === 'month' ? monthCells(cursor) : []
  const weekDays =
    view === 'week'
      ? Array.from({ length: 7 }, (_, index) =>
          addDays(startOfWeek(cursor), index),
        )
      : []
  const dayItems = byDate.get(selectedDate) ?? []

  const renderItem = (item: CalendarItem, showDate = false) => {
    const manual = findManual(item)
    return (
      <li
        key={item.id}
        className="rounded-xl border border-campus-navy/10 bg-campus-white p-3.5"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={kindTone[item.kind]}>{copy.calendar.kinds[item.kind]}</Badge>
          <span className="text-xs font-semibold text-campus-navy/50">
            {copy.calendar.sources[item.source]}
          </span>
          {showDate ? (
            <span className="text-xs font-semibold text-campus-navy/50">
              {formatDate(item.date, language)}
            </span>
          ) : null}
        </div>
        <p className="mt-2 text-sm font-bold text-campus-navy">
          {pick(item.title, language)}
        </p>
        {pick(item.description, language) ? (
          <p className="mt-1 text-sm leading-6 text-campus-navy/60">
            {pick(item.description, language)}
          </p>
        ) : null}
        {item.kind === 'exam' ? (
          <p className="mt-2 text-xs font-semibold text-amber-700">
            {copy.calendar.examDemoNote}
          </p>
        ) : null}
        {item.location ? (
          <p className="mt-1 text-xs text-campus-navy/50">{item.location}</p>
        ) : null}
        {manual ? (
          <div className="mt-3 flex gap-1 border-t border-campus-navy/10 pt-2.5">
            <Button variant="ghost" size="sm" onClick={() => openEdit(manual)}>
              {copy.common.edit}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-red-600 hover:bg-red-50"
              onClick={() => setDeleting(manual)}
            >
              {copy.common.delete}
            </Button>
          </div>
        ) : (
          <div className="mt-3 border-t border-campus-navy/10 pt-2.5">
            <p className="text-xs leading-5 text-campus-navy/55">
              {copy.calendar.derivedNote}
            </p>
            <Link
              to={
                item.source === 'task'
                  ? '/modules/planner'
                  : '/modules/clubs'
              }
              className="mt-1 inline-block text-xs font-bold text-campus-blue hover:text-campus-navy"
            >
              {item.source === 'task'
                ? copy.calendar.openPlanner
                : copy.calendar.openClubs}{' '}
              →
            </Link>
          </div>
        )}
      </li>
    )
  }

  return (
    <DemoPage
      title={copy.calendar.title}
      description={copy.calendar.description}
      actions={<Button onClick={() => openCreate()}>{copy.calendar.add}</Button>}
    >
      <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
        {copy.calendar.demoNote}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="flex rounded-full border border-campus-navy/15 bg-campus-white p-1">
          {(['month', 'week', 'day'] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setView(value)}
              aria-pressed={view === value}
              className={
                view === value
                  ? 'rounded-full bg-campus-navy px-3.5 py-1.5 text-xs font-bold text-white'
                  : 'rounded-full px-3.5 py-1.5 text-xs font-semibold text-campus-navy/70 hover:bg-campus-navy/5'
              }
            >
              {copy.calendar.views[value]}
            </button>
          ))}
        </div>
        <DemoFilterSelect
          label={copy.calendar.sourceFilterLabel}
          value={sourceFilter}
          onChange={(value) =>
            setSourceFilter(value as 'all' | CalendarEventSource)
          }
          options={[
            {
              value: 'all',
              label: `${copy.calendar.sourceFilterLabel} — ${copy.common.all}`,
            },
            { value: 'manual', label: copy.calendar.sources.manual },
            { value: 'task', label: copy.calendar.sources.task },
            { value: 'event', label: copy.calendar.sources.event },
          ]}
        />
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => shift(-1)}>
            ← {copy.calendar.previous}
          </Button>
          <span className="min-w-32 text-center text-sm font-bold capitalize text-campus-navy">
            {view === 'month'
              ? monthLabel
              : formatDate(toIso(cursor), language, {
                  dateStyle: 'full',
                })}
          </span>
          <Button variant="outline" size="sm" onClick={() => shift(1)}>
            {copy.calendar.next} →
          </Button>
          <Button variant="ghost" size="sm" onClick={goToday}>
            {copy.calendar.today}
          </Button>
        </div>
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
        ) : view === 'month' ? (
          <div>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold uppercase text-campus-navy/45">
              {Array.from({ length: 7 }, (_, index) => (
                <span key={index} className="py-1">
                  {weekdayShort(addDays(startOfWeek(new Date()), index))}
                </span>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {cells.map((date) => {
                const iso = toIso(date)
                const dayList = byDate.get(iso) ?? []
                const inMonth = date.getMonth() === cursor.getMonth()
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => {
                      setSelectedDate(iso)
                      setView('day')
                    }}
                    className={cn(
                      'min-h-20 min-w-0 rounded-xl border p-1.5 text-start align-top',
                      iso === today
                        ? 'border-campus-blue bg-campus-blue/5'
                        : 'border-campus-navy/10 bg-campus-white',
                      !inMonth && 'opacity-45',
                    )}
                  >
                    <span className="block text-xs font-bold text-campus-navy">
                      {date.getDate()}
                    </span>
                    <span className="mt-1 hidden flex-col gap-1 sm:flex">
                      {dayList.slice(0, 2).map((item) => (
                        <span
                          key={item.id}
                          className="truncate rounded-md bg-campus-navy/5 px-1.5 py-0.5 text-[10px] font-semibold text-campus-navy/70"
                        >
                          {pick(item.title, language)}
                        </span>
                      ))}
                      {dayList.length > 2 ? (
                        <span className="text-[10px] font-semibold text-campus-navy/45">
                          +{dayList.length - 2}
                        </span>
                      ) : null}
                    </span>
                    {dayList.length > 0 ? (
                      <span className="mt-1 flex gap-1 sm:hidden">
                        {dayList.slice(0, 3).map((item) => (
                          <span
                            key={item.id}
                            className="size-1.5 rounded-full bg-campus-teal"
                          />
                        ))}
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          </div>
        ) : view === 'week' ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-7">
            {weekDays.map((date) => {
              const iso = toIso(date)
              const dayList = byDate.get(iso) ?? []
              return (
                <Card
                  key={iso}
                  className={cn(
                    'min-w-0 p-3',
                    iso === today && 'border-campus-blue',
                  )}
                >
                  <p className="text-xs font-bold uppercase text-campus-navy/50">
                    {weekdayShort(date)}
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-campus-navy">
                    {date.getDate()}
                  </p>
                  {dayList.length === 0 ? (
                    <p className="mt-2 text-xs text-campus-navy/45">
                      {copy.calendar.noEventsDay}
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {dayList.map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDate(iso)
                              setCursor(date)
                              setView('day')
                            }}
                            className="w-full rounded-lg bg-campus-surface px-2 py-1.5 text-start text-xs font-semibold leading-5 text-campus-navy hover:bg-campus-blue/5"
                          >
                            {pick(item.title, language)}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              )
            })}
          </div>
        ) : (
          <div>
            <h2 className="text-base font-bold text-campus-navy">
              {formatDate(selectedDate, language, { dateStyle: 'full' })}
            </h2>
            {dayItems.length === 0 ? (
              <p className="mt-3 text-sm text-campus-navy/55">
                {copy.calendar.noEventsDay}
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {dayItems.map((item) => renderItem(item))}
              </ul>
            )}
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => openCreate(selectedDate)}
            >
              {copy.calendar.add}
            </Button>
          </div>
        )}
      </div>

      <section aria-labelledby="upcoming-heading" className="mt-10">
        <h2
          id="upcoming-heading"
          className="text-xl font-bold tracking-tight text-campus-navy rtl:tracking-normal"
        >
          {copy.calendar.upcomingTitle}
        </h2>
        {upcoming.length === 0 ? (
          <p className="mt-3 text-sm text-campus-navy/55">
            {copy.calendar.noEvents}
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {upcoming.map((item) => renderItem(item, true))}
          </ul>
        )}
      </section>

      <section aria-labelledby="official-events-heading" className="mt-10">
        <OfficialSectionHeading
          id="official-events-heading"
          title={copy.calendar.officialEventsTitle}
          note={copy.calendar.officialEventsNote}
        />
        <Card className="mt-4 p-5">
          <ul className="space-y-2.5">
            <OfficialLink
              url={OFFICIAL_URLS.events}
              label={copy.official.links.events}
              source={copy.official.sourceUnivK}
            />
            <OfficialLink
              url={OFFICIAL_URLS.news}
              label={copy.official.links.news}
              source={copy.official.sourceUnivK}
            />
          </ul>
        </Card>
      </section>

      <Modal
        open={editorOpen}
        title={editing ? copy.calendar.edit : copy.calendar.add}
        description={copy.common.demoActionNote}
        onClose={() => setEditorOpen(false)}
        closeLabel={copy.common.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditorOpen(false)}>
              {copy.common.cancel}
            </Button>
            <Button type="submit" form="calendar-form">
              {copy.common.save}
            </Button>
          </>
        }
      >
        <form
          id="calendar-form"
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void handleSave()
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={copy.announcements.fields.titleFr}
              value={draft.titleFr}
              onChange={(event) =>
                setDraft((current) => ({ ...current, titleFr: event.target.value }))
              }
              required
            />
            <FormField
              label={copy.announcements.fields.titleAr}
              value={draft.titleAr}
              dir="rtl"
              onChange={(event) =>
                setDraft((current) => ({ ...current, titleAr: event.target.value }))
              }
              required
            />
          </div>
          <TextareaField
            label={copy.announcements.fields.bodyFr}
            value={draft.descriptionFr}
            rows={3}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                descriptionFr: event.target.value,
              }))
            }
          />
          <TextareaField
            label={copy.announcements.fields.bodyAr}
            value={draft.descriptionAr}
            rows={3}
            dir="rtl"
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                descriptionAr: event.target.value,
              }))
            }
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              label={copy.calendar.fields.date}
              type="date"
              value={draft.date}
              onChange={(event) =>
                setDraft((current) => ({ ...current, date: event.target.value }))
              }
              required
            />
            <SelectField
              label={copy.calendar.fields.kind}
              value={draft.kind}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  kind: event.target.value as CalendarEventKind,
                }))
              }
              options={Object.entries(copy.calendar.kinds).map(
                ([value, label]) => ({ value, label }),
              )}
            />
            <FormField
              label={copy.calendar.fields.location}
              value={draft.location}
              onChange={(event) =>
                setDraft((current) => ({ ...current, location: event.target.value }))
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
          void manualEvents.remove(deleting.id)
          setDeleting(null)
        }}
      />
    </DemoPage>
  )
}

export default function CalendarPage() {
  const { language } = useDemoCopy()
  const copy = productivityCopy[language]
  // Lot F cut-over: real mode serves owner-only Supabase productivity
  // (SQL 16), never the demo store. Demo Mode keeps the labelled
  // local demo unchanged.
  if (isRealModule('productivity')) {
    return (
      <RealPage title={copy.calendarTitle} description={copy.calendarDescription}>
        <RealCalendar />
      </RealPage>
    )
  }
  return <DemoCalendarPage />
}
