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
import { cn } from '../../utils/cn'
import { HeartIcon } from '../../components/ui/icons'
import { createId, formatDate, pick } from '../../features/demo/utils'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useFavourites } from '../../features/demo/useFavourites'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { OFFICIAL_URLS } from '../../features/demo/officialLinks'
import {
  OfficialLink,
  OfficialSectionHeading,
} from '../../components/demo/OfficialLinks'
import type { CampusEvent, Club, ClubCategory } from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'
import { isRealModule } from '../../features/connection/cutover'
import { campusLifeCopy } from '../../features/connection/campusLifeCopy'
import { RealClubs } from '../../features/connection/RealCampusLife'
import { RealPage } from '../../features/connection/RealPage'

type ClubsTab = 'clubs' | 'events'

interface ClubDraft {
  nameFr: string
  nameAr: string
  descriptionFr: string
  descriptionAr: string
  category: ClubCategory
  members: string
  meeting: string
}

interface EventDraft {
  titleFr: string
  titleAr: string
  descriptionFr: string
  descriptionAr: string
  clubId: string
  date: string
  location: string
  seats: string
}

const emptyClub = (): ClubDraft => ({
  nameFr: '',
  nameAr: '',
  descriptionFr: '',
  descriptionAr: '',
  category: 'tech',
  members: '0',
  meeting: '',
})

const emptyEvent = (): EventDraft => ({
  titleFr: '',
  titleAr: '',
  descriptionFr: '',
  descriptionAr: '',
  clubId: '',
  date: new Date().toISOString().slice(0, 10),
  location: '',
  seats: '20',
})

function DemoClubsPage() {
  const { language, copy } = useDemoCopy()
  const clubs = useDemoCollection('clubs')
  const events = useDemoCollection('events')
  const favourites = useFavourites()

  const [tab, setTab] = useState<ClubsTab>('clubs')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [clubEditorOpen, setClubEditorOpen] = useState(false)
  const [editingClub, setEditingClub] = useState<Club | null>(null)
  const [clubDraft, setClubDraft] = useState<ClubDraft>(emptyClub)
  const [eventEditorOpen, setEventEditorOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<CampusEvent | null>(null)
  const [eventDraft, setEventDraft] = useState<EventDraft>(emptyEvent)
  const [formError, setFormError] = useState('')
  const [saved, setSaved] = useState(false)
  const [deletingClub, setDeletingClub] = useState<Club | null>(null)
  const [deletingEvent, setDeletingEvent] = useState<CampusEvent | null>(null)

  usePageTitle(copy.clubs.title)

  const clubName = (id: string) => {
    const item = clubs.items.find((entry) => entry.id === id)
    return item ? pick(item.name, language) : copy.common.notSpecified
  }

  const query = search.trim().toLowerCase()
  const filteredClubs = clubs.items.filter((item) => {
    if (category !== 'all' && item.category !== category) return false
    if (!query) return true
    return [item.name.fr, item.name.ar, item.description.fr, item.description.ar]
      .join(' ')
      .toLowerCase()
      .includes(query)
  })

  const filteredEvents = events.items
    .filter((item) => {
      if (!query) return true
      return [
        item.title.fr,
        item.title.ar,
        item.description.fr,
        item.description.ar,
        item.location,
        clubName(item.clubId),
      ]
        .join(' ')
        .toLowerCase()
        .includes(query)
    })
    .sort((left, right) => left.date.localeCompare(right.date))

  const openCreate = () => {
    setFormError('')
    if (tab === 'clubs') {
      setEditingClub(null)
      setClubDraft(emptyClub())
      setClubEditorOpen(true)
    } else {
      setEditingEvent(null)
      setEventDraft({
        ...emptyEvent(),
        clubId: clubs.items[0]?.id ?? '',
      })
      setEventEditorOpen(true)
    }
  }

  const openEditClub = (item: Club) => {
    setEditingClub(item)
    setClubDraft({
      nameFr: item.name.fr,
      nameAr: item.name.ar,
      descriptionFr: item.description.fr,
      descriptionAr: item.description.ar,
      category: item.category,
      members: String(item.members),
      meeting: item.meeting,
    })
    setFormError('')
    setClubEditorOpen(true)
  }

  const openEditEvent = (item: CampusEvent) => {
    setEditingEvent(item)
    setEventDraft({
      titleFr: item.title.fr,
      titleAr: item.title.ar,
      descriptionFr: item.description.fr,
      descriptionAr: item.description.ar,
      clubId: item.clubId,
      date: item.date,
      location: item.location,
      seats: String(item.seats),
    })
    setFormError('')
    setEventEditorOpen(true)
  }

  const saveClub = async () => {
    if (
      !clubDraft.nameFr.trim() ||
      !clubDraft.nameAr.trim() ||
      !clubDraft.descriptionFr.trim() ||
      !clubDraft.descriptionAr.trim()
    ) {
      setFormError(copy.common.required)
      return
    }
    const payload = {
      name: { fr: clubDraft.nameFr.trim(), ar: clubDraft.nameAr.trim() },
      description: {
        fr: clubDraft.descriptionFr.trim(),
        ar: clubDraft.descriptionAr.trim(),
      },
      category: clubDraft.category,
      members: Number(clubDraft.members) || 0,
      meeting: clubDraft.meeting.trim() || copy.common.notSpecified,
    }
    if (editingClub) await clubs.update(editingClub.id, payload)
    else
      await clubs.create({
        id: createId('club'),
        ...payload,
        joined: false,
      })
    setClubEditorOpen(false)
    setSaved(true)
  }

  const saveEvent = async () => {
    if (
      !eventDraft.titleFr.trim() ||
      !eventDraft.titleAr.trim() ||
      !eventDraft.descriptionFr.trim() ||
      !eventDraft.descriptionAr.trim() ||
      !eventDraft.clubId
    ) {
      setFormError(copy.common.required)
      return
    }
    const payload = {
      title: { fr: eventDraft.titleFr.trim(), ar: eventDraft.titleAr.trim() },
      description: {
        fr: eventDraft.descriptionFr.trim(),
        ar: eventDraft.descriptionAr.trim(),
      },
      clubId: eventDraft.clubId,
      date: eventDraft.date,
      location: eventDraft.location.trim() || copy.common.notSpecified,
      seats: Number(eventDraft.seats) || 0,
    }
    if (editingEvent) await events.update(editingEvent.id, payload)
    else
      await events.create({
        id: createId('event'),
        ...payload,
        registered: false,
      })
    setEventEditorOpen(false)
    setSaved(true)
  }

  const toggleJoin = (item: Club) => {
    void clubs.update(item.id, {
      joined: !item.joined,
      members: Math.max(0, item.members + (item.joined ? -1 : 1)),
    })
    setSaved(true)
  }

  const toggleRegister = (item: CampusEvent) => {
    void events.update(item.id, { registered: !item.registered })
    setSaved(true)
  }

  const loading = clubs.loading || events.loading || favourites.loading
  const error = clubs.error || events.error || favourites.error
  const reload = () => {
    clubs.reload()
    events.reload()
    favourites.reload()
  }

  return (
    <DemoPage
      title={copy.clubs.title}
      description={copy.clubs.description}
      actions={<Button onClick={openCreate}>{tab === 'clubs' ? copy.clubs.addClub : copy.clubs.addEvent}</Button>}
    >
      <div
        role="tablist"
        aria-label={copy.clubs.title}
        className="flex gap-2"
      >
        {(['clubs', 'events'] as ClubsTab[]).map((entry) => (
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
              'rounded-xl px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue',
              tab === entry
                ? 'bg-campus-navy text-white'
                : 'border border-campus-navy/10 bg-campus-white text-campus-navy/70 hover:bg-campus-navy/5',
            )}
          >
            {copy.clubs.tabs[entry]}
            <span className="ms-1.5 text-xs opacity-60">
              {entry === 'clubs' ? clubs.items.length : events.items.length}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-4">
        <DemoToolbar
          search={search}
          onSearchChange={setSearch}
          placeholder={copy.clubs.searchPlaceholder}
          resultCount={tab === 'clubs' ? filteredClubs.length : filteredEvents.length}
        >
          {tab === 'clubs' ? (
            <DemoFilterSelect
              label={copy.common.category}
              value={category}
              onChange={setCategory}
              options={[
                { value: 'all', label: `${copy.common.category} — ${copy.common.all}` },
                ...Object.entries(copy.clubs.categories).map(([value, label]) => ({
                  value,
                  label,
                })),
              ]}
            />
          ) : null}
        </DemoToolbar>
      </div>

      {saved ? (
        <p
          role="status"
          className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
        >
          {copy.common.saved}
        </p>
      ) : null}

      <section aria-labelledby="official-clubs-heading" className="mt-6">
        <OfficialSectionHeading
          id="official-clubs-heading"
          title={copy.clubs.officialClubsTitle}
          note={copy.clubs.officialClubsNote}
        />
        <Card className="mt-4 p-5">
          <ul className="space-y-2.5">
            <OfficialLink
              url={OFFICIAL_URLS.clubs}
              label={copy.official.links.clubs}
              source={copy.official.sourceUnivK}
            />
          </ul>
        </Card>
      </section>

      <div className="mt-6">
        {loading ? (
          <DemoLoading />
        ) : error ? (
          <DemoError onRetry={reload} />
        ) : tab === 'clubs' && filteredClubs.length === 0 ? (
          <DemoEmpty
            title={copy.clubs.emptyTitle}
            description={copy.clubs.emptyText}
          />
        ) : tab === 'events' && filteredEvents.length === 0 ? (
          <DemoEmpty
            title={copy.clubs.emptyTitle}
            description={copy.clubs.emptyText}
          />
        ) : tab === 'clubs' ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredClubs.map((item) => (
              <Card key={item.id} className="flex flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <Badge tone="blue">{copy.clubs.categories[item.category]}</Badge>
                  {item.joined ? (
                    <Badge tone="teal">{copy.clubs.fields.joined}</Badge>
                  ) : null}
                </div>
                <h2 className="mt-3 text-lg font-bold text-campus-navy">
                  {pick(item.name, language)}
                </h2>
                <p className="mt-2 flex-1 text-sm leading-6 text-campus-navy/60">
                  {pick(item.description, language)}
                </p>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <dt className="text-campus-navy/40">
                      {copy.clubs.fields.members}
                    </dt>
                    <dd className="mt-0.5 font-semibold text-campus-navy/70">
                      {item.members}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-campus-navy/40">
                      {copy.clubs.fields.meeting}
                    </dt>
                    <dd className="mt-0.5 font-semibold text-campus-navy/70">
                      {item.meeting}
                    </dd>
                  </div>
                </dl>
                <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-campus-navy/10 pt-3">
                  <Button
                    variant={item.joined ? 'outline' : 'secondary'}
                    size="sm"
                    onClick={() => toggleJoin(item)}
                  >
                    {item.joined
                      ? copy.clubs.fields.leave
                      : copy.clubs.fields.join}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-pressed={favourites.isFavourite('club', item.id)}
                    aria-label={
                      favourites.isFavourite('club', item.id)
                        ? copy.favourites.removeFavourite
                        : copy.favourites.addFavourite
                    }
                    onClick={() => void favourites.toggle('club', item.id)}
                  >
                    <HeartIcon
                      className={
                        favourites.isFavourite('club', item.id)
                          ? 'size-4 fill-red-500 text-red-500'
                          : 'size-4'
                      }
                    />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ms-auto"
                    onClick={() => openEditClub(item)}
                  >
                    {copy.common.edit}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => setDeletingClub(item)}
                  >
                    {copy.common.delete}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredEvents.map((item) => (
              <Card key={item.id} className="flex flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <Badge tone="accent">{formatDate(item.date, language)}</Badge>
                  {item.registered ? (
                    <Badge tone="teal">{copy.clubs.fields.registered}</Badge>
                  ) : null}
                </div>
                <h2 className="mt-3 text-lg font-bold text-campus-navy">
                  {pick(item.title, language)}
                </h2>
                <p className="mt-1 text-sm font-semibold text-campus-blue">
                  {clubName(item.clubId)}
                </p>
                <p className="mt-2 flex-1 text-sm leading-6 text-campus-navy/60">
                  {pick(item.description, language)}
                </p>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <dt className="text-campus-navy/40">
                      {copy.internships.fields.location}
                    </dt>
                    <dd className="mt-0.5 font-semibold text-campus-navy/70">
                      {item.location}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-campus-navy/40">
                      {copy.clubs.fields.seats}
                    </dt>
                    <dd className="mt-0.5 font-semibold text-campus-navy/70">
                      {item.seats}
                    </dd>
                  </div>
                </dl>
                <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-campus-navy/10 pt-3">
                  <Button
                    variant={item.registered ? 'outline' : 'secondary'}
                    size="sm"
                    onClick={() => toggleRegister(item)}
                  >
                    {item.registered
                      ? copy.clubs.fields.registered
                      : copy.clubs.fields.register}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-pressed={favourites.isFavourite('event', item.id)}
                    aria-label={
                      favourites.isFavourite('event', item.id)
                        ? copy.favourites.removeFavourite
                        : copy.favourites.addFavourite
                    }
                    onClick={() => void favourites.toggle('event', item.id)}
                  >
                    <HeartIcon
                      className={
                        favourites.isFavourite('event', item.id)
                          ? 'size-4 fill-red-500 text-red-500'
                          : 'size-4'
                      }
                    />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ms-auto"
                    onClick={() => openEditEvent(item)}
                  >
                    {copy.common.edit}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => setDeletingEvent(item)}
                  >
                    {copy.common.delete}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={clubEditorOpen}
        title={editingClub ? copy.clubs.editClub : copy.clubs.addClub}
        description={copy.common.demoActionNote}
        onClose={() => setClubEditorOpen(false)}
        closeLabel={copy.common.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setClubEditorOpen(false)}>
              {copy.common.cancel}
            </Button>
            <Button type="submit" form="club-form">
              {copy.common.save}
            </Button>
          </>
        }
      >
        <form
          id="club-form"
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void saveClub()
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={copy.announcements.fields.titleFr}
              value={clubDraft.nameFr}
              onChange={(event) =>
                setClubDraft((current) => ({
                  ...current,
                  nameFr: event.target.value,
                }))
              }
              required
            />
            <FormField
              label={copy.announcements.fields.titleAr}
              value={clubDraft.nameAr}
              dir="rtl"
              onChange={(event) =>
                setClubDraft((current) => ({
                  ...current,
                  nameAr: event.target.value,
                }))
              }
              required
            />
          </div>
          <TextareaField
            label={copy.announcements.fields.bodyFr}
            value={clubDraft.descriptionFr}
            rows={3}
            onChange={(event) =>
              setClubDraft((current) => ({
                ...current,
                descriptionFr: event.target.value,
              }))
            }
            required
          />
          <TextareaField
            label={copy.announcements.fields.bodyAr}
            value={clubDraft.descriptionAr}
            rows={3}
            dir="rtl"
            onChange={(event) =>
              setClubDraft((current) => ({
                ...current,
                descriptionAr: event.target.value,
              }))
            }
            required
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <SelectField
              label={copy.common.category}
              value={clubDraft.category}
              onChange={(event) =>
                setClubDraft((current) => ({
                  ...current,
                  category: event.target.value as ClubCategory,
                }))
              }
              options={Object.entries(copy.clubs.categories).map(
                ([value, label]) => ({ value, label }),
              )}
            />
            <FormField
              label={copy.clubs.fields.members}
              type="number"
              min={0}
              value={clubDraft.members}
              onChange={(event) =>
                setClubDraft((current) => ({
                  ...current,
                  members: event.target.value,
                }))
              }
            />
            <FormField
              label={copy.clubs.fields.meeting}
              value={clubDraft.meeting}
              onChange={(event) =>
                setClubDraft((current) => ({
                  ...current,
                  meeting: event.target.value,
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

      <Modal
        open={eventEditorOpen}
        title={editingEvent ? copy.clubs.editEvent : copy.clubs.addEvent}
        description={copy.common.demoActionNote}
        onClose={() => setEventEditorOpen(false)}
        closeLabel={copy.common.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEventEditorOpen(false)}>
              {copy.common.cancel}
            </Button>
            <Button type="submit" form="event-form">
              {copy.common.save}
            </Button>
          </>
        }
      >
        <form
          id="event-form"
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void saveEvent()
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={copy.announcements.fields.titleFr}
              value={eventDraft.titleFr}
              onChange={(event) =>
                setEventDraft((current) => ({
                  ...current,
                  titleFr: event.target.value,
                }))
              }
              required
            />
            <FormField
              label={copy.announcements.fields.titleAr}
              value={eventDraft.titleAr}
              dir="rtl"
              onChange={(event) =>
                setEventDraft((current) => ({
                  ...current,
                  titleAr: event.target.value,
                }))
              }
              required
            />
          </div>
          <TextareaField
            label={copy.announcements.fields.bodyFr}
            value={eventDraft.descriptionFr}
            rows={3}
            onChange={(event) =>
              setEventDraft((current) => ({
                ...current,
                descriptionFr: event.target.value,
              }))
            }
            required
          />
          <TextareaField
            label={copy.announcements.fields.bodyAr}
            value={eventDraft.descriptionAr}
            rows={3}
            dir="rtl"
            onChange={(event) =>
              setEventDraft((current) => ({
                ...current,
                descriptionAr: event.target.value,
              }))
            }
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label={copy.clubs.fields.club}
              value={eventDraft.clubId}
              onChange={(event) =>
                setEventDraft((current) => ({
                  ...current,
                  clubId: event.target.value,
                }))
              }
              options={clubs.items.map((item) => ({
                value: item.id,
                label: pick(item.name, language),
              }))}
            />
            <FormField
              label={copy.common.date}
              type="date"
              value={eventDraft.date}
              onChange={(event) =>
                setEventDraft((current) => ({
                  ...current,
                  date: event.target.value,
                }))
              }
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={copy.internships.fields.location}
              value={eventDraft.location}
              onChange={(event) =>
                setEventDraft((current) => ({
                  ...current,
                  location: event.target.value,
                }))
              }
            />
            <FormField
              label={copy.clubs.fields.seats}
              type="number"
              min={0}
              value={eventDraft.seats}
              onChange={(event) =>
                setEventDraft((current) => ({
                  ...current,
                  seats: event.target.value,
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
        open={Boolean(deletingClub)}
        title={copy.common.delete}
        description={copy.common.demoActionNote}
        onCancel={() => setDeletingClub(null)}
        onConfirm={() => {
          if (!deletingClub) return
          void clubs.remove(deletingClub.id)
          // LOT1-NEW-02 — deleting a favourited club also removes its
          // favourites entry, otherwise it survives as an orphan in the
          // `favourites` collection (same motif as D14-10 for posts).
          void favourites.removeByItem('club', deletingClub.id)
          setDeletingClub(null)
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingEvent)}
        title={copy.common.delete}
        description={copy.common.demoActionNote}
        onCancel={() => setDeletingEvent(null)}
        onConfirm={() => {
          if (!deletingEvent) return
          void events.remove(deletingEvent.id)
          // LOT1-NEW-02 — deleting a favourited club event also removes its
          // favourites entry, otherwise it survives as an orphan in the
          // `favourites` collection (same motif as D14-10 for posts).
          void favourites.removeByItem('event', deletingEvent.id)
          setDeletingEvent(null)
        }}
      />
    </DemoPage>
  )
}

export default function ClubsPage() {
  const { language } = useDemoCopy()
  const copy = campusLifeCopy[language]
  // Lot G cut-over: real mode serves Supabase campus life (SQL 17),
  // never the demo store. Demo Mode keeps the labelled local demo.
  if (isRealModule('clubs')) {
    return (
      <RealPage title={copy.clubsTitle} description={copy.clubsDescription}>
        <RealClubs />
      </RealPage>
    )
  }
  return <DemoClubsPage />
}
