import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Container } from '../../components/ui/Container'
import { Eyebrow } from '../../components/ui/Eyebrow'
import { ArrowRightIcon, CheckCircleIcon } from '../../components/ui/icons'
import { ConfirmDialog } from '../../components/demo/ConfirmDialog'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { demoModules } from '../../features/demo/modules'
import {
  hasLocalDemoChanges,
  resetDemoData,
} from '../../features/demo/store'
import { usePageTitle } from '../../hooks/usePageTitle'
import {
  isRealModule,
  moduleSource,
  type ModuleId,
} from '../../features/connection/cutover'
import { directoryCopy } from '../../features/connection/directoryCopy'
import { connectionCopy } from '../../features/connection/copy'

// Demo-hub id -> cutover ModuleId (Lot G completes the mapping: every
// hub module now resolves to a real declared source).
const HUB_MODULE_IDS: Record<string, ModuleId> = {
  announcements: 'announcements',
  structure: 'academicStructure',
  documents: 'documents',
  timetable: 'timetable',
  resources: 'resources',
  results: 'results',
  exams: 'exams',
  lostFound: 'lostFound',
  internships: 'internships',
  clubs: 'clubs',
  campusMap: 'campusMap',
  assistant: 'assistant',
  planner: 'productivity',
  notes: 'productivity',
  flashcards: 'productivity',
  calendar: 'productivity',
  services: 'services',
  community: 'community',
  messages: 'messaging',
  notifications: 'notifications',
  favourites: 'documents',
  directory: 'directory',
}

export default function ModulesHubPage() {
  const { language, copy } = useDemoCopy()
  const realCopy = connectionCopy[language]
  const real = isRealModule('auth')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [resetDone, setResetDone] = useState(false)
  const [hasChanges, setHasChanges] = useState(() => hasLocalDemoChanges())

  usePageTitle(copy.hub.title)

  const handleReset = async () => {
    await resetDemoData()
    setConfirmOpen(false)
    setResetDone(true)
    setHasChanges(false)
  }

  return (
    <div>
      <section className="border-b border-campus-navy/10 bg-[radial-gradient(circle_at_12%_10%,rgba(40,121,200,0.14),transparent_38%),radial-gradient(circle_at_88%_15%,rgba(32,166,138,0.12),transparent_34%)]">
        <Container className="py-12 lg:py-16">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <Eyebrow>{real ? realCopy.hub.eyebrow : copy.hub.eyebrow}</Eyebrow>
              <h1 className="mt-4 text-4xl font-bold leading-[1.1] tracking-tight text-campus-navy text-balance rtl:tracking-normal sm:text-5xl">
                {copy.hub.title}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-campus-navy/65 sm:text-lg">
                {real ? realCopy.hub.description : copy.hub.description}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Badge tone="teal">
                  {(real ? realCopy.hub.count : copy.hub.count).replace(
                    '{count}',
                    String(demoModules.length),
                  )}
                </Badge>
                <Badge tone="neutral">
                  {real ? realCopy.realBadge : copy.common.demoBadge}
                </Badge>
              </div>
            </div>

            {real ? null : (
            <div className="flex flex-col items-start gap-2 lg:items-end">
              <Button
                variant="outline"
                onClick={() => setConfirmOpen(true)}
                disabled={!hasChanges}
              >
                {copy.hub.reset}
              </Button>
              <p className="max-w-64 text-xs leading-5 text-campus-navy/50 lg:text-end">
                {copy.hub.resetHint}
              </p>
            </div>
            )}
          </div>

          {resetDone ? (
            <div
              role="status"
              className="mt-6 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            >
              <CheckCircleIcon className="size-4 shrink-0" />
              {copy.hub.resetDone}
            </div>
          ) : null}
        </Container>
      </section>

      <Container className="py-10 lg:py-14">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {demoModules.map((module, index) => {
            const moduleCopy = copy[module.copyKey]
            const Icon = module.icon

            return (
              <Link
                key={module.id}
                to={module.path}
                className="group rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus-blue"
              >
                <Card className="flex h-full flex-col p-5 transition-all group-hover:-translate-y-0.5 group-hover:border-campus-blue/30 group-hover:shadow-[0_24px_50px_-32px_rgba(23,59,103,0.45)]">
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-campus-blue/10 text-campus-blue transition-colors group-hover:bg-campus-navy group-hover:text-white">
                      <Icon className="size-6" />
                    </span>
                    <span className="flex items-center gap-2">
                      {(() => {
                        const moduleId = HUB_MODULE_IDS[module.id]
                        const source = moduleId
                          ? moduleSource(moduleId)
                          : null
                        return source?.effective === 'supabase' ? (
                          <Badge tone="teal">{realCopy.realBadge}</Badge>
                        ) : (
                          <Badge tone="neutral">{copy.common.demoBadge}</Badge>
                        )
                      })()}
                      <span className="text-xs font-bold tabular-nums text-campus-navy/25">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    </span>
                  </div>
                  <h2 className="mt-4 text-lg font-bold tracking-tight text-campus-navy rtl:tracking-normal">
                    {moduleCopy.title}
                  </h2>
                  <p className="mt-2 flex-1 text-sm leading-6 text-campus-navy/60">
                    {real && module.id === 'directory'
                      ? directoryCopy[language].description
                      : moduleCopy.description}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-campus-blue">
                    {copy.common.openModule}
                    <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
                  </span>
                </Card>
              </Link>
            )
          })}
        </div>
      </Container>

      <ConfirmDialog
        open={confirmOpen}
        title={copy.hub.resetConfirmTitle}
        description={copy.hub.resetConfirmText}
        confirmLabel={copy.hub.reset}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          void handleReset()
        }}
      />
    </div>
  )
}
