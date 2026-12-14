import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { SelectField, TextareaField } from '../../components/demo/Fields'
import { ConfirmDialog } from '../../components/demo/ConfirmDialog'
import { Modal } from '../../components/demo/Modal'
import { DemoPage } from '../../components/demo/DemoPage'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { createId, formatDate } from '../../features/demo/utils'
import {
  canViewProfile,
  demoDirectoryPeople,
  groupMemberCount,
  isBlockedBy,
  isGroupArchived,
  isGroupManager,
  isGroupMember,
  privacyForUser,
  visiblePostsForUser,
} from '../../features/demo/groups'
import { recipientEligibility } from '../../features/demo/messaging'
import type { MessagingData } from '../../features/demo/messaging'
import { MessageEntryButton } from '../../components/demo/messagingUi'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { notifyLocal } from '../../features/demo/notifications'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { useDemoIdentity } from '../../features/auth/useDemoIdentity'
import type {
  PrivacyVisibility,
  ReportReason,
} from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'
import { isRealModule } from '../../features/connection/cutover'
import { RealProfile } from '../../features/connection/RealDirectory'
import { RealPage } from '../../features/connection/RealPage'
import { directoryCopy } from '../../features/connection/directoryCopy'

const PRIVACY_OPTIONS: PrivacyVisibility[] = ['everyone', 'groups', 'nobody']

/**
 * Lot 3 (L3.4) — Profil public d'un compte démo (`/profils/:id`).
 *
 * - L'email n'est jamais affiché (même en démo) et aucun
 *   département n'est inventé : rôle + libellé démo seulement.
 * - `profileVisibility` fermée pour le visiteur (`nobody`, ou
 *   `groups` sans groupe actif commun) → état « Profil privé » :
 *   nom + rôle, rien d'autre (ni groupes, ni posts, ni actions).
 * - Groupes affichés : groupes publics de la personne + groupes
 *   communs avec le visiteur ; jamais un groupe restreint dont le
 *   visiteur n'est pas membre. Posts récents via
 *   `visiblePostsForUser` (fail-closed), posts anonymes exclus
 *   (les afficher ici désanonymiserait leur auteur).
 * - « Message » (Lot 4, L4.1) : crée ou rouvre (désarchivée) la
 *   conversation privée via le service gardé, puis navigue vers le
 *   fil. Blocage (deux sens) ou `whoCanMessage` fermé → refus poli
 *   sans révéler le sens du blocage. Jamais vers soi-même.
 * - Son propre profil : formulaire de confidentialité enregistré
 *   dans `privacySettings` (update, ou create si la ligne manque).
 * - Un manager peut inviter la personne dans un groupe qu'il gère
 *   (adhésion `invited` ; l'acceptation existe déjà côté réception).
 * - L3.5/L3.6 — Signaler l'utilisateur (motif obligatoire, file de
 *   modération, jamais soi-même, doublon ouvert refusé) et
 *   Bloquer/Débloquer (confirmation, unicité, jamais soi-même).
 *   Une personne bloquée : ses posts sont invisibles ici, le bouton
 *   Message devient un refus explicite, l'invitation est refusée.
 *   Ces actions de sécurité restent offertes même sur un profil
 *   privé (nom + rôle seulement) : la sécurité prime.
 */
function DemoProfilePage() {
  const { id } = useParams<{ id: string }>()
  const { language, copy } = useDemoCopy()
  const { sessionProfileId, isLoggedIn } = useDemoIdentity()
  const groups = useDemoCollection('communityGroups')
  const memberships = useDemoCollection('groupMemberships')
  const posts = useDemoCollection('communityPosts')
  const privacy = useDemoCollection('privacySettings')
  const blocks = useDemoCollection('userBlocks')
  const reports = useDemoCollection('communityReports')

  const person =
    demoDirectoryPeople().find((item) => item.id === id) ?? null
  const isSelf =
    person !== null &&
    sessionProfileId !== null &&
    person.id === sessionProfileId
  const canView =
    person !== null &&
    canViewProfile(
      privacy.items,
      memberships.items,
      sessionProfileId,
      person.id,
    )

  usePageTitle(person ? person.name : copy.directory.title)

  const [privacyDraft, setPrivacyDraft] = useState<{
    profileVisibility: PrivacyVisibility
    whoCanMessage: PrivacyVisibility
  } | null>(null)
  const [privacySaved, setPrivacySaved] = useState(false)
  const [inviteGroupId, setInviteGroupId] = useState('')
  const [inviteNotice, setInviteNotice] = useState('')
  // L3.5/L3.6 safety actions.
  const [blockConfirmOpen, setBlockConfirmOpen] = useState(false)
  const [safetyNotice, setSafetyNotice] = useState('')
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState<ReportReason>('spam')
  const [reportDetail, setReportDetail] = useState('')

  const personGroups = useMemo(() => {
    if (person === null || !canView) return []
    const activeGroupIds = new Set(
      memberships.items
        .filter((row) => row.userId === person.id && row.status === 'active')
        .map((row) => row.groupId),
    )
    return groups.items.filter(
      (group) =>
        activeGroupIds.has(group.id) &&
        (group.visibility === 'public' ||
          (sessionProfileId !== null &&
            isGroupMember(memberships.items, group.id, sessionProfileId))),
    )
  }, [person, canView, memberships.items, groups.items, sessionProfileId])

  const isBlocked =
    person !== null &&
    isBlockedBy(blocks.items, sessionProfileId, person.id)

  const recentPosts = useMemo(() => {
    if (person === null || !canView || isBlocked) return []
    return visiblePostsForUser(
      posts.items,
      groups.items,
      memberships.items,
      sessionProfileId,
    )
      .filter(
        (post) =>
          post.authorId === person.id &&
          !post.anonymous &&
          // Hidden stays invisible; removed renders as a
          // « Supprimé par la modération » placeholder (L3.5).
          (post.status === undefined ||
            post.status === 'visible' ||
            post.status === 'removed'),
      )
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
      .slice(0, 5)
  }, [person, canView, isBlocked, posts.items, groups.items, memberships.items, sessionProfileId])

  /** Groups the visitor manages where the person has no membership row yet. */
  const invitableGroups = useMemo(() => {
    if (person === null || isSelf || sessionProfileId === null) return []
    return groups.items.filter(
      (group) =>
        !isGroupArchived(group) &&
        isGroupManager(memberships.items, group.id, sessionProfileId) &&
        !memberships.items.some(
          (row) => row.groupId === group.id && row.userId === person.id,
        ),
    )
  }, [person, isSelf, sessionProfileId, groups.items, memberships.items])
  const managesAnyGroup =
    sessionProfileId !== null &&
    groups.items.some((group) =>
      isGroupManager(memberships.items, group.id, sessionProfileId),
    )

  const loading =
    groups.loading ||
    memberships.loading ||
    posts.loading ||
    privacy.loading ||
    blocks.loading || reports.loading
  const error =
    groups.error ||
    memberships.error ||
    posts.error ||
    privacy.error ||
    blocks.error || reports.error
  const reload = () => {
    groups.reload()
    memberships.reload()
    posts.reload()
    privacy.reload()
    blocks.reload()
    reports.reload()
  }

  const roleTone =
    person?.role === 'teacher'
      ? 'teal'
      : person?.role === 'admin'
        ? 'accent'
        : 'blue'

  const backLink = (
    <Link
      to="/modules/annuaire"
      className="mt-4 inline-flex items-center rounded-xl border border-campus-navy/15 bg-campus-white px-4 py-2.5 text-sm font-semibold text-campus-navy hover:bg-campus-navy/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
    >
      ← {copy.directory.backToDirectory}
    </Link>
  )

  if (loading) {
    return (
      <DemoPage title={copy.directory.title} description={copy.directory.description}>
        <DemoLoading />
      </DemoPage>
    )
  }
  if (error) {
    return (
      <DemoPage title={copy.directory.title} description={copy.directory.description}>
        <DemoError onRetry={reload} />
      </DemoPage>
    )
  }
  if (person === null) {
    return (
      <DemoPage title={copy.directory.title} description={copy.directory.description}>
        <DemoEmpty
          title={copy.directory.notFoundTitle}
          description={copy.directory.notFoundText}
        />
        {backLink}
      </DemoPage>
    )
  }

  const header = (
    <Card className="p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-xl font-bold text-campus-navy">{person.name}</h2>
        {isSelf ? <Badge tone="navy">{copy.directory.you}</Badge> : null}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Badge tone={roleTone}>{copy.community.roles[person.role]}</Badge>
        <Badge tone="accent">{copy.groups.demoBadge}</Badge>
      </div>
      <p className="mt-3 text-sm text-campus-navy/60">
        {copy.directory.departmentNotSpecified}
      </p>
    </Card>
  )

  // --- Safety: report user (L3.5) + block/unblock (L3.6) ------------------
  const handleBlock = async () => {
    if (isSelf || sessionProfileId === null) return
    setBlockConfirmOpen(false)
    // Uniqueness (blockerId, blockedId) enforced here: the demo
    // store has no database constraint.
    if (isBlockedBy(blocks.items, sessionProfileId, person.id)) return
    await blocks.create({
      id: createId('block'),
      blockerId: sessionProfileId,
      blockedId: person.id,
      createdAt: new Date().toISOString(),
    })
    setSafetyNotice(copy.blocking.blockedNotice)
  }

  const handleUnblock = async () => {
    if (sessionProfileId === null) return
    const row = blocks.items.find(
      (item) =>
        item.blockerId === sessionProfileId && item.blockedId === person.id,
    )
    if (!row) return
    await blocks.remove(row.id)
    setSafetyNotice('')
  }

  const handleReportUser = async () => {
    if (isSelf || sessionProfileId === null) return
    const already = reports.items.some(
      (row) =>
        row.targetType === 'user' &&
        row.targetId === person.id &&
        row.reporterId === sessionProfileId &&
        row.status === 'open',
    )
    setReportOpen(false)
    if (already) {
      setSafetyNotice(copy.community.reportAlreadyFiled)
      return
    }
    await reports.create({
      id: createId('rep'),
      targetType: 'user',
      targetId: person.id,
      reporterId: sessionProfileId,
      reason: reportReason,
      detail: reportDetail.trim() || undefined,
      status: 'open',
      createdAt: new Date().toISOString(),
    })
    setReportDetail('')
    setSafetyNotice(copy.community.reportSent)
  }

  const safetySection =
    !isSelf && isLoggedIn ? (
      <>
        <Card className="mt-6 p-5">
          {safetyNotice ? (
            <p
              role="status"
              className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
            >
              {safetyNotice}
            </p>
          ) : null}
          {isBlocked ? (
            <div className="flex flex-wrap items-center gap-3">
              <Badge tone="accent">{copy.blocking.blocked}</Badge>
              <p className="text-sm leading-6 text-campus-navy/70">
                {copy.blocking.blockedNotice}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="ms-auto"
                onClick={() => void handleUnblock()}
              >
                {copy.blocking.unblock}
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="text-red-600 hover:bg-red-50"
                onClick={() => setBlockConfirmOpen(true)}
              >
                {copy.blocking.block}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setReportReason('spam')
                  setReportDetail('')
                  setSafetyNotice('')
                  setReportOpen(true)
                }}
              >
                {copy.community.report}
              </Button>
            </div>
          )}
          {isBlocked ? (
            <div className="mt-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setReportReason('spam')
                  setReportDetail('')
                  setSafetyNotice('')
                  setReportOpen(true)
                }}
              >
                {copy.community.report}
              </Button>
            </div>
          ) : null}
        </Card>
        <ConfirmDialog
          open={blockConfirmOpen}
          title={copy.blocking.confirmTitle}
          description={copy.blocking.confirmText.replace(
            '{name}',
            person.name,
          )}
          confirmLabel={copy.blocking.block}
          onCancel={() => setBlockConfirmOpen(false)}
          onConfirm={() => void handleBlock()}
        />
        <Modal
          open={reportOpen}
          title={copy.moderation.reportUserTitle}
          description={copy.community.reportNote}
          onClose={() => setReportOpen(false)}
          closeLabel={copy.common.close}
          footer={
            <>
              <Button variant="outline" onClick={() => setReportOpen(false)}>
                {copy.common.cancel}
              </Button>
              <Button onClick={() => void handleReportUser()}>
                {copy.community.report}
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <SelectField
              label={copy.community.reportReasonLabel}
              value={reportReason}
              onChange={(event) =>
                setReportReason(event.target.value as ReportReason)
              }
              options={(
                Object.entries(copy.community.reportReasons) as [
                  ReportReason,
                  string,
                ][]
              ).map(([value, label]) => ({ value, label }))}
            />
            <TextareaField
              label={copy.community.reportDetailLabel}
              value={reportDetail}
              rows={3}
              placeholder={copy.community.reportDetailPlaceholder}
              onChange={(event) => setReportDetail(event.target.value)}
            />
          </div>
        </Modal>
      </>
    ) : null

  if (!canView) {
    return (
      <DemoPage title={person.name} description={copy.directory.description}>
        {header}
        <div className="mt-6">
          <DemoEmpty
            title={copy.directory.privateTitle}
            description={copy.directory.privateText}
          />
        </div>
        {safetySection}
        {backLink}
      </DemoPage>
    )
  }

  // --- Message (Lot 4, L4.1) ---------------------------------------------
  // Éligibilité complète de la couche messagerie (blocage deux sens,
  // whoCanMessage) ; le bouton crée/réutilise via le service gardé.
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
  const messageEligibility = recipientEligibility(
    messagingData,
    sessionProfileId,
    person.id,
  )

  const handleSavePrivacy = async () => {
    if (!isSelf || sessionProfileId === null) return
    const values =
      privacyDraft ?? privacyForUser(privacy.items, sessionProfileId)
    const row = privacy.items.find((item) => item.userId === sessionProfileId)
    const updatedAt = new Date().toISOString()
    if (row) {
      await privacy.update(row.id, { ...values, updatedAt })
    } else {
      await privacy.create({
        id: createId('priv'),
        userId: sessionProfileId,
        ...values,
        updatedAt,
      })
    }
    setPrivacySaved(true)
  }

  const handleInvite = async () => {
    // L3.6: inviting a person I blocked is refused.
    if (isBlocked) {
      setInviteNotice(copy.blocking.inviteRefused)
      return
    }
    const group =
      invitableGroups.find((item) => item.id === inviteGroupId) ??
      invitableGroups[0]
    if (!group) return
    await memberships.create({
      id: createId('gm'),
      groupId: group.id,
      userId: person.id,
      role: 'member',
      status: 'invited',
      createdAt: new Date().toISOString().slice(0, 10),
    })
    // L3.7: the invited person is notified locally, with a deep link
    // to the group (where they can accept). If they blocked the
    // inviter, notifyLocal drops it (block respected both ways) —
    // the invitation row itself follows the existing L3.4 logic.
    await notifyLocal({
      userId: person.id,
      type: 'group_membership',
      title: copy.notifications.producer.groupInviteTitle,
      body: copy.notifications.producer.groupInviteBody.replace(
        '{group}',
        group.name,
      ),
      targetType: 'group',
      targetId: group.id,
      actorId: sessionProfileId,
      blocks: blocks.items,
    })
    setInviteGroupId('')
    setInviteNotice(
      copy.directory.inviteSent.replace('{group}', group.name),
    )
  }

  const privacyValues =
    privacyDraft ??
    (sessionProfileId !== null
      ? privacyForUser(privacy.items, sessionProfileId)
      : { profileVisibility: 'everyone' as const, whoCanMessage: 'everyone' as const })
  const privacySelectOptions = PRIVACY_OPTIONS.map((value) => ({
    value,
    label: copy.directory.privacyOptions[value],
  }))

  return (
    <DemoPage title={person.name} description={copy.directory.description}>
      {header}

      {/* Message / contact */}
      <Card className="mt-6 p-5">
        {isSelf ? (
          <p className="text-sm font-semibold text-campus-navy">
            {copy.directory.itsYou}
          </p>
        ) : !isLoggedIn ? (
          <p className="text-sm leading-6 text-campus-navy/70">
            {copy.directory.messageLogin}{' '}
            <Link
              to="/auth/login"
              className="font-semibold text-campus-blue underline underline-offset-2 hover:text-campus-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
            >
              {language === 'ar' ? 'تسجيل الدخول' : 'Se connecter'}
            </Link>
          </p>
        ) : isBlocked ? (
          <p role="note" className="text-sm leading-6 text-campus-navy/70">
            {copy.blocking.messageRefused}
          </p>
        ) : !messageEligibility.eligible ? (
          <p role="note" className="text-sm leading-6 text-campus-navy/70">
            {copy.directory.messageRefused}
          </p>
        ) : (
          <MessageEntryButton targetId={person.id} size="md" />
        )}
      </Card>

      {safetySection}

      {/* Invite into a managed group (manager only) */}
      {!isSelf && isLoggedIn && managesAnyGroup ? (
        <Card className="mt-6 p-5">
          <h3 className="text-base font-bold text-campus-navy">
            {copy.directory.inviteTitle}
          </h3>
          {inviteNotice ? (
            <p
              role="status"
              className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
            >
              {inviteNotice}
            </p>
          ) : null}
          {isBlocked ? (
            <p role="note" className="mt-2 text-sm leading-6 text-campus-navy/70">
              {copy.blocking.inviteRefused}
            </p>
          ) : invitableGroups.length === 0 ? (
            <p className="mt-2 text-sm leading-6 text-campus-navy/60">
              {copy.directory.inviteNone}
            </p>
          ) : (
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="min-w-0 flex-1">
                <SelectField
                  label={copy.directory.inviteLabel}
                  value={inviteGroupId || invitableGroups[0].id}
                  onChange={(event) => setInviteGroupId(event.target.value)}
                  options={invitableGroups.map((group) => ({
                    value: group.id,
                    label: group.name,
                  }))}
                />
              </div>
              <Button onClick={() => void handleInvite()}>
                {copy.directory.inviteButton}
              </Button>
            </div>
          )}
        </Card>
      ) : null}

      {/* Own privacy settings */}
      {isSelf ? (
        <Card className="mt-6 p-5">
          <h3 className="text-base font-bold text-campus-navy">
            {copy.directory.privacyTitle}
          </h3>
          <p className="mt-1 text-sm leading-6 text-campus-navy/60">
            {copy.directory.privacyNote}
          </p>
          {privacySaved ? (
            <p
              role="status"
              className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
            >
              {copy.directory.privacySaved}
            </p>
          ) : null}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <SelectField
              label={copy.directory.privacyProfileLabel}
              value={privacyValues.profileVisibility}
              onChange={(event) => {
                setPrivacySaved(false)
                setPrivacyDraft({
                  ...privacyValues,
                  profileVisibility: event.target.value as PrivacyVisibility,
                })
              }}
              options={privacySelectOptions}
            />
            <SelectField
              label={copy.directory.privacyMessageLabel}
              value={privacyValues.whoCanMessage}
              onChange={(event) => {
                setPrivacySaved(false)
                setPrivacyDraft({
                  ...privacyValues,
                  whoCanMessage: event.target.value as PrivacyVisibility,
                })
              }}
              options={privacySelectOptions}
            />
          </div>
          <div className="mt-4">
            <Button onClick={() => void handleSavePrivacy()}>
              {copy.common.save}
            </Button>
          </div>
        </Card>
      ) : null}

      {/* Groups visible to the visitor */}
      <section aria-label={copy.directory.groupsTitle} className="mt-8">
        <h3 className="text-lg font-bold text-campus-navy">
          {copy.directory.groupsTitle}
        </h3>
        {personGroups.length === 0 ? (
          <p className="mt-2 text-sm text-campus-navy/55">
            {copy.directory.noGroups}
          </p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {personGroups.map((group) => (
              <Card key={group.id} className="p-5">
                <Link
                  to={`/modules/community/groupes/${group.id}`}
                  className="text-base font-bold leading-snug text-campus-navy hover:text-campus-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                >
                  {group.name}
                </Link>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <Badge tone="blue">{copy.groups.types[group.type]}</Badge>
                  <Badge tone="neutral">
                    {copy.groups.visibilities[group.visibility]}
                  </Badge>
                  <Badge tone="accent">{copy.groups.demoBadge}</Badge>
                </div>
                <p className="mt-3 text-sm text-campus-navy/60">
                  {groupMemberCount(memberships.items, group.id)}{' '}
                  {copy.groups.members}
                </p>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Recent posts visible to the visitor */}
      <section aria-label={copy.directory.recentPosts} className="mt-8">
        <h3 className="text-lg font-bold text-campus-navy">
          {copy.directory.recentPosts}
        </h3>
        {recentPosts.length === 0 ? (
          <p className="mt-2 text-sm text-campus-navy/55">
            {copy.directory.noPosts}
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {recentPosts.map((post) => (
              <li key={post.id}>
                <Card className="p-5">
                  {post.status === 'removed' ? (
                    <p className="text-base italic text-campus-navy/50">
                      {copy.community.removedNote}
                    </p>
                  ) : (
                    <>
                      <p className="text-base font-bold leading-snug text-campus-navy">
                        {post.title}
                      </p>
                      <p className="mt-2 line-clamp-3 text-sm leading-6 text-campus-navy/70">
                        {post.body}
                      </p>
                    </>
                  )}
                  <p className="mt-1 text-xs text-campus-navy/50">
                    {formatDate(post.createdAt.slice(0, 10), language)}
                  </p>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      {backLink}
    </DemoPage>
  )
}

export default function ProfilePage() {
  const { id } = useParams<{ id: string }>()
  const { language } = useDemoCopy()
  const copy = directoryCopy[language]
  // Lot C cut-over: real mode serves the Supabase public profile
  // (privacy RPC, SQL 13), never the demo store.
  if (isRealModule('directory')) {
    return (
      <RealPage
        title={copy.profileTitle}
        description={copy.profileDescription}
        backTo="/modules/annuaire"
        backLabel={copy.backToDirectory}
      >
        <RealProfile profileId={id ?? ''} />
      </RealPage>
    )
  }
  return <DemoProfilePage />
}
