import { useMemo, useState } from 'react'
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
import { MapPinIcon } from '../../components/ui/icons'
import { cn } from '../../utils/cn'
import { createId, pick } from '../../features/demo/utils'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import type { MapLocation, MapLocationType } from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'
import { isRealModule } from '../../features/connection/cutover'
import { campusLifeCopy } from '../../features/connection/campusLifeCopy'
import { RealCampusMap } from '../../features/connection/RealCampusLife'
import { RealPage } from '../../features/connection/RealPage'

interface MapDraft {
  nameFr: string
  nameAr: string
  descriptionFr: string
  descriptionAr: string
  type: MapLocationType
  building: string
  floor: string
  x: string
  y: string
}

const emptyDraft: MapDraft = {
  nameFr: '',
  nameAr: '',
  descriptionFr: '',
  descriptionAr: '',
  type: 'building',
  building: '',
  floor: '',
  x: '50',
  y: '50',
}

const typeTone: Record<MapLocationType, 'blue' | 'teal' | 'accent' | 'navy'> = {
  building: 'blue',
  service: 'teal',
  room: 'accent',
  landmark: 'navy',
}

const markerTone: Record<MapLocationType, string> = {
  building: 'bg-campus-blue',
  service: 'bg-campus-teal',
  room: 'bg-campus-accent',
  landmark: 'bg-campus-navy',
}

function DemoCampusMapPage() {
  const { language, copy } = useDemoCopy()
  const collection = useDemoCollection('mapLocations')
  const [search, setSearch] = useState('')
  const [type, setType] = useState('all')
  const [selectedId, setSelectedId] = useState('')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<MapLocation | null>(null)
  const [draft, setDraft] = useState<MapDraft>(emptyDraft)
  const [formError, setFormError] = useState('')
  const [deleting, setDeleting] = useState<MapLocation | null>(null)
  const [saved, setSaved] = useState(false)

  usePageTitle(copy.map.title)

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return collection.items.filter((item) => {
      if (type !== 'all' && item.type !== type) return false
      if (!query) return true
      return [
        item.name.fr,
        item.name.ar,
        item.description.fr,
        item.description.ar,
        item.building,
        item.floor,
      ]
        .join(' ')
        .toLowerCase()
        .includes(query)
    })
  }, [collection.items, search, type])

  const active =
    filtered.find((item) => item.id === selectedId) ?? filtered[0] ?? null

  const openCreate = () => {
    setEditing(null)
    setDraft(emptyDraft)
    setFormError('')
    setEditorOpen(true)
  }

  const openEdit = (item: MapLocation) => {
    setEditing(item)
    setDraft({
      nameFr: item.name.fr,
      nameAr: item.name.ar,
      descriptionFr: item.description.fr,
      descriptionAr: item.description.ar,
      type: item.type,
      building: item.building,
      floor: item.floor,
      x: String(item.x),
      y: String(item.y),
    })
    setFormError('')
    setEditorOpen(true)
  }

  const handleSave = async () => {
    if (
      !draft.nameFr.trim() ||
      !draft.nameAr.trim() ||
      !draft.descriptionFr.trim() ||
      !draft.descriptionAr.trim()
    ) {
      setFormError(copy.common.required)
      return
    }

    const payload = {
      name: { fr: draft.nameFr.trim(), ar: draft.nameAr.trim() },
      description: {
        fr: draft.descriptionFr.trim(),
        ar: draft.descriptionAr.trim(),
      },
      type: draft.type,
      building: draft.building.trim() || copy.common.notSpecified,
      floor: draft.floor.trim() || copy.common.notSpecified,
      x: Math.min(96, Math.max(4, Number(draft.x) || 50)),
      y: Math.min(94, Math.max(6, Number(draft.y) || 50)),
    }

    if (editing) await collection.update(editing.id, payload)
    else await collection.create({ id: createId('map'), ...payload })

    setEditorOpen(false)
    setSaved(true)
  }

  const legend = (Object.keys(copy.map.types) as MapLocationType[]).map(
    (entry) => ({
      type: entry,
      label: copy.map.types[entry],
      count: collection.items.filter((item) => item.type === entry).length,
    }),
  )

  return (
    <DemoPage
      title={copy.map.title}
      description={copy.map.description}
      actions={<Button onClick={openCreate}>{copy.map.add}</Button>}
    >
      <DemoToolbar
        search={search}
        onSearchChange={setSearch}
        placeholder={copy.map.searchPlaceholder}
        resultCount={filtered.length}
      >
        <DemoFilterSelect
          label={copy.map.filters.type}
          value={type}
          onChange={setType}
          options={[
            { value: 'all', label: `${copy.map.filters.type} — ${copy.common.all}` },
            ...Object.entries(copy.map.types).map(([value, label]) => ({
              value,
              label,
            })),
          ]}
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

      <div className="mt-6">
        {collection.loading ? (
          <DemoLoading />
        ) : collection.error ? (
          <DemoError onRetry={collection.reload} />
        ) : filtered.length === 0 ? (
          <DemoEmpty
            title={copy.map.emptyTitle}
            description={copy.map.emptyText}
          />
        ) : (
          <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
            <div>
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-campus-navy/10 bg-[linear-gradient(rgba(23,59,103,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(23,59,103,0.06)_1px,transparent_1px)] bg-campus-white [background-size:32px_32px]">
                <div className="absolute inset-3 rounded-xl border border-dashed border-campus-navy/15" />
                {filtered.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={pick(item.name, language)}
                    title={pick(item.name, language)}
                    onClick={() => setSelectedId(item.id)}
                    style={{ left: `${item.x}%`, top: `${item.y}%` }}
                    className={cn(
                      'absolute z-10 flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-white shadow-lg ring-4 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue',
                      markerTone[item.type],
                      active?.id === item.id
                        ? 'scale-110 ring-campus-white'
                        : 'ring-white/60',
                    )}
                  >
                    <MapPinIcon className="size-4" />
                  </button>
                ))}
                <span className="absolute bottom-3 start-3 rounded-lg bg-campus-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-campus-navy/45 rtl:tracking-normal">
                  {copy.map.legend}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {legend.map((entry) => (
                  <span
                    key={entry.type}
                    className="inline-flex items-center gap-1.5 rounded-full border border-campus-navy/10 bg-campus-white px-3 py-1 text-xs font-semibold text-campus-navy/60"
                  >
                    <span
                      className={cn('size-2.5 rounded-full', markerTone[entry.type])}
                    />
                    {entry.label}
                    <span className="text-campus-navy/35">{entry.count}</span>
                  </span>
                ))}
              </div>
              <p className="mt-3 text-xs text-campus-navy/45">{copy.map.hint}</p>
            </div>

            <div className="space-y-3">
              <div className="max-h-[280px] space-y-2 overflow-y-auto pe-1">
                {filtered.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-xl border p-3 text-start transition-colors',
                      active?.id === item.id
                        ? 'border-campus-blue/30 bg-campus-blue/5'
                        : 'border-campus-navy/10 bg-campus-white hover:border-campus-blue/30',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-9 shrink-0 items-center justify-center rounded-xl text-white',
                        markerTone[item.type],
                      )}
                    >
                      <MapPinIcon className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-campus-navy">
                        {pick(item.name, language)}
                      </span>
                      <span className="block truncate text-xs text-campus-navy/50">
                        {item.building} · {item.floor}
                      </span>
                    </span>
                    <Badge tone={typeTone[item.type]} className="ms-auto shrink-0">
                      {copy.map.types[item.type]}
                    </Badge>
                  </button>
                ))}
              </div>

              {active ? (
                <Card className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <Badge tone={typeTone[active.type]}>
                      {copy.map.types[active.type]}
                    </Badge>
                    <span className="text-xs font-semibold text-campus-navy/40">
                      {active.building}
                    </span>
                  </div>
                  <h2 className="mt-3 text-lg font-bold text-campus-navy">
                    {pick(active.name, language)}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-campus-navy/60">
                    {pick(active.description, language)}
                  </p>
                  <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <dt className="text-campus-navy/40">
                        {copy.map.fields.building}
                      </dt>
                      <dd className="mt-0.5 font-semibold text-campus-navy/70">
                        {active.building}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-campus-navy/40">
                        {copy.map.fields.floor}
                      </dt>
                      <dd className="mt-0.5 font-semibold text-campus-navy/70">
                        {active.floor}
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-4 flex items-center gap-1 border-t border-campus-navy/10 pt-3">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(active)}>
                      {copy.common.edit}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-600 hover:bg-red-50"
                      onClick={() => setDeleting(active)}
                    >
                      {copy.common.delete}
                    </Button>
                  </div>
                </Card>
              ) : null}
            </div>
          </div>
        )}
      </div>

      <Modal
        open={editorOpen}
        title={editing ? copy.map.edit : copy.map.add}
        description={copy.common.demoActionNote}
        onClose={() => setEditorOpen(false)}
        closeLabel={copy.common.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditorOpen(false)}>
              {copy.common.cancel}
            </Button>
            <Button type="submit" form="map-form">
              {copy.common.save}
            </Button>
          </>
        }
      >
        <form
          id="map-form"
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void handleSave()
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={copy.announcements.fields.titleFr}
              value={draft.nameFr}
              onChange={(event) =>
                setDraft((current) => ({ ...current, nameFr: event.target.value }))
              }
              required
            />
            <FormField
              label={copy.announcements.fields.titleAr}
              value={draft.nameAr}
              dir="rtl"
              onChange={(event) =>
                setDraft((current) => ({ ...current, nameAr: event.target.value }))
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
            required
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
            required
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <SelectField
              label={copy.common.type}
              value={draft.type}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  type: event.target.value as MapLocationType,
                }))
              }
              options={Object.entries(copy.map.types).map(([value, label]) => ({
                value,
                label,
              }))}
            />
            <FormField
              label={copy.map.fields.building}
              value={draft.building}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  building: event.target.value,
                }))
              }
            />
            <FormField
              label={copy.map.fields.floor}
              value={draft.floor}
              onChange={(event) =>
                setDraft((current) => ({ ...current, floor: event.target.value }))
              }
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={copy.map.fields.x}
              type="number"
              min={4}
              max={96}
              value={draft.x}
              onChange={(event) =>
                setDraft((current) => ({ ...current, x: event.target.value }))
              }
            />
            <FormField
              label={copy.map.fields.y}
              type="number"
              min={6}
              max={94}
              value={draft.y}
              onChange={(event) =>
                setDraft((current) => ({ ...current, y: event.target.value }))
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
          void collection.remove(deleting.id)
          setDeleting(null)
        }}
      />
    </DemoPage>
  )
}

export default function CampusMapPage() {
  const { language } = useDemoCopy()
  const copy = campusLifeCopy[language]
  // Lot G cut-over: real mode serves Supabase campus life (SQL 17),
  // never the demo store. Demo Mode keeps the labelled local demo.
  if (isRealModule('campusMap')) {
    return (
      <RealPage title={copy.mapTitle} description={copy.mapDescription}>
        <RealCampusMap />
      </RealPage>
    )
  }
  return <DemoCampusMapPage />
}
