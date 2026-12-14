import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ConfirmDialog } from '../../components/demo/ConfirmDialog'
import { DemoToolbar } from '../../components/demo/DemoToolbar'
import { DemoPage } from '../../components/demo/DemoPage'
import { SelectField, TextareaField } from '../../components/demo/Fields'
import { ChatIcon, MailIcon } from '../../components/ui/icons'
import { OFFICIAL_UNIVERSITY_EMAIL } from '../../features/demo/officialLinks'
import { Modal } from '../../components/demo/Modal'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { PersonRoleBadge } from '../../components/demo/messagingUi'
import { messagingRefusalText } from '../../features/demo/messagingRefusal'
import { cn } from '../../utils/cn'
import { formatDateTime } from '../../features/demo/utils'
import { demoDirectoryPeople, isGroupMember } from '../../features/demo/groups'
import {
  MAX_CONVERSATION_TITLE_LENGTH,
  MAX_MESSAGE_LENGTH,
  MAX_REPORT_DETAIL_LENGTH,
  activeParticipants,
  canAccessConversation,
  conversationBlockedForUser,
  conversationDisplayTitle,
  conversationStateForUser,
  demoPersonById,
  effectiveMessageStatus,
  isConversationAdmin,
  isMessageReadBy,
  lastMessageSummaryForUser,
  messagesForUser,
  quotedMessageForUser,
  recipientEligibility,
  searchConversationsForUser,
  totalUnreadCountForUser,
  viewerBlockedParticipant,
  visibleConversationsForUser,
} from '../../features/demo/messaging'
import type {
  MessagingData,
  MessagingResult,
} from '../../features/demo/messaging'
import {
  addParticipantsToConversation,
  deleteConversationMessage,
  editConversationMessage,
  leaveGroupConversation,
  markConversationAsRead,
  markConversationNotificationsRead,
  markConversationAsUnread,
  removeParticipantFromConversation,
  renameConversation,
  reportConversationMessage,
  sendConversationMessage,
  setConversationArchivedForUser,
  setConversationMutedForUser,
  setParticipantRole,
  startGroupConversation,
  startPrivateConversation,
} from '../../features/demo/messagingService'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { useDemoIdentity } from '../../features/auth/useDemoIdentity'
import type {
  Conversation,
  Message,
  ReportReason,
} from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'
import { isRealModule } from '../../features/connection/cutover'
import { messagingCopy } from '../../features/connection/messagingCopy'
import { RealMessages } from '../../features/connection/RealMessages'
import { RealPage } from '../../features/connection/RealPage'

/**
 * Lot 4 (L4.1/L4.2/L4.3/L4.4/L4.6) — Messagerie interne démo.
 *
 * Tout passe par les aides pures participants-uniquement de
 * `messaging.ts` (lecture/recherche/aperçus) et par le service gardé
 * `messagingService.ts` (écritures) : une conversation à laquelle la
 * session ne participe pas — Admin démo compris — n'apparaît ni
 * dans la liste, ni dans la recherche, ni en lien profond
 * (`?conversation=`). Honnêteté Voie A affichée sur la page :
 * stockage dans ce navigateur uniquement, aucun temps réel, aucune
 * livraison externe ; les états envoyé/stocké/lu sont des états
 * locaux dérivés des accusés de lecture.
 *
 * Lot 4 (L4.5/L4.7/L4.8) : chaque envoi produit une notification
 * locale « nouveau message » pour les autres participants actifs
 * (muet et préférences respectés, jamais le texte du message) ;
 * un participant peut signaler le message d'un autre — seul ce
 * message part en file de modération, jamais la conversation ;
 * la distinction messagerie interne / email externe est affichée
 * en tête de page, sans aucun envoi d'email dans la démo.
 */

const PAGE_SIZE = 30

function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

/** Surligne la première occurrence (insensible à la casse) du terme. */
function HighlightedText({ text, query }: { text: string; query: string }) {
  const needle = query.trim().toLowerCase()
  if (!needle) return <>{text}</>
  const index = text.toLowerCase().indexOf(needle)
  if (index < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, index)}
      <mark className="rounded bg-amber-200 px-0.5 text-inherit">
        {text.slice(index, index + needle.length)}
      </mark>
      {text.slice(index + needle.length)}
    </>
  )
}

type View = 'inbox' | 'archived'
type NewMode = 'private' | 'group'

function DemoMessagesPage() {
  const { language, copy } = useDemoCopy()
  const { sessionProfileId, isLoggedIn } = useDemoIdentity()
  const conversations = useDemoCollection('conversations')
  const participants = useDemoCollection('conversationParticipants')
  const messages = useDemoCollection('messages')
  const messageReads = useDemoCollection('messageReads')
  const privacy = useDemoCollection('privacySettings')
  const memberships = useDemoCollection('groupMemberships')
  const blocks = useDemoCollection('userBlocks')
  const communityGroups = useDemoCollection('communityGroups')
  const reports = useDemoCollection('communityReports')
  // L4.5 : notifications « nouveau message » de la session, pour
  // marquer comme lues celles du fil ouvert/regardé.
  const notifications = useDemoCollection('notifications')
  const [searchParams, setSearchParams] = useSearchParams()

  usePageTitle(copy.messages.title)

  const [search, setSearch] = useState('')
  const [view, setView] = useState<View>('inbox')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [mobileThread, setMobileThread] = useState(false)
  const [notice, setNotice] = useState('')
  const [errorNotice, setErrorNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const [newOpen, setNewOpen] = useState(false)
  const [newMode, setNewMode] = useState<NewMode>('private')
  const [recipientSearch, setRecipientSearch] = useState('')
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([])
  const [groupTitle, setGroupTitle] = useState('')
  const [linkGroupId, setLinkGroupId] = useState('')
  const [newError, setNewError] = useState('')

  const [draft, setDraft] = useState('')
  const [replyTo, setReplyTo] = useState<Message | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingBody, setEditingBody] = useState('')
  const [deletingMessage, setDeletingMessage] = useState<Message | null>(null)
  const [threadSearch, setThreadSearch] = useState('')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [showManage, setShowManage] = useState(false)
  const [renameDraft, setRenameDraft] = useState('')
  const [addSelection, setAddSelection] = useState<string[]>([])
  const [removingUserId, setRemovingUserId] = useState<string | null>(null)
  const [leaving, setLeaving] = useState(false)
  const [reportingMessage, setReportingMessage] = useState<Message | null>(
    null,
  )
  const [reportReason, setReportReason] = useState<ReportReason>('spam')
  const [reportDetail, setReportDetail] = useState('')
  const [reportError, setReportError] = useState('')

  const threadScrollRef = useRef<HTMLDivElement>(null)
  const [handledDeepLinkKey, setHandledDeepLinkKey] = useState<string | null>(
    null,
  )
  const [handledGroupLinkKey, setHandledGroupLinkKey] = useState<
    string | null
  >(null)
  const markedDeepLinkRef = useRef<string | null>(null)

  const data: MessagingData = useMemo(
    () => ({
      conversations: conversations.items,
      conversationParticipants: participants.items,
      messages: messages.items,
      messageReads: messageReads.items,
      privacySettings: privacy.items,
      groupMemberships: memberships.items,
      userBlocks: blocks.items,
      communityGroups: communityGroups.items,
      communityReports: reports.items,
    }),
    [
      conversations.items,
      participants.items,
      messages.items,
      messageReads.items,
      privacy.items,
      memberships.items,
      blocks.items,
      communityGroups.items,
      reports.items,
    ],
  )

  const actor =
    sessionProfileId !== null ? demoPersonById(sessionProfileId) : null
  const loading =
    conversations.loading ||
    participants.loading ||
    messages.loading ||
    messageReads.loading ||
    privacy.loading ||
    memberships.loading ||
    blocks.loading ||
    communityGroups.loading ||
    reports.loading
  const loadError =
    conversations.error ||
    participants.error ||
    messages.error ||
    messageReads.error ||
    privacy.error ||
    memberships.error ||
    blocks.error ||
    communityGroups.error ||
    reports.error
  const reload = () => {
    conversations.reload()
    participants.reload()
    messages.reload()
    messageReads.reload()
    privacy.reload()
    memberships.reload()
    blocks.reload()
    communityGroups.reload()
    reports.reload()
  }

  const allVisible = useMemo(
    () => visibleConversationsForUser(data, sessionProfileId),
    [data, sessionProfileId],
  )
  const searchResults = useMemo(
    () =>
      searchConversationsForUser(data, sessionProfileId, search, {
        includeArchived: true,
      }),
    [data, sessionProfileId, search],
  )
  const viewResults = searchResults.filter((result) =>
    view === 'archived' ? result.archived : !result.archived,
  )
  const inboxCount = allVisible.filter(
    (item) =>
      !conversationStateForUser(data, item.id, sessionProfileId)?.archived,
  ).length
  const archivedCount = allVisible.length - inboxCount
  const totalUnread = totalUnreadCountForUser(data, sessionProfileId)

  const selected: Conversation | null =
    allVisible.find((item) => item.id === selectedId) ?? null
  const selectedState = selected
    ? conversationStateForUser(data, selected.id, sessionProfileId)
    : null
  const selectedParticipants = selected
    ? activeParticipants(data, selected.id)
    : []
  const thread = selected
    ? (messagesForUser(data, selected.id, sessionProfileId) ?? [])
    : []
  const selectedBlocked =
    selected !== null &&
    conversationBlockedForUser(data, selected.id, sessionProfileId)
  // Le bloqueur voit l'avis explicite ; la personne bloquée ne voit
  // qu'un avis neutre, sans révélation du blocage.
  const selectedViewerBlocked =
    selected !== null &&
    viewerBlockedParticipant(data, selected.id, sessionProfileId)
  const selectedIsGroupAdmin =
    selected !== null &&
    isConversationAdmin(data, selected.id, sessionProfileId)
  const linkedGroup =
    selected?.communityGroupId != null
      ? (communityGroups.items.find(
          (group) => group.id === selected.communityGroupId,
        ) ?? null)
      : null

  const threadQuery = normalizeSearchText(threadSearch)
  const filteredThread =
    threadQuery === ''
      ? thread
      : thread.filter(
          (message) =>
            message.deletedAt == null &&
            normalizeSearchText(message.body).includes(threadQuery),
        )
  const visibleThread = filteredThread.slice(-visibleCount)
  const olderCount = filteredThread.length - visibleThread.length

  const myCommunityGroups = useMemo(
    () =>
      actor === null
        ? []
        : communityGroups.items.filter((group) =>
            isGroupMember(memberships.items, group.id, actor.id),
          ),
    [actor, communityGroups.items, memberships.items],
  )

  /** Exécute une mutation du service et affiche notice ou refus. */
  async function apply<T>(
    promise: Promise<MessagingResult<T>>,
    successNotice?: string,
  ): Promise<MessagingResult<T>> {
    setBusy(true)
    setErrorNotice('')
    try {
      const result = await promise
      if (result.ok) {
        if (successNotice) setNotice(successNotice)
      } else {
        setNotice('')
        setErrorNotice(messagingRefusalText(copy, result.reason))
      }
      return result
    } finally {
      setBusy(false)
    }
  }

  function selectConversation(
    conversationId: string,
    options?: { threadQuery?: string },
  ) {
    setSelectedId(conversationId)
    setMobileThread(true)
    setReplyTo(null)
    setEditingId(null)
    setShowManage(false)
    setAddSelection([])
    setThreadSearch(options?.threadQuery ?? '')
    setVisibleCount(PAGE_SIZE)
    // La sélection explicite vaut traitement du lien profond : sans
    // cela, la synchronisation d'URL ci-dessous réinitialiserait la
    // recherche dans le fil (clic depuis un résultat) ou afficherait
    // un refus transitoire le temps que les collections se rechargent
    // après une création.
    if (actor !== null) {
      setHandledDeepLinkKey(`${actor.id}:${conversationId}`)
      markedDeepLinkRef.current = `${actor.id}:${conversationId}`
    }
    setSearchParams({ conversation: conversationId }, { replace: true })
    // Ouvrir une conversation la marque comme lue (L4.6).
    void markConversationAsRead(sessionProfileId, conversationId)
  }

  // Lien profond ?conversation= (profil, annuaire, notification…) :
  // participant actif uniquement, sinon refus sans aucun contenu.
  // Ajustement d'état au rendu (pattern React) traité une seule fois
  // par (acteur, conversation) : un « marquer non lu » ultérieur
  // n'est donc pas annulé par les re-rendus.
  const deepLinkId = searchParams.get('conversation')
  const deepLinkKey =
    deepLinkId && actor !== null ? `${actor.id}:${deepLinkId}` : null
  if (
    deepLinkId &&
    actor !== null &&
    !loading &&
    handledDeepLinkKey !== deepLinkKey
  ) {
    setHandledDeepLinkKey(deepLinkKey)
    if (canAccessConversation(data, deepLinkId, actor.id)) {
      const state = conversationStateForUser(data, deepLinkId, actor.id)
      setView(state?.archived ? 'archived' : 'inbox')
      setSelectedId(deepLinkId)
      setMobileThread(true)
      setThreadSearch('')
      setVisibleCount(PAGE_SIZE)
    } else {
      setErrorNotice(copy.messages.refusals['not-participant'])
    }
  }
  // Ouvrir via le lien profond marque comme lu (effet externe seul).
  useEffect(() => {
    if (!deepLinkId || loading || actor === null) return
    const key = `${actor.id}:${deepLinkId}`
    if (markedDeepLinkRef.current === key) return
    if (!canAccessConversation(data, deepLinkId, actor.id)) return
    markedDeepLinkRef.current = key
    void markConversationAsRead(actor.id, deepLinkId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deepLinkId, loading, actor])

  // Lien depuis une page groupe Community :
  // ?communityGroup=<id> ouvre la création liée, membres actifs
  // éligibles pré-cochés (le service revérifie tout).
  const communityGroupParam = searchParams.get('communityGroup')
  const groupLinkKey =
    communityGroupParam && actor !== null
      ? `${actor.id}:${communityGroupParam}`
      : null
  if (
    communityGroupParam &&
    actor !== null &&
    !loading &&
    handledGroupLinkKey !== groupLinkKey
  ) {
    setHandledGroupLinkKey(groupLinkKey)
    const group = communityGroups.items.find(
      (item) => item.id === communityGroupParam,
    )
    if (!group) {
      setErrorNotice(copy.messages.refusals['community-group-not-found'])
    } else if (!isGroupMember(memberships.items, group.id, actor.id)) {
      setErrorNotice(copy.messages.refusals['not-community-group-member'])
    } else {
      const eligibleMembers = demoDirectoryPeople()
        .filter(
          (person) =>
            person.id !== actor.id &&
            isGroupMember(memberships.items, group.id, person.id) &&
            recipientEligibility(data, actor.id, person.id).eligible,
        )
        .map((person) => person.id)
      setNewMode('group')
      setLinkGroupId(group.id)
      setGroupTitle(group.name.slice(0, MAX_CONVERSATION_TITLE_LENGTH))
      setSelectedRecipients(eligibleMembers)
      setRecipientSearch('')
      setNewError('')
      setNewOpen(true)
    }
  }

  // L4.5 : regarder un fil vaut lecture de ses notifications
  // « nouveau message » (ouverture, lien profond, ou arrivée dans
  // un autre onglet du même navigateur pendant l'affichage).
  const unreadNotificationCount = selected
    ? notifications.items.filter(
        (item) =>
          item.userId === sessionProfileId &&
          item.type === 'message' &&
          item.targetType === 'conversation' &&
          item.targetId === selected.id &&
          !item.read,
      ).length
    : 0
  useEffect(() => {
    if (!selected || unreadNotificationCount === 0) return
    void markConversationNotificationsRead(sessionProfileId, selected.id)
  }, [selected, sessionProfileId, unreadNotificationCount])

  // Défilement en bas du fil à l'ouverture / à l'envoi.
  useEffect(() => {
    const node = threadScrollRef.current
    if (node && threadQuery === '') {
      node.scrollTop = node.scrollHeight
    }
  }, [selectedId, thread.length, threadQuery])

  function openNewMessage(mode: NewMode) {
    setNewMode(mode)
    setRecipientSearch('')
    setSelectedRecipients([])
    setGroupTitle('')
    setLinkGroupId('')
    setNewError('')
    setNewOpen(true)
  }

  function toggleRecipient(personId: string) {
    setNewError('')
    setSelectedRecipients((current) => {
      if (newMode === 'private') return [personId]
      return current.includes(personId)
        ? current.filter((id) => id !== personId)
        : [...current, personId]
    })
  }

  async function handleCreatePrivate() {
    if (selectedRecipients.length !== 1) {
      setNewError(copy.messages.groupNeedsTwo)
      return
    }
    setBusy(true)
    setNewError('')
    try {
      const result = await startPrivateConversation(
        sessionProfileId,
        selectedRecipients[0],
      )
      if (!result.ok) {
        setNewError(messagingRefusalText(copy, result.reason))
        return
      }
      setNewOpen(false)
      setView('inbox')
      setNotice(
        result.value.created
          ? copy.messages.createdNotice
          : copy.messages.reusedNotice,
      )
      selectConversation(result.value.conversation.id)
    } finally {
      setBusy(false)
    }
  }

  async function handleCreateGroup() {
    if (selectedRecipients.length < 2) {
      setNewError(copy.messages.groupNeedsTwo)
      return
    }
    if (!groupTitle.trim()) {
      setNewError(copy.messages.refusals['invalid-title'])
      return
    }
    setBusy(true)
    setNewError('')
    try {
      const result = await startGroupConversation(
        sessionProfileId,
        selectedRecipients,
        groupTitle,
        { communityGroupId: linkGroupId || null },
      )
      if (!result.ok) {
        const names = (result.ineligible ?? [])
          .map((item) => demoPersonById(item.userId)?.name ?? item.userId)
          .join(', ')
        setNewError(
          messagingRefusalText(copy, result.reason) +
            (names ? ` (${names})` : ''),
        )
        return
      }
      setNewOpen(false)
      setView('inbox')
      setNotice(copy.messages.groupCreatedNotice)
      selectConversation(result.value.conversation.id)
    } finally {
      setBusy(false)
    }
  }

  async function handleSend() {
    if (!selected || !draft.trim()) return
    const result = await apply(
      sendConversationMessage(sessionProfileId, selected.id, draft, {
        replyToId: replyTo?.id ?? null,
        // L4.5 : rédaction générique (expéditeur + contexte),
        // jamais le texte du message.
        notificationWording: {
          privateTitle: copy.notifications.producer.messagePrivateTitle,
          groupTitle: copy.notifications.producer.messageGroupTitle,
          body: copy.notifications.producer.messageBody,
        },
      }),
    )
    if (result.ok) {
      setDraft('')
      setReplyTo(null)
    }
  }

  async function handleEditSave() {
    if (!editingId || !editingBody.trim()) return
    const result = await apply(
      editConversationMessage(sessionProfileId, editingId, editingBody),
      copy.common.saved,
    )
    if (result.ok) setEditingId(null)
  }

  async function handleReportMessage() {
    if (!reportingMessage) return
    setBusy(true)
    setReportError('')
    try {
      const result = await reportConversationMessage(
        sessionProfileId,
        reportingMessage.id,
        reportReason,
        reportDetail,
      )
      if (!result.ok) {
        setReportError(messagingRefusalText(copy, result.reason))
        return
      }
      setReportingMessage(null)
      setReportDetail('')
      setErrorNotice('')
      setNotice(copy.community.reportSent)
    } finally {
      setBusy(false)
    }
  }

  const recipientCandidates = demoDirectoryPeople()
    .filter((person) => person.id !== sessionProfileId)
    .filter(
      (person) =>
        recipientSearch.trim() === '' ||
        normalizeSearchText(person.name).includes(
          normalizeSearchText(recipientSearch),
        ),
    )
    .map((person) => {
      const eligibility = recipientEligibility(
        data,
        sessionProfileId,
        person.id,
      )
      if (!eligibility.eligible) {
        return { person, eligible: false, reason: eligibility.reason }
      }
      if (
        newMode === 'group' &&
        linkGroupId &&
        !isGroupMember(memberships.items, linkGroupId, person.id)
      ) {
        return {
          person,
          eligible: false,
          reason: 'not-community-group-member' as const,
        }
      }
      return { person, eligible: true, reason: null }
    })

  const addCandidates =
    selected === null
      ? []
      : demoDirectoryPeople()
          .filter((person) => person.id !== sessionProfileId)
          .filter(
            (person) =>
              !selectedParticipants.some((row) => row.userId === person.id),
          )
          .map((person) => {
            const eligibility = recipientEligibility(
              data,
              sessionProfileId,
              person.id,
            )
            if (!eligibility.eligible) {
              return { person, eligible: false, reason: eligibility.reason }
            }
            if (
              selected.communityGroupId &&
              !isGroupMember(
                memberships.items,
                selected.communityGroupId,
                person.id,
              )
            ) {
              return {
                person,
                eligible: false,
                reason: 'not-community-group-member' as const,
              }
            }
            return { person, eligible: true, reason: null }
          })

  const participantChips = (conversation: Conversation) => (
    <span className="flex flex-wrap items-center gap-1.5">
      {activeParticipants(data, conversation.id).map((row) => (
        <span
          key={row.id}
          className="inline-flex flex-wrap items-center gap-1.5"
        >
          <span>{row.displayName}</span>
          <PersonRoleBadge userId={row.userId} />
          {conversation.type === 'group' && row.role === 'admin' ? (
            <Badge tone="navy">{copy.messages.conversationAdmin}</Badge>
          ) : null}
        </span>
      ))}
    </span>
  )

  const smallActionClass =
    'rounded-lg px-2 py-1 text-xs font-semibold text-campus-navy/60 hover:bg-campus-navy/5 hover:text-campus-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue disabled:opacity-50'

  return (
    <DemoPage
      title={copy.messages.title}
      description={copy.messages.description}
      actions={
        actor !== null ? (
          <>
            <Badge tone="teal">{copy.messages.internalLabel}</Badge>
            {totalUnread > 0 ? (
              <Badge tone="accent">
                {copy.messages.totalUnread.replace(
                  '{count}',
                  String(totalUnread),
                )}
              </Badge>
            ) : null}
            <Button onClick={() => openNewMessage('private')}>
              {copy.messages.newMessage}
            </Button>
          </>
        ) : (
          <Badge tone="teal">{copy.messages.internalLabel}</Badge>
        )
      }
    >
      <p
        role="note"
        className="rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-4 text-sm font-semibold leading-6 text-amber-900"
      >
        {copy.messages.demoNote}
      </p>
      <p
        role="note"
        className="mt-3 rounded-2xl border border-campus-blue/20 bg-campus-blue/5 px-5 py-3 text-sm leading-6 text-campus-navy"
      >
        {copy.messages.privacyNote} {copy.messages.statusNote}
      </p>

      {/* L4.8 : distinction interne / externe, aucun envoi d'email. */}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Card className="p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-campus-navy">
            <ChatIcon className="size-5 text-campus-blue" aria-hidden />
            {copy.messages.internalLabel}
          </p>
          <p className="mt-1.5 text-xs leading-5 text-campus-navy/65">
            {copy.messages.internalCardNote}
          </p>
        </Card>
        <Card className="p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-campus-navy">
            <MailIcon className="size-5 text-campus-navy/50" aria-hidden />
            {copy.messages.externalLabel}
          </p>
          <p className="mt-1.5 text-xs leading-5 text-campus-navy/65">
            {copy.messages.externalCardNote}
          </p>
          <p className="mt-1.5 text-xs leading-5 text-campus-navy/65">
            {copy.messages.externalVerifiedContact.replace(
              '{email}',
              OFFICIAL_UNIVERSITY_EMAIL,
            )}
          </p>
          <Link
            to="/modules/annuaire"
            className="mt-2 inline-block text-xs font-semibold text-campus-blue underline underline-offset-2 hover:text-campus-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
          >
            {copy.messages.openDirectory}
          </Link>
        </Card>
      </div>

      {notice ? (
        <p
          role="status"
          className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
        >
          {notice}
        </p>
      ) : null}
      {errorNotice ? (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700"
        >
          {errorNotice}
        </p>
      ) : null}

      {actor === null ? (
        <div className="mt-6">
          <DemoEmpty
            title={copy.messages.emptyConversations}
            description={copy.messages.loginNote}
          />
          {!isLoggedIn ? (
            <p className="mt-4 text-center">
              <Link
                to="/auth/login"
                className="inline-flex items-center rounded-xl bg-campus-blue px-4 py-2 text-sm font-semibold text-white hover:bg-campus-blue/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
              >
                {copy.messages.login}
              </Link>
            </p>
          ) : null}
        </div>
      ) : (
        <>
          <div className="mt-6">
            <DemoToolbar
              search={search}
              onSearchChange={setSearch}
              placeholder={copy.messages.searchPlaceholder}
              resultCount={viewResults.length}
              actions={
                <div
                  className="flex gap-1"
                  role="tablist"
                  aria-label={copy.messages.title}
                >
                  {(
                    [
                      ['inbox', copy.messages.inbox, inboxCount],
                      ['archived', copy.messages.archivedView, archivedCount],
                    ] as const
                  ).map(([value, label, count]) => (
                    <button
                      key={value}
                      type="button"
                      role="tab"
                      aria-selected={view === value}
                      onClick={() => setView(value)}
                      className={cn(
                        'rounded-xl px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue',
                        view === value
                          ? 'bg-campus-navy text-white'
                          : 'text-campus-navy/60 hover:bg-campus-navy/5',
                      )}
                    >
                      {label} ({count})
                    </button>
                  ))}
                </div>
              }
            />
          </div>

          <div className="mt-6">
            {loading ? (
              <DemoLoading />
            ) : loadError ? (
              <DemoError onRetry={reload} />
            ) : (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-[360px_1fr]">
                {/* ---- Liste des conversations (participations uniquement) ---- */}
                <Card
                  className={cn(
                    'min-w-0 p-3',
                    mobileThread && selected ? 'hidden lg:block' : '',
                  )}
                >
                  {viewResults.length === 0 ? (
                    <DemoEmpty
                      title={
                        search.trim()
                          ? copy.messages.emptySearch
                          : view === 'archived'
                            ? copy.messages.emptyArchived
                            : copy.messages.emptyConversations
                      }
                      description={
                        search.trim()
                          ? copy.messages.emptySearchText
                          : view === 'archived'
                            ? copy.messages.emptyArchivedText
                            : copy.messages.emptyConversationsText
                      }
                    />
                  ) : (
                    <ul
                      className="space-y-2"
                      aria-label={copy.messages.title}
                    >
                      {viewResults.map((result) => {
                        const conversation = result.conversation
                        const last = lastMessageSummaryForUser(
                          data,
                          conversation.id,
                          sessionProfileId,
                        )
                        const active = selected?.id === conversation.id
                        const title = conversationDisplayTitle(
                          data,
                          conversation,
                          sessionProfileId,
                        )
                        return (
                          <li
                            key={conversation.id}
                            className={cn(
                              'rounded-xl border',
                              active
                                ? 'border-campus-navy bg-campus-navy/5'
                                : 'border-campus-navy/10',
                            )}
                          >
                            <button
                              type="button"
                              aria-current={active || undefined}
                              onClick={() =>
                                selectConversation(conversation.id, {
                                  threadQuery:
                                    result.matchedMessageIds.length > 0
                                      ? search
                                      : '',
                                })
                              }
                              className="w-full rounded-t-xl px-3 py-3 text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                            >
                              <span className="flex flex-wrap items-center gap-1.5">
                                <span className="min-w-0 truncate text-sm font-bold text-campus-navy">
                                  {title}
                                </span>
                                <Badge tone="neutral">
                                  {conversation.type === 'group'
                                    ? copy.messages.groupType
                                    : copy.messages.privateType}
                                </Badge>
                                {result.archived ? (
                                  <Badge tone="accent">
                                    {copy.messages.archivedBadge}
                                  </Badge>
                                ) : null}
                                {result.muted ? (
                                  <Badge tone="neutral">
                                    {copy.messages.mutedBadge}
                                  </Badge>
                                ) : null}
                                {result.unreadCount > 0 ? (
                                  <Badge tone="accent" className="ms-auto">
                                    {copy.messages.unread.replace(
                                      '{count}',
                                      String(result.unreadCount),
                                    )}
                                  </Badge>
                                ) : null}
                              </span>
                              <span className="mt-1.5 block text-xs leading-5 text-campus-navy/60">
                                {participantChips(conversation)}
                              </span>
                              <span className="mt-1 block truncate text-xs text-campus-navy/55">
                                {last
                                  ? `${last.authorId === sessionProfileId ? copy.messages.you : last.author} : ${last.deleted ? (last.moderationRemoved ? copy.messages.deletedByModeration : copy.messages.deletedMessage) : (last.body ?? '')}`
                                  : copy.messages.emptyMessages}
                              </span>
                              <span className="mt-1 block text-[11px] text-campus-navy/45">
                                {formatDateTime(
                                  last?.createdAt ?? conversation.updatedAt,
                                  language,
                                )}
                                {result.matchedMessageIds.length > 0
                                  ? ` · ${copy.messages.matchedMessages.replace('{count}', String(result.matchedMessageIds.length))}`
                                  : ''}
                              </span>
                            </button>
                            <div className="flex flex-wrap gap-1 border-t border-campus-navy/10 px-2 py-1.5">
                              <button
                                type="button"
                                className={smallActionClass}
                                disabled={busy}
                                onClick={() =>
                                  void apply(
                                    setConversationArchivedForUser(
                                      sessionProfileId,
                                      conversation.id,
                                      !result.archived,
                                    ),
                                    copy.common.saved,
                                  )
                                }
                              >
                                {result.archived
                                  ? copy.messages.unarchive
                                  : copy.messages.archive}
                              </button>
                              <button
                                type="button"
                                className={smallActionClass}
                                disabled={busy}
                                onClick={() =>
                                  void apply(
                                    setConversationMutedForUser(
                                      sessionProfileId,
                                      conversation.id,
                                      !result.muted,
                                    ),
                                    copy.common.saved,
                                  )
                                }
                              >
                                {result.muted
                                  ? copy.messages.unmute
                                  : copy.messages.mute}
                              </button>
                              {result.unreadCount > 0 ? (
                                <button
                                  type="button"
                                  className={smallActionClass}
                                  disabled={busy}
                                  onClick={() =>
                                    void apply(
                                      markConversationAsRead(
                                        sessionProfileId,
                                        conversation.id,
                                      ),
                                      copy.common.saved,
                                    )
                                  }
                                >
                                  {copy.messages.markRead}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className={smallActionClass}
                                  disabled={busy}
                                  onClick={() =>
                                    void apply(
                                      markConversationAsUnread(
                                        sessionProfileId,
                                        conversation.id,
                                      ),
                                      copy.common.saved,
                                    )
                                  }
                                >
                                  {copy.messages.markUnread}
                                </button>
                              )}
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </Card>

                {/* ---- Fil de conversation ---- */}
                <Card
                  className={cn(
                    'flex min-h-[480px] min-w-0 flex-col p-5',
                    !selected || !mobileThread ? 'hidden lg:flex' : '',
                  )}
                >
                  {!selected || !selectedState ? (
                    <DemoEmpty description={copy.messages.selectConversation} />
                  ) : (
                    <>
                      <div className="border-b border-campus-navy/10 pb-3">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="mb-2 lg:hidden"
                          onClick={() => setMobileThread(false)}
                        >
                          ← {copy.messages.backToList}
                        </Button>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="min-w-0 truncate text-lg font-bold text-campus-navy">
                            {conversationDisplayTitle(
                              data,
                              selected,
                              sessionProfileId,
                            )}
                          </h2>
                          <Badge tone="neutral">
                            {selected.type === 'group'
                              ? copy.messages.groupType
                              : copy.messages.privateType}
                          </Badge>
                          {selectedState.archived ? (
                            <Badge tone="accent">
                              {copy.messages.archivedBadge}
                            </Badge>
                          ) : null}
                          {selectedState.muted ? (
                            <Badge tone="neutral">
                              {copy.messages.mutedBadge}
                            </Badge>
                          ) : null}
                          {selectedState.unreadCount > 0 ? (
                            <Badge tone="accent">
                              {copy.messages.unread.replace(
                                '{count}',
                                String(selectedState.unreadCount),
                              )}
                            </Badge>
                          ) : null}
                        </div>
                        <p className="mt-1.5 text-xs leading-5 text-campus-navy/60">
                          {copy.messages.participants} :{' '}
                          {participantChips(selected)}
                        </p>
                        {linkedGroup ? (
                          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-campus-navy/60">
                            <span>
                              {copy.messages.linkedCommunityGroup.replace(
                                '{group}',
                                linkedGroup.name,
                              )}
                            </span>
                            <Link
                              to={`/modules/community/groupes/${linkedGroup.id}`}
                              className="font-semibold text-campus-blue underline underline-offset-2 hover:text-campus-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                            >
                              {copy.messages.openCommunityGroup}
                            </Link>
                          </p>
                        ) : null}
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                              void apply(
                                setConversationArchivedForUser(
                                  sessionProfileId,
                                  selected.id,
                                  !selectedState.archived,
                                ),
                                copy.common.saved,
                              )
                            }
                          >
                            {selectedState.archived
                              ? copy.messages.unarchive
                              : copy.messages.archive}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                              void apply(
                                setConversationMutedForUser(
                                  sessionProfileId,
                                  selected.id,
                                  !selectedState.muted,
                                ),
                                copy.common.saved,
                              )
                            }
                          >
                            {selectedState.muted
                              ? copy.messages.unmute
                              : copy.messages.mute}
                          </Button>
                          {selectedState.unreadCount > 0 ? (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={busy}
                              onClick={() =>
                                void apply(
                                  markConversationAsRead(
                                    sessionProfileId,
                                    selected.id,
                                  ),
                                  copy.common.saved,
                                )
                              }
                            >
                              {copy.messages.markRead}
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={busy}
                              onClick={() =>
                                void apply(
                                  markConversationAsUnread(
                                    sessionProfileId,
                                    selected.id,
                                  ),
                                  copy.common.saved,
                                )
                              }
                            >
                              {copy.messages.markUnread}
                            </Button>
                          )}
                          {selected.type === 'group' ? (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                aria-expanded={showManage}
                                onClick={() => {
                                  setRenameDraft(selected.title)
                                  setShowManage((current) => !current)
                                }}
                              >
                                {copy.messages.manageGroup}
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-red-600 hover:bg-red-50"
                                disabled={busy}
                                onClick={() => setLeaving(true)}
                              >
                                {copy.messages.leaveGroup}
                              </Button>
                            </>
                          ) : null}
                        </div>
                      </div>

                      {selected.type === 'group' && showManage ? (
                        <section
                          aria-label={copy.messages.manageGroup}
                          className="mt-4 rounded-2xl border border-campus-navy/10 bg-campus-surface/60 p-4"
                        >
                          <h3 className="text-sm font-bold text-campus-navy">
                            {copy.messages.members}
                          </h3>
                          {!selectedIsGroupAdmin ? (
                            <p role="note" className="mt-1 text-xs leading-5 text-campus-navy/60">
                              {selectedParticipants.some(
                                (row) => row.role === 'admin',
                              )
                                ? copy.messages.onlyAdminManages
                                : copy.messages.seededMembersNote}
                            </p>
                          ) : null}
                          <ul className="mt-3 space-y-2">
                            {selectedParticipants.map((row) => (
                              <li
                                key={row.id}
                                className="flex flex-wrap items-center gap-2 rounded-xl bg-campus-white px-3 py-2 text-sm"
                              >
                                <span className="font-semibold text-campus-navy">
                                  {row.displayName}
                                </span>
                                <PersonRoleBadge userId={row.userId} />
                                <Badge
                                  tone={row.role === 'admin' ? 'navy' : 'neutral'}
                                >
                                  {row.role === 'admin'
                                    ? copy.messages.conversationAdmin
                                    : copy.messages.conversationMember}
                                </Badge>
                                <span className="text-xs text-campus-navy/50">
                                  {copy.messages.joinedOn.replace(
                                    '{date}',
                                    formatDateTime(row.joinedAt, language),
                                  )}
                                </span>
                                {selectedIsGroupAdmin && row.userId !== null ? (
                                  <span className="ms-auto flex flex-wrap gap-1">
                                    {row.role === 'member' ? (
                                      <button
                                        type="button"
                                        className={smallActionClass}
                                        disabled={busy}
                                        onClick={() =>
                                          void apply(
                                            setParticipantRole(
                                              sessionProfileId,
                                              selected.id,
                                              row.userId as string,
                                              'admin',
                                            ),
                                            copy.common.saved,
                                          )
                                        }
                                      >
                                        {copy.messages.promote}
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        className={smallActionClass}
                                        disabled={busy}
                                        onClick={() =>
                                          void apply(
                                            setParticipantRole(
                                              sessionProfileId,
                                              selected.id,
                                              row.userId as string,
                                              'member',
                                            ),
                                            copy.common.saved,
                                          )
                                        }
                                      >
                                        {copy.messages.demote}
                                      </button>
                                    )}
                                    {row.userId !== sessionProfileId ? (
                                      <button
                                        type="button"
                                        className={cn(
                                          smallActionClass,
                                          'text-red-600 hover:bg-red-50 hover:text-red-700',
                                        )}
                                        disabled={busy}
                                        onClick={() =>
                                          setRemovingUserId(row.userId)
                                        }
                                      >
                                        {copy.messages.removeMember}
                                      </button>
                                    ) : null}
                                  </span>
                                ) : null}
                              </li>
                            ))}
                          </ul>

                          {selectedIsGroupAdmin ? (
                            <>
                              <form
                                className="mt-4 flex flex-col gap-2 sm:flex-row"
                                onSubmit={(event) => {
                                  event.preventDefault()
                                  void apply(
                                    renameConversation(
                                      sessionProfileId,
                                      selected.id,
                                      renameDraft,
                                    ),
                                    copy.common.saved,
                                  )
                                }}
                              >
                                <label
                                  htmlFor="conversation-rename"
                                  className="sr-only"
                                >
                                  {copy.messages.groupTitle}
                                </label>
                                <input
                                  id="conversation-rename"
                                  type="text"
                                  value={renameDraft}
                                  maxLength={MAX_CONVERSATION_TITLE_LENGTH}
                                  onChange={(event) =>
                                    setRenameDraft(event.target.value)
                                  }
                                  className="w-full flex-1 rounded-xl border border-campus-navy/15 bg-campus-white px-3.5 py-2.5 text-sm text-campus-navy shadow-sm outline-none focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
                                />
                                <Button type="submit" variant="outline" disabled={busy}>
                                  {copy.messages.rename}
                                </Button>
                              </form>

                              <h4 className="mt-4 text-sm font-bold text-campus-navy">
                                {copy.messages.addMember}
                              </h4>
                              <p className="mt-1 text-xs leading-5 text-campus-navy/60">
                                {copy.messages.recipientsNote}
                              </p>
                              {addCandidates.length === 0 ? (
                                <p className="mt-2 text-sm text-campus-navy/55">
                                  {copy.messages.noRecipients}
                                </p>
                              ) : (
                                <ul className="mt-2 space-y-2">
                                  {addCandidates.map(({ person, eligible, reason }) => (
                                    <li key={person.id}>
                                      <label
                                        className={cn(
                                          'flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2.5 text-sm',
                                          eligible
                                            ? 'cursor-pointer border-campus-navy/10 bg-campus-white'
                                            : 'border-campus-navy/10 bg-campus-surface text-campus-navy/50',
                                        )}
                                      >
                                        <input
                                          type="checkbox"
                                          disabled={!eligible}
                                          checked={addSelection.includes(person.id)}
                                          onChange={() =>
                                            setAddSelection((current) =>
                                              current.includes(person.id)
                                                ? current.filter((id) => id !== person.id)
                                                : [...current, person.id],
                                            )
                                          }
                                          className="size-4 rounded border-campus-navy/25 text-campus-blue focus:ring-campus-blue"
                                        />
                                        <span className="font-semibold">{person.name}</span>
                                        <PersonRoleBadge userId={person.id} />
                                        {!eligible && reason ? (
                                          <span className="text-xs text-red-600">
                                            {messagingRefusalText(copy, reason)}
                                          </span>
                                        ) : null}
                                      </label>
                                    </li>
                                  ))}
                                </ul>
                              )}
                              <Button
                                className="mt-3"
                                size="sm"
                                disabled={busy || addSelection.length === 0}
                                onClick={() =>
                                  void (async () => {
                                    const result = await apply(
                                      addParticipantsToConversation(
                                        sessionProfileId,
                                        selected.id,
                                        addSelection,
                                      ),
                                      copy.common.saved,
                                    )
                                    if (result.ok) setAddSelection([])
                                  })()
                                }
                              >
                                {copy.messages.addSelected}
                              </Button>
                            </>
                          ) : null}
                        </section>
                      ) : null}

                      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                        <label htmlFor="thread-search" className="sr-only">
                          {copy.messages.threadSearchPlaceholder}
                        </label>
                        <input
                          id="thread-search"
                          type="search"
                          value={threadSearch}
                          placeholder={copy.messages.threadSearchPlaceholder}
                          onChange={(event) => {
                            setThreadSearch(event.target.value)
                            setVisibleCount(PAGE_SIZE)
                          }}
                          className="w-full flex-1 rounded-xl border border-campus-navy/15 bg-campus-white px-3.5 py-2.5 text-sm text-campus-navy shadow-sm outline-none placeholder:text-campus-navy/35 focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
                        />
                        {threadSearch.trim() ? (
                          <>
                            <p aria-live="polite" className="text-xs font-semibold text-campus-navy/55">
                              {copy.messages.threadSearchResults.replace(
                                '{count}',
                                String(filteredThread.length),
                              )}
                            </p>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setThreadSearch('')}
                            >
                              {copy.messages.clearSearch}
                            </Button>
                          </>
                        ) : null}
                      </div>

                      <div
                        ref={threadScrollRef}
                        className="min-h-0 flex-1 overflow-y-auto py-4"
                      >
                        {thread.length === 0 ? (
                          <DemoEmpty description={copy.messages.emptyMessages} />
                        ) : filteredThread.length === 0 ? (
                          <DemoEmpty description={copy.messages.noThreadResults} />
                        ) : (
                          <>
                            {olderCount > 0 ? (
                              <p className="mb-3 text-center">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() =>
                                    setVisibleCount(
                                      (current) => current + PAGE_SIZE,
                                    )
                                  }
                                >
                                  {copy.messages.loadOlder.replace(
                                    '{count}',
                                    String(olderCount),
                                  )}
                                </Button>
                              </p>
                            ) : null}
                            <ul className="space-y-3">
                              {visibleThread.map((message) => {
                                const mine =
                                  message.authorId != null &&
                                  message.authorId === sessionProfileId
                                const deleted = message.deletedAt != null
                                const quoted = quotedMessageForUser(
                                  data,
                                  message,
                                  sessionProfileId,
                                )
                                const status = effectiveMessageStatus(
                                  data,
                                  message,
                                )
                                const unreadForMe =
                                  !mine &&
                                  !deleted &&
                                  sessionProfileId !== null &&
                                  !isMessageReadBy(
                                    data,
                                    message.id,
                                    sessionProfileId,
                                  )
                                const canAct =
                                  !deleted &&
                                  !selectedBlocked &&
                                  !selectedState.archived
                                const alreadyReported = reports.items.some(
                                  (report) =>
                                    report.targetType === 'message' &&
                                    report.targetId === message.id &&
                                    report.reporterId === sessionProfileId &&
                                    report.status === 'open',
                                )
                                return (
                                  <li
                                    key={message.id}
                                    className={cn(
                                      'flex',
                                      mine ? 'justify-end' : 'justify-start',
                                    )}
                                  >
                                    <div
                                      className={cn(
                                        'max-w-[88%] rounded-2xl px-4 py-2.5 sm:max-w-[72%]',
                                        mine
                                          ? 'rounded-br-md bg-campus-navy text-white'
                                          : 'rounded-bl-md bg-campus-surface text-campus-navy',
                                      )}
                                    >
                                      <p className="flex flex-wrap items-center gap-1.5 text-xs font-bold opacity-80">
                                        <span>
                                          {mine
                                            ? copy.messages.you
                                            : message.author}
                                        </span>
                                        <PersonRoleBadge
                                          userId={message.authorId}
                                        />
                                        <span>
                                          ·{' '}
                                          {formatDateTime(
                                            message.createdAt,
                                            language,
                                          )}
                                        </span>
                                        {message.editedAt && !deleted ? (
                                          <span>· {copy.messages.edited}</span>
                                        ) : null}
                                      </p>
                                      {quoted ? (
                                        <blockquote
                                          className={cn(
                                            'mt-2 rounded-xl border-s-4 px-3 py-2 text-xs leading-5',
                                            mine
                                              ? 'border-white/50 bg-white/10'
                                              : 'border-campus-blue/50 bg-campus-white',
                                          )}
                                        >
                                          <span className="font-bold">
                                            {quoted.authorId ===
                                            sessionProfileId
                                              ? copy.messages.you
                                              : quoted.author}
                                          </span>
                                          <span className="block">
                                            {quoted.deletedAt != null
                                              ? quoted.moderationRemovedAt !=
                                                null
                                                ? copy.messages
                                                    .deletedByModeration
                                                : copy.messages.deletedMessage
                                              : quoted.body}
                                          </span>
                                        </blockquote>
                                      ) : null}
                                      {deleted ? (
                                        <p className="mt-1 text-sm italic leading-6 opacity-70">
                                          {message.moderationRemovedAt != null
                                            ? copy.messages.deletedByModeration
                                            : copy.messages.deletedMessage}
                                        </p>
                                      ) : editingId === message.id ? (
                                        <form
                                          className="mt-2 space-y-2"
                                          onSubmit={(event) => {
                                            event.preventDefault()
                                            void handleEditSave()
                                          }}
                                        >
                                          <label
                                            htmlFor={`edit-${message.id}`}
                                            className="sr-only"
                                          >
                                            {copy.common.edit}
                                          </label>
                                          <textarea
                                            id={`edit-${message.id}`}
                                            value={editingBody}
                                            rows={2}
                                            maxLength={MAX_MESSAGE_LENGTH}
                                            onChange={(event) =>
                                              setEditingBody(event.target.value)
                                            }
                                            className="w-full rounded-xl border border-campus-navy/15 bg-campus-white px-3 py-2 text-sm text-campus-navy outline-none focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
                                          />
                                          <span className="flex gap-2">
                                            <Button
                                              type="submit"
                                              size="sm"
                                              disabled={
                                                busy || !editingBody.trim()
                                              }
                                            >
                                              {copy.common.save}
                                            </Button>
                                            <Button
                                              variant="ghost"
                                              size="sm"
                                              className={
                                                mine
                                                  ? 'text-white hover:bg-white/10'
                                                  : ''
                                              }
                                              onClick={() => setEditingId(null)}
                                            >
                                              {copy.common.cancel}
                                            </Button>
                                          </span>
                                        </form>
                                      ) : (
                                        <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6">
                                          <HighlightedText
                                            text={message.body}
                                            query={threadSearch}
                                          />
                                        </p>
                                      )}
                                      <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold opacity-70">
                                        {mine && !deleted ? (
                                          <span>
                                            {status === 'read'
                                              ? copy.messages.statusRead
                                              : status === 'delivered'
                                                ? copy.messages.statusDelivered
                                                : copy.messages.statusSent}
                                          </span>
                                        ) : null}
                                        {unreadForMe ? (
                                          <span>{copy.notifications.unread}</span>
                                        ) : null}
                                      </p>
                                      {canAct ? (
                                        <p className="mt-1.5 flex flex-wrap gap-1">
                                          <button
                                            type="button"
                                            className={cn(
                                              smallActionClass,
                                              mine
                                                ? 'text-white/80 hover:bg-white/10 hover:text-white'
                                                : '',
                                            )}
                                            onClick={() => setReplyTo(message)}
                                          >
                                            {copy.messages.reply}
                                          </button>
                                          {mine ? (
                                            <>
                                              <button
                                                type="button"
                                                className={cn(
                                                  smallActionClass,
                                                  'text-white/80 hover:bg-white/10 hover:text-white',
                                                )}
                                                onClick={() => {
                                                  setEditingId(message.id)
                                                  setEditingBody(message.body)
                                                }}
                                              >
                                                {copy.common.edit}
                                              </button>
                                              <button
                                                type="button"
                                                className={cn(
                                                  smallActionClass,
                                                  'text-red-200 hover:bg-white/10 hover:text-red-100',
                                                )}
                                                onClick={() =>
                                                  setDeletingMessage(message)
                                                }
                                              >
                                                {copy.common.delete}
                                              </button>
                                            </>
                                          ) : null}
                                        </p>
                                      ) : null}
                                      {!mine && !deleted ? (
                                        <p className="mt-1.5 flex flex-wrap gap-1">
                                          {alreadyReported ? (
                                            <span className="px-2 py-1 text-xs font-semibold opacity-70">
                                              {copy.messages.alreadyReported}
                                            </span>
                                          ) : (
                                            <button
                                              type="button"
                                              className={smallActionClass}
                                              disabled={busy}
                                              onClick={() => {
                                                setReportReason('spam')
                                                setReportDetail('')
                                                setReportError('')
                                                setReportingMessage(message)
                                              }}
                                            >
                                              {copy.messages.reportMessage}
                                            </button>
                                          )}
                                        </p>
                                      ) : null}
                                    </div>
                                  </li>
                                )
                              })}
                            </ul>
                          </>
                        )}
                      </div>

                      {selectedBlocked ? (
                        <p
                          role="note"
                          className="mt-2 rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-4 text-sm font-semibold leading-6 text-amber-900"
                        >
                          {selectedViewerBlocked
                            ? copy.blocking.conversationNotice
                            : copy.blocking.conversationNoticeBlocked}
                        </p>
                      ) : selectedState.archived ? (
                        <div
                          role="note"
                          className="mt-2 rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-4 text-sm font-semibold leading-6 text-amber-900"
                        >
                          <p>{copy.messages.archivedNotice}</p>
                          <Button
                            className="mt-2"
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                              void apply(
                                setConversationArchivedForUser(
                                  sessionProfileId,
                                  selected.id,
                                  false,
                                ),
                                copy.common.saved,
                              )
                            }
                          >
                            {copy.messages.unarchive}
                          </Button>
                        </div>
                      ) : (
                        <form
                          className="mt-2 border-t border-campus-navy/10 pt-4"
                          onSubmit={(event) => {
                            event.preventDefault()
                            void handleSend()
                          }}
                        >
                          {replyTo ? (
                            <div className="mb-2 flex flex-wrap items-start gap-2 rounded-xl border-s-4 border-campus-blue/50 bg-campus-surface px-3 py-2 text-xs leading-5 text-campus-navy/70">
                              <p className="min-w-0 flex-1">
                                <span className="font-bold">
                                  {copy.messages.replyingTo.replace(
                                    '{name}',
                                    replyTo.authorId === sessionProfileId
                                      ? copy.messages.you
                                      : replyTo.author,
                                  )}
                                </span>
                                <span className="block truncate">
                                  {replyTo.body}
                                </span>
                              </p>
                              <button
                                type="button"
                                className={smallActionClass}
                                onClick={() => setReplyTo(null)}
                              >
                                {copy.messages.cancelReply}
                              </button>
                            </div>
                          ) : null}
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                            <div className="min-w-0 flex-1">
                              <label htmlFor="message-draft" className="sr-only">
                                {copy.messages.placeholder}
                              </label>
                              <textarea
                                id="message-draft"
                                value={draft}
                                rows={2}
                                maxLength={MAX_MESSAGE_LENGTH}
                                placeholder={copy.messages.placeholder}
                                onChange={(event) =>
                                  setDraft(event.target.value)
                                }
                                className="w-full rounded-xl border border-campus-navy/15 bg-campus-white px-3.5 py-2.5 text-sm text-campus-navy shadow-sm outline-none placeholder:text-campus-navy/35 focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
                              />
                              <p className="mt-1 text-end text-[11px] text-campus-navy/45">
                                {draft.length}/{MAX_MESSAGE_LENGTH}
                              </p>
                            </div>
                            <Button
                              type="submit"
                              disabled={busy || !draft.trim()}
                            >
                              {copy.messages.send}
                            </Button>
                          </div>
                        </form>
                      )}
                    </>
                  )}
                </Card>
              </div>
            )}
          </div>

          {/* ---- Nouveau message ---- */}
          <Modal
            open={newOpen}
            title={copy.messages.newMessage}
            description={copy.messages.recipientsNote}
            onClose={() => setNewOpen(false)}
            closeLabel={copy.common.close}
            footer={
              <>
                <Button variant="outline" onClick={() => setNewOpen(false)}>
                  {copy.common.cancel}
                </Button>
                {newMode === 'private' ? (
                  <Button
                    disabled={busy || selectedRecipients.length !== 1}
                    onClick={() => void handleCreatePrivate()}
                  >
                    {copy.messages.openConversation}
                  </Button>
                ) : (
                  <Button
                    disabled={
                      busy ||
                      selectedRecipients.length < 2 ||
                      !groupTitle.trim()
                    }
                    onClick={() => void handleCreateGroup()}
                  >
                    {copy.messages.createGroup}
                  </Button>
                )}
              </>
            }
          >
            <div
              className="flex gap-1"
              role="tablist"
              aria-label={copy.messages.newMessage}
            >
              {(
                [
                  ['private', copy.messages.newPrivate],
                  ['group', copy.messages.newGroup],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  role="tab"
                  aria-selected={newMode === mode}
                  onClick={() => {
                    setNewMode(mode)
                    setSelectedRecipients([])
                    setNewError('')
                  }}
                  className={cn(
                    'rounded-xl px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue',
                    newMode === mode
                      ? 'bg-campus-navy text-white'
                      : 'text-campus-navy/60 hover:bg-campus-navy/5',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            {newMode === 'group' ? (
              <div className="mt-4 space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="group-conversation-title"
                    className="block text-sm font-semibold text-campus-navy"
                  >
                    {copy.messages.groupTitle}
                  </label>
                  <input
                    id="group-conversation-title"
                    type="text"
                    value={groupTitle}
                    maxLength={MAX_CONVERSATION_TITLE_LENGTH}
                    placeholder={copy.messages.groupTitlePlaceholder}
                    onChange={(event) => setGroupTitle(event.target.value)}
                    className="w-full rounded-xl border border-campus-navy/15 bg-campus-white px-3.5 py-2.5 text-sm text-campus-navy shadow-sm outline-none placeholder:text-campus-navy/35 focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
                  />
                </div>
                <div>
                  <SelectField
                    label={copy.messages.communityGroupLink}
                    value={linkGroupId}
                    onChange={(event) => {
                      setLinkGroupId(event.target.value)
                      setSelectedRecipients((current) =>
                        current.filter(
                          (id) =>
                            !event.target.value ||
                            isGroupMember(
                              memberships.items,
                              event.target.value,
                              id,
                            ),
                        ),
                      )
                    }}
                    options={[
                      { value: '', label: copy.messages.noCommunityGroupLink },
                      ...myCommunityGroups.map((group) => ({
                        value: group.id,
                        label: group.name,
                      })),
                    ]}
                  />
                  <p className="mt-1 text-xs leading-5 text-campus-navy/55">
                    {copy.messages.communityGroupLinkNote}
                  </p>
                </div>
                <p className="text-xs font-semibold text-campus-navy/55">
                  {copy.messages.groupNeedsTwo}
                </p>
              </div>
            ) : null}

            <div className="mt-4 space-y-1.5">
              <label
                htmlFor="recipient-search"
                className="block text-sm font-semibold text-campus-navy"
              >
                {copy.messages.recipients}
              </label>
              <input
                id="recipient-search"
                type="search"
                value={recipientSearch}
                placeholder={copy.messages.recipientSearchPlaceholder}
                onChange={(event) => setRecipientSearch(event.target.value)}
                className="w-full rounded-xl border border-campus-navy/15 bg-campus-white px-3.5 py-2.5 text-sm text-campus-navy shadow-sm outline-none placeholder:text-campus-navy/35 focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
              />
            </div>
            {recipientCandidates.length === 0 ? (
              <p className="mt-3 text-sm text-campus-navy/55">
                {copy.messages.noRecipients}
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {recipientCandidates.map(({ person, eligible, reason }) => (
                  <li key={person.id}>
                    <label
                      className={cn(
                        'flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2.5 text-sm',
                        eligible
                          ? 'cursor-pointer border-campus-navy/10 bg-campus-white'
                          : 'border-campus-navy/10 bg-campus-surface text-campus-navy/50',
                        selectedRecipients.includes(person.id)
                          ? 'border-campus-blue bg-campus-blue/5'
                          : '',
                      )}
                    >
                      <input
                        type={newMode === 'private' ? 'radio' : 'checkbox'}
                        name="message-recipient"
                        disabled={!eligible}
                        checked={selectedRecipients.includes(person.id)}
                        onChange={() => toggleRecipient(person.id)}
                        className="size-4 border-campus-navy/25 text-campus-blue focus:ring-campus-blue"
                      />
                      <span className="font-semibold">{person.name}</span>
                      <PersonRoleBadge userId={person.id} />
                      {!eligible && reason ? (
                        <span className="text-xs text-red-600">
                          {messagingRefusalText(copy, reason)}
                        </span>
                      ) : null}
                    </label>
                  </li>
                ))}
              </ul>
            )}
            {newError ? (
              <p role="alert" className="mt-3 text-sm font-medium text-red-600">
                {newError}
              </p>
            ) : null}
          </Modal>

          <Modal
            open={reportingMessage !== null}
            title={copy.messages.reportMessage}
            description={copy.messages.reportMessageNote}
            onClose={() => setReportingMessage(null)}
            closeLabel={copy.common.close}
            footer={
              <>
                <Button
                  variant="outline"
                  onClick={() => setReportingMessage(null)}
                >
                  {copy.common.cancel}
                </Button>
                <Button
                  disabled={busy}
                  onClick={() => void handleReportMessage()}
                >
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
                maxLength={MAX_REPORT_DETAIL_LENGTH}
                placeholder={copy.community.reportDetailPlaceholder}
                onChange={(event) => setReportDetail(event.target.value)}
              />
              {reportError ? (
                <p role="alert" className="text-sm font-medium text-red-600">
                  {reportError}
                </p>
              ) : null}
            </div>
          </Modal>

          <ConfirmDialog
            open={deletingMessage !== null}
            title={copy.messages.deleteConfirmTitle}
            description={copy.messages.deleteConfirmText}
            confirmLabel={copy.common.delete}
            onCancel={() => setDeletingMessage(null)}
            onConfirm={() => {
              const target = deletingMessage
              setDeletingMessage(null)
              if (target) {
                void apply(
                  deleteConversationMessage(sessionProfileId, target.id),
                  copy.common.saved,
                )
              }
            }}
          />
          <ConfirmDialog
            open={removingUserId !== null}
            title={copy.messages.removeConfirmTitle}
            description={copy.messages.removeConfirmText.replace(
              '{name}',
              removingUserId
                ? (demoPersonById(removingUserId)?.name ?? '')
                : '',
            )}
            confirmLabel={copy.messages.removeMember}
            onCancel={() => setRemovingUserId(null)}
            onConfirm={() => {
              const target = removingUserId
              setRemovingUserId(null)
              if (target && selected) {
                void apply(
                  removeParticipantFromConversation(
                    sessionProfileId,
                    selected.id,
                    target,
                  ),
                  copy.common.saved,
                )
              }
            }}
          />
          <ConfirmDialog
            open={leaving}
            title={copy.messages.leaveConfirmTitle}
            description={copy.messages.leaveConfirmText}
            confirmLabel={copy.messages.leaveGroup}
            onCancel={() => setLeaving(false)}
            onConfirm={() => {
              setLeaving(false)
              if (!selected) return
              void (async () => {
                const result = await apply(
                  leaveGroupConversation(sessionProfileId, selected.id),
                  copy.common.saved,
                )
                if (result.ok) {
                  setSelectedId(null)
                  setMobileThread(false)
                  setShowManage(false)
                }
              })()
            }}
          />
        </>
      )}
    </DemoPage>
  )
}


export default function MessagesPage() {
  const { language } = useDemoCopy()
  const copy = messagingCopy[language]
  // Lot E cut-over: real mode serves the Supabase messaging
  // (participants only, no admin read path, SQL 15), never the demo
  // store. Demo Mode keeps the labelled local demo unchanged.
  if (isRealModule('messaging')) {
    return (
      <RealPage title={copy.title} description={copy.description}>
        <RealMessages />
      </RealPage>
    )
  }
  return <DemoMessagesPage />
}
