import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Card } from '../../components/ui/Card'
import { DemoToolbar } from '../../components/demo/DemoToolbar'
import { DemoPage } from '../../components/demo/DemoPage'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import {
  canViewProfile,
  demoDirectoryPeople,
} from '../../features/demo/groups'
import { recipientEligibility } from '../../features/demo/messaging'
import type { MessagingData } from '../../features/demo/messaging'
import { MessageEntryButton } from '../../components/demo/messagingUi'
import { ChatIcon, MailIcon } from '../../components/ui/icons'
import { OFFICIAL_UNIVERSITY_EMAIL } from '../../features/demo/officialLinks'
import { messagingRefusalText } from '../../features/demo/messagingRefusal'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { useDemoIdentity } from '../../features/auth/useDemoIdentity'
import { usePageTitle } from '../../hooks/usePageTitle'
import { isRealModule } from '../../features/connection/cutover'
import { RealDirectory } from '../../features/connection/RealDirectory'
import { RealPage } from '../../features/connection/RealPage'
import { directoryCopy } from '../../features/connection/directoryCopy'

/**
 * Lot 3 (L3.4) — Annuaire interne de démonstration.
 *
 * Q2 : l'annuaire ne liste que les 3 comptes démo (les noms seedés
 * n'ont ni id stable ni ligne de confidentialité — voir
 * `demoDirectoryPeople`), avec le libellé explicite « Annuaire de
 * démonstration ». L'email n'est JAMAIS affiché, même en démo, et
 * aucun département n'est inventé (le profil démo n'en porte pas).
 *
 * Lot 4 (L4.8) : la distinction messagerie interne / email
 * externe est affichée en tête d'annuaire — aucun email
 * personnel, aucun envoi d'email, seul le contact vérifié de
 * l'université en texte seul.
 *
 * Confidentialité (`profileVisibility`, aide partagée
 * `canViewProfile`) : `nobody` → absent de l'annuaire (sauf
 * soi-même) ; `groups` → visible seulement avec un groupe actif
 * commun ; `everyone` → visible. Un visiteur non connecté ne voit
 * que les profils `everyone`, sans action.
 */
function DemoDirectoryPage() {
  const { copy } = useDemoCopy()
  const { sessionProfileId, isLoggedIn } = useDemoIdentity()
  const memberships = useDemoCollection('groupMemberships')
  const privacy = useDemoCollection('privacySettings')
  const blocks = useDemoCollection('userBlocks')
  const [search, setSearch] = useState('')

  usePageTitle(copy.directory.title)

  const people = useMemo(() => {
    // Accent-insensitive name search (« etudiante » finds
    // « Étudiante Démo »).
    const normalize = (value: string) =>
      value
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
    const query = normalize(search)
    return demoDirectoryPeople().filter(
      (person) =>
        canViewProfile(
          privacy.items,
          memberships.items,
          sessionProfileId,
          person.id,
        ) &&
        (query === '' || normalize(person.name).includes(query)),
    )
  }, [search, privacy.items, memberships.items, sessionProfileId])

  const loading = memberships.loading || privacy.loading || blocks.loading
  const error = memberships.error || privacy.error || blocks.error
  const reload = () => {
    memberships.reload()
    privacy.reload()
    blocks.reload()
  }

  // Lot 4 (L4.1) : point d'entrée messagerie — éligibilité réelle
  // (blocage deux sens, « qui peut me contacter ») avant d'offrir le
  // bouton ; le service revérifie à la création/réouverture.
  const messagingData: MessagingData = {
    conversations: [],
    conversationParticipants: [],
    messages: [],
    messageReads: [],
    privacySettings: privacy.items,
    groupMemberships: memberships.items,
    userBlocks: blocks.items,
    communityGroups: [],
    communityReports: [],
  }

  const roleTone = (role: string) =>
    role === 'teacher' ? 'teal' : role === 'admin' ? 'accent' : 'blue'

  return (
    <DemoPage title={copy.directory.title} description={copy.directory.description}>
      <p
        role="note"
        className="mb-5 rounded-2xl border border-campus-blue/20 bg-campus-blue/5 px-5 py-3 text-sm font-semibold leading-6 text-campus-navy"
      >
        {copy.directory.demoLabel}
      </p>
      {!isLoggedIn ? (
        <p
          role="note"
          className="mb-5 rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-4 text-sm font-semibold leading-6 text-amber-900"
        >
          {copy.directory.visitorNote}
        </p>
      ) : null}

      {/* L4.8 : interne vs externe, aucun envoi d'email dans la démo. */}
      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <Card className="p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-campus-navy">
            <ChatIcon className="size-5 text-campus-blue" aria-hidden />
            {copy.messages.internalLabel}
          </p>
          <p className="mt-1.5 text-xs leading-5 text-campus-navy/65">
            {copy.directory.internalNote}
          </p>
        </Card>
        <Card className="p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-campus-navy">
            <MailIcon className="size-5 text-campus-navy/50" aria-hidden />
            {copy.messages.externalLabel}
          </p>
          <p className="mt-1.5 text-xs leading-5 text-campus-navy/65">
            {copy.directory.externalNote.replace(
              '{email}',
              OFFICIAL_UNIVERSITY_EMAIL,
            )}
          </p>
        </Card>
      </div>

      <DemoToolbar
        search={search}
        onSearchChange={setSearch}
        placeholder={copy.directory.searchPlaceholder}
        resultCount={people.length}
      />

      <div className="mt-6">
        {loading ? (
          <DemoLoading />
        ) : error ? (
          <DemoError onRetry={reload} />
        ) : people.length === 0 ? (
          <DemoEmpty
            title={copy.directory.emptyTitle}
            description={copy.directory.emptyText}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {people.map((person) => (
              <Card key={person.id} className="flex flex-col p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-campus-navy">
                    {person.name}
                  </h2>
                  {person.id === sessionProfileId ? (
                    <Badge tone="navy">{copy.directory.you}</Badge>
                  ) : null}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge tone={roleTone(person.role)}>
                    {copy.community.roles[person.role]}
                  </Badge>
                  <Badge tone="accent">{copy.groups.demoBadge}</Badge>
                  <Badge tone="teal">{copy.messages.internalLabel}</Badge>
                </div>
                <p className="mt-3 flex-1 text-sm text-campus-navy/60">
                  {copy.directory.departmentNotSpecified}
                </p>
                <div className="mt-3 flex flex-wrap items-start gap-2 border-t border-campus-navy/10 pt-3">
                  <Link
                    to={`/profils/${person.id}`}
                    className="inline-flex items-center rounded-xl bg-campus-blue px-4 py-2 text-sm font-semibold text-white hover:bg-campus-blue/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                  >
                    {copy.directory.viewProfile}
                  </Link>
                  {isLoggedIn && person.id !== sessionProfileId ? (
                    (() => {
                      const eligibility = recipientEligibility(
                        messagingData,
                        sessionProfileId,
                        person.id,
                      )
                      return eligibility.eligible ? (
                        <MessageEntryButton
                          targetId={person.id}
                          variant="outline"
                        />
                      ) : (
                        <p role="note" className="w-full text-xs leading-5 text-campus-navy/60">
                          {messagingRefusalText(copy, eligibility.reason)}
                        </p>
                      )
                    })()
                  ) : null}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DemoPage>
  )
}

export default function DirectoryPage() {
  const { language } = useDemoCopy()
  const copy = directoryCopy[language]
  // Lot C cut-over: real mode serves the Supabase directory (privacy
  // RPCs, SQL 13), never the demo store.
  if (isRealModule('directory')) {
    return (
      <RealPage title={copy.title} description={copy.description}>
        <RealDirectory />
      </RealPage>
    )
  }
  return <DemoDirectoryPage />
}
