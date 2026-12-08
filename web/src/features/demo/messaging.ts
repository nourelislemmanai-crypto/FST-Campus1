import { DEMO_STUDENT_PERSONAS, DEMO_USERS } from '../auth/demoUsers'
import {
  canMessageUser,
  demoDirectoryPeople,
  isBlockedBy,
  isGroupMember,
  lookupDemoProfile,
} from './groups'
import type { DirectoryPerson } from './groups'
import type {
  CommunityReport,
  Conversation,
  ConversationParticipant,
  DemoDatabase,
  Message,
  MessageRead,
  MessageStatus,
  ReportReason,
} from './types'
import { createId } from './utils'

/**
 * Lot 4 (L4.1/L4.2/L4.3) — couche données messagerie interne (démo).
 *
 * Fonctions PURES sur un instantané `MessagingData` : aucun React,
 * aucun accès direct au store/localStorage. Les mutations modifient
 * le brouillon passé en paramètre (le service
 * `messagingService.ts` les exécute dans une transaction du store
 * démo) et retournent un résultat explicite — jamais d'échec
 * silencieux, jamais de modification partielle : toutes les gardes
 * sont vérifiées AVANT la première écriture du brouillon.
 *
 * Règles appliquées ici (doc Lot 4 + décisions antérieures) :
 * - Participants uniquement (L4.7) : lire/envoyer/archiver exige une
 *   ligne `conversationParticipants` ACTIVE. L'Admin démo non
 *   participant n'a AUCUN accès au contenu — aucun passe-droit de
 *   rôle n'existe dans ce module, et il n'en existera pas (règle
 *   produit permanente, pas une limite technique).
 * - Destinataires = personnes existantes de l'annuaire démo
 *   uniquement (jamais un nom de club, D15 ; jamais soi-même),
 *   blocage dans les DEUX sens (L3.6) et `whoCanMessage` (L3.4)
 *   vérifiés avant création/ajout. Aucune restriction de rôle
 *   supplémentaire : étudiant↔enseignant↔admin sont autorisés,
 *   seuls le blocage et la confidentialité ferment le contact.
 * - D14/D17 : le contenu seedé sans propriétaire (`authorId` /
 *   `createdBy` null, participant `userId` null) est en lecture
 *   seule — aucun edit/delete/retrait/renommage, pour personne.
 * - Honnêteté Voie A : tout vit dans le localStorage de CE
 *   navigateur. `delivered` = ligne stockée localement, visible
 *   dans ce navigateur uniquement ; aucun temps réel, aucun envoi
 *   externe, aucune pièce jointe (type seul, voir `types.ts`).
 * - Notifications de nouveaux messages (L4.5) :
 *   `messageNotificationRecipients` calcule ici les destinataires
 *   (participants actifs, hors expéditeur, hors muets, hors
 *   blocages) ; la rédaction et l'écriture transactionnelle sont
 *   dans `notifications.ts` / `messagingService.ts`. Le texte du
 *   message n'entre JAMAIS dans une notification.
 * - Signalement de message (L4.7) : `reportMessage` écrit un
 *   signalement `targetType: 'message'` portant le seul snapshot
 *   minimal du message signalé. La file de modération ne charge
 *   jamais les conversations : un Admin non participant ne voit
 *   que ce snapshot, rien d'autre du fil.
 */

/** Longueur maximale d'un message (alignée sur le compositeur actuel). */
export const MAX_MESSAGE_LENGTH = 500

/** Longueur maximale du nom d'une conversation de groupe. */
export const MAX_CONVERSATION_TITLE_LENGTH = 80

/** Collections lues/écrites par la messagerie (instantané du store). */
export type MessagingData = Pick<
  DemoDatabase,
  | 'conversations'
  | 'conversationParticipants'
  | 'messages'
  | 'messageReads'
  | 'privacySettings'
  | 'groupMemberships'
  | 'userBlocks'
  | 'communityGroups'
  | 'communityReports'
>

export type MessagingRefusal =
  | 'not-authenticated'
  | 'unknown-person'
  | 'self'
  | 'blocked'
  | 'privacy-closed'
  | 'conversation-not-found'
  | 'message-not-found'
  | 'not-participant'
  | 'not-conversation-admin'
  | 'not-group-conversation'
  | 'already-participant'
  | 'last-admin'
  | 'invalid-title'
  | 'invalid-body'
  | 'reply-target-invalid'
  | 'not-author'
  | 'message-deleted'
  | 'own-message'
  | 'duplicate-report'
  | 'invalid-report-reason'
  | 'community-group-not-found'
  | 'not-community-group-member'
  | 'too-few-participants'

export interface IneligibleRecipient {
  userId: string
  reason: MessagingRefusal
}

export type MessagingResult<T> =
  | { ok: true; value: T }
  | { ok: false; reason: MessagingRefusal; ineligible?: IneligibleRecipient[] }

export interface MessagingOptions {
  /** Horodatage ISO complet injectable (tests / déterminisme). */
  now?: string
  /** Fabrique d'id injectable (tests / déterminisme). */
  idFactory?: (prefix: string) => string
}

function fail<T>(
  reason: MessagingRefusal,
  ineligible?: IneligibleRecipient[],
): MessagingResult<T> {
  return ineligible ? { ok: false, reason, ineligible } : { ok: false, reason }
}

function nowIso(options?: MessagingOptions): string {
  return options?.now ?? new Date().toISOString()
}

function nextId(options: MessagingOptions | undefined, prefix: string): string {
  return options?.idFactory ? options.idFactory(prefix) : createId(prefix)
}

function normalizeName(name: string): string {
  return name.trim().toLowerCase()
}

/** Recherche insensible à la casse et aux accents (FR), arabe inchangé. */
function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

/**
 * Résout un nom affiché legacy vers un id de persona démo, ou `null`
 * si aucun persona ne porte ce nom (« Étudiant démo » : aucun id
 * stable, on n'invente pas d'identité). Les personas étudiants B/C
 * partagent l'id `demo-student` (voir `demoUsers.ts`).
 */
export function resolveDemoPersonIdByName(name: string): string | null {
  const wanted = normalizeName(name)
  const profiles = [
    ...Object.values(DEMO_USERS),
    ...Object.values(DEMO_STUDENT_PERSONAS),
  ]
  return (
    profiles.find((profile) => normalizeName(profile.full_name) === wanted)
      ?.id ?? null
  )
}

/** Personne de l'annuaire démo par id, ou `null` (id inconnu). */
export function demoPersonById(userId: string): DirectoryPerson | null {
  return demoDirectoryPeople().find((person) => person.id === userId) ?? null
}

// ---------------------------------------------------------------------------
// Participants / accès (L4.7 : participants actifs uniquement)
// ---------------------------------------------------------------------------

/** Lignes participantes d'une conversation (actives et parties). */
export function conversationParticipantRows(
  data: MessagingData,
  conversationId: string,
): ConversationParticipant[] {
  return data.conversationParticipants.filter(
    (row) => row.conversationId === conversationId,
  )
}

/** Participants ACTIFS (leftAt absent) d'une conversation. */
export function activeParticipants(
  data: MessagingData,
  conversationId: string,
): ConversationParticipant[] {
  return conversationParticipantRows(data, conversationId).filter(
    (row) => row.leftAt == null,
  )
}

/** Ligne d'un utilisateur connu dans une conversation, ou `null`. */
export function participantRowForUser(
  data: MessagingData,
  conversationId: string,
  userId: string | null | undefined,
): ConversationParticipant | null {
  if (!userId) return null
  return (
    data.conversationParticipants.find(
      (row) => row.conversationId === conversationId && row.userId === userId,
    ) ?? null
  )
}

/** Vrai si l'utilisateur est participant ACTIF de la conversation. */
export function isActiveParticipant(
  data: MessagingData,
  conversationId: string,
  userId: string | null | undefined,
): boolean {
  const row = participantRowForUser(data, conversationId, userId)
  return row !== null && row.leftAt == null
}

/** Vrai si l'utilisateur est admin ACTIF de la conversation. */
export function isConversationAdmin(
  data: MessagingData,
  conversationId: string,
  userId: string | null | undefined,
): boolean {
  const row = participantRowForUser(data, conversationId, userId)
  return row !== null && row.leftAt == null && row.role === 'admin'
}

/**
 * Garde d'accès unique (L4.7) : participant actif uniquement.
 * Visiteur, non-participant et Admin démo non participant : refus.
 * Un participant legacy `userId: null` ne donne accès à personne.
 */
export function canAccessConversation(
  data: MessagingData,
  conversationId: string,
  userId: string | null | undefined,
): boolean {
  if (!data.conversations.some((item) => item.id === conversationId)) {
    return false
  }
  return isActiveParticipant(data, conversationId, userId)
}

export interface ConversationStateForUser {
  role: 'member' | 'admin'
  archived: boolean
  muted: boolean
  manualUnread: boolean
  unreadCount: number
}

/** État personnel (rôle/archive/muet/non-lu) ou `null` si non participant. */
export function conversationStateForUser(
  data: MessagingData,
  conversationId: string,
  userId: string | null | undefined,
): ConversationStateForUser | null {
  const row = participantRowForUser(data, conversationId, userId)
  if (!row || row.leftAt != null || !userId) return null
  return {
    role: row.role,
    archived: row.archived,
    muted: row.muted,
    manualUnread: row.manualUnread,
    unreadCount: unreadCountForConversation(data, conversationId, userId),
  }
}

/**
 * Conversations visibles par l'utilisateur : ses participations
 * actives uniquement, triées par activité récente. Les archivées
 * sont incluses par défaut (l'UI L4.6 les sépare via
 * `conversationStateForUser`) ; `includeArchived: false` les exclut.
 */
export function visibleConversationsForUser(
  data: MessagingData,
  userId: string | null | undefined,
  options?: { includeArchived?: boolean },
): Conversation[] {
  if (!userId) return []
  const includeArchived = options?.includeArchived ?? true
  const mine = new Map<string, ConversationParticipant>()
  for (const row of data.conversationParticipants) {
    if (row.userId === userId && row.leftAt == null) {
      mine.set(row.conversationId, row)
    }
  }
  return data.conversations
    .filter((conversation) => {
      const row = mine.get(conversation.id)
      return row !== undefined && (includeArchived || !row.archived)
    })
    .sort(
      (a, b) =>
        b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id),
    )
}

/** Noms affichés des participants actifs (ordre d'adhésion). */
export function conversationParticipantNames(
  data: MessagingData,
  conversationId: string,
): string[] {
  return activeParticipants(data, conversationId).map((row) => row.displayName)
}

/**
 * Titre à afficher : nom du groupe, sujet seedé d'un fil privé, ou
 * nom de l'autre participant pour un fil privé créé au Lot 4
 * (`title: ''`). Ne révèle rien à un non-participant : l'appelant
 * ne doit l'utiliser que sur `visibleConversationsForUser`.
 */
export function conversationDisplayTitle(
  data: MessagingData,
  conversation: Conversation,
  viewerId: string | null | undefined,
): string {
  if (conversation.title.trim()) return conversation.title
  const others = conversationParticipantRows(data, conversation.id).filter(
    (row) => row.userId !== viewerId,
  )
  const other = others.find((row) => row.leftAt == null) ?? others[0]
  return other?.displayName ?? 'Conversation démo'
}

/**
 * Vrai si un participant actif est en relation de blocage avec
 * l'utilisateur, dans un sens ou dans l'autre (L3.6, par id —
 * remplace la comparaison par noms de l'ancien seed).
 */
export function conversationBlockedForUser(
  data: MessagingData,
  conversationId: string,
  userId: string | null | undefined,
): boolean {
  if (!userId) return false
  return activeParticipants(data, conversationId).some(
    (row) =>
      row.userId !== null &&
      row.userId !== userId &&
      (isBlockedBy(data.userBlocks, userId, row.userId) ||
        isBlockedBy(data.userBlocks, row.userId, userId)),
  )
}

/**
 * Vrai si l'utilisateur a lui-même bloqué un participant actif.
 * Sert à choisir le texte de l'avis de conversation bloquée : le
 * bloqueur voit « Vous avez bloqué un participant… », la personne
 * bloquée ne voit qu'un avis neutre qui ne révèle pas le blocage.
 */
export function viewerBlockedParticipant(
  data: MessagingData,
  conversationId: string,
  userId: string | null | undefined,
): boolean {
  if (!userId) return false
  return activeParticipants(data, conversationId).some(
    (row) =>
      row.userId !== null &&
      row.userId !== userId &&
      isBlockedBy(data.userBlocks, userId, row.userId),
  )
}

// ---------------------------------------------------------------------------
// Destinataires éligibles (L4.1)
// ---------------------------------------------------------------------------

export type RecipientEligibility =
  | { eligible: true; person: DirectoryPerson }
  | { eligible: false; reason: MessagingRefusal }

/**
 * Un destinataire est éligible si : acteur et cible sont des
 * personnes existantes de l'annuaire démo, cible ≠ acteur, aucun
 * blocage dans un sens ou dans l'autre, et `whoCanMessage` de la
 * cible autorise l'acteur (`everyone`, ou `groups` avec un groupe
 * actif commun ; `nobody` ferme). Le motif `blocked` couvre les
 * deux sens : l'UI ne doit pas révéler « cette personne vous a
 * bloqué » distinctement du refus générique (même convention que
 * la page profil L3.4/L3.6).
 */
export function recipientEligibility(
  data: MessagingData,
  actorId: string | null | undefined,
  targetId: string,
): RecipientEligibility {
  if (!actorId) return { eligible: false, reason: 'not-authenticated' }
  if (!demoPersonById(actorId)) {
    return { eligible: false, reason: 'not-authenticated' }
  }
  const person = demoPersonById(targetId)
  if (!person) return { eligible: false, reason: 'unknown-person' }
  if (targetId === actorId) return { eligible: false, reason: 'self' }
  if (
    isBlockedBy(data.userBlocks, actorId, targetId) ||
    isBlockedBy(data.userBlocks, targetId, actorId)
  ) {
    return { eligible: false, reason: 'blocked' }
  }
  if (
    !canMessageUser(
      data.privacySettings,
      data.groupMemberships,
      actorId,
      targetId,
      data.userBlocks,
    )
  ) {
    return { eligible: false, reason: 'privacy-closed' }
  }
  return { eligible: true, person }
}

/** Personnes que l'acteur peut contacter (sélecteur L4.1). */
export function eligibleRecipients(
  data: MessagingData,
  actorId: string | null | undefined,
): DirectoryPerson[] {
  if (!actorId) return []
  return demoDirectoryPeople().filter(
    (person) => recipientEligibility(data, actorId, person.id).eligible,
  )
}

/**
 * Conversation privée existante entre deux personnes (unicité par
 * paire, L4.1) : type `private`, participants actifs connus =
 * exactement la paire. Un fil seedé avec un participant legacy
 * `userId: null` n'est jamais confondu avec une paire de personas.
 */
export function findPrivateConversation(
  data: MessagingData,
  userIdA: string,
  userIdB: string,
): Conversation | null {
  if (userIdA === userIdB) return null
  return (
    data.conversations.find((conversation) => {
      if (conversation.type !== 'private') return false
      const active = activeParticipants(data, conversation.id)
      if (active.length !== 2) return false
      const ids = active.map((row) => row.userId)
      return ids.includes(userIdA) && ids.includes(userIdB)
    }) ?? null
  )
}

// ---------------------------------------------------------------------------
// Lus / non-lus / états (L4.3, L4.6)
// ---------------------------------------------------------------------------

/** Vrai si l'utilisateur a un accusé de lecture pour ce message. */
export function isMessageReadBy(
  data: MessagingData,
  messageId: string,
  userId: string,
): boolean {
  return data.messageReads.some(
    (row) => row.messageId === messageId && row.userId === userId,
  )
}

/** Ids des lecteurs connus d'un message (hors auteur). */
export function messageReaderIds(
  data: MessagingData,
  message: Message,
): string[] {
  return data.messageReads
    .filter((row) => row.messageId === message.id)
    .map((row) => row.userId)
    .filter((userId) => userId !== message.authorId)
}

/**
 * État effectif d'un message, dérivé des accusés (source de vérité)
 * plutôt que du champ stocké `status` (cache synchronisé par le
 * service) : `read` quand tous les destinataires connus présents à
 * l'envoi ont lu ; `delivered` quand il existe un destinataire
 * (ligne stockée localement, même navigateur) ; sinon `sent`.
 * Un participant legacy `userId: null` compte pour `delivered` mais
 * ne peut jamais produire d'accusé : il ne bloque pas `read`.
 */
export function effectiveMessageStatus(
  data: MessagingData,
  message: Message,
): MessageStatus {
  // Destinataires = participants (actifs ou partis : ils ont bien
  // reçu le message) autres que l'auteur. Le dénominateur « lu »
  // ne compte que les participants connus déjà présents à l'envoi :
  // un membre ajouté après ne « dé-lit » pas l'historique.
  const others = conversationParticipantRows(data, message.conversationId).filter(
    (row) => row.userId !== message.authorId,
  )
  if (others.length === 0) return 'sent'
  const knownRecipients = others.filter(
    (row) => row.userId !== null && row.joinedAt <= message.createdAt,
  )
  if (
    knownRecipients.length > 0 &&
    knownRecipients.every((row) =>
      isMessageReadBy(data, message.id, row.userId as string),
    )
  ) {
    return 'read'
  }
  if (knownRecipients.length === 0 && messageReaderIds(data, message).length > 0) {
    return 'read'
  }
  return 'delivered'
}

/**
 * Nombre de messages non lus pour l'utilisateur dans une
 * conversation : messages d'autrui (auteur legacy null compris),
 * non supprimés, postérieurs à son adhésion, sans accusé de sa
 * part. `manualUnread` sans message non lu compte pour 1 (badge
 * L4.6) sans effacer les accusés. Non-participant : 0 (aucune fuite).
 */
export function unreadCountForConversation(
  data: MessagingData,
  conversationId: string,
  userId: string,
): number {
  const row = participantRowForUser(data, conversationId, userId)
  if (!row || row.leftAt != null) return 0
  const computed = data.messages.filter(
    (message) =>
      message.conversationId === conversationId &&
      message.authorId !== userId &&
      message.deletedAt == null &&
      message.createdAt >= row.joinedAt &&
      !isMessageReadBy(data, message.id, userId),
  ).length
  return computed > 0 ? computed : row.manualUnread ? 1 : 0
}

/** Compteurs non-lus par conversation (participations actives). */
export function unreadCountsForUser(
  data: MessagingData,
  userId: string | null | undefined,
  options?: { includeArchived?: boolean },
): Map<string, number> {
  const counts = new Map<string, number>()
  if (!userId) return counts
  for (const conversation of visibleConversationsForUser(data, userId, options)) {
    counts.set(
      conversation.id,
      unreadCountForConversation(data, conversation.id, userId),
    )
  }
  return counts
}

/** Total non-lu de l'utilisateur (badge messagerie). */
export function totalUnreadCountForUser(
  data: MessagingData,
  userId: string | null | undefined,
  options?: { includeArchived?: boolean },
): number {
  let total = 0
  for (const count of unreadCountsForUser(data, userId, options).values()) {
    total += count
  }
  return total
}

// ---------------------------------------------------------------------------
// Lecture du fil / recherche (L4.4 fondation, gardes L4.7)
// ---------------------------------------------------------------------------

/**
 * Copie sûre d'un message pour l'affichage : un message supprimé
 * (soft delete) expose un corps vide — le texte conservé dans le
 * store ne doit fuiter ni dans le fil, ni en citation, ni en aperçu.
 */
export function sanitizeMessageForDisplay(message: Message): Message {
  return message.deletedAt != null ? { ...message, body: '' } : { ...message }
}

/**
 * Messages d'une conversation pour un participant actif, triés par
 * horodatage complet croissant, corps supprimés masqués.
 * Non-participant (Admin démo compris) : `null`, aucun contenu.
 */
export function messagesForUser(
  data: MessagingData,
  conversationId: string,
  userId: string | null | undefined,
): Message[] | null {
  if (!canAccessConversation(data, conversationId, userId)) return null
  return data.messages
    .filter((message) => message.conversationId === conversationId)
    .sort(
      (a, b) =>
        a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
    )
    .map(sanitizeMessageForDisplay)
}

/** Message cité (`replyToId`) pour un participant, ou `null`. */
export function quotedMessageForUser(
  data: MessagingData,
  message: Message,
  userId: string | null | undefined,
): Message | null {
  if (!message.replyToId) return null
  if (!canAccessConversation(data, message.conversationId, userId)) return null
  const quoted = data.messages.find(
    (item) =>
      item.id === message.replyToId &&
      item.conversationId === message.conversationId,
  )
  return quoted ? sanitizeMessageForDisplay(quoted) : null
}

export interface LastMessageSummary {
  messageId: string
  authorId: string | null
  author: string
  /** `null` si le dernier message est supprimé (aperçu placeholder). */
  body: string | null
  createdAt: string
  deleted: boolean
  /** Vrai si la suppression vient de la modération (L4.7). */
  moderationRemoved: boolean
}

/** Aperçu du dernier message, participant actif uniquement. */
export function lastMessageSummaryForUser(
  data: MessagingData,
  conversationId: string,
  userId: string | null | undefined,
): LastMessageSummary | null {
  const thread = messagesForUser(data, conversationId, userId)
  if (!thread || thread.length === 0) return null
  const last = thread[thread.length - 1]
  return {
    messageId: last.id,
    authorId: last.authorId ?? null,
    author: last.author,
    body: last.deletedAt != null ? null : last.body,
    createdAt: last.createdAt,
    deleted: last.deletedAt != null,
    moderationRemoved: last.moderationRemovedAt != null,
  }
}

export interface ConversationSearchResult {
  conversation: Conversation
  /** Ids des messages (non supprimés) dont le corps correspond. */
  matchedMessageIds: string[]
  archived: boolean
  muted: boolean
  unreadCount: number
}

/**
 * Recherche dans les conversations DE L'UTILISATEUR uniquement
 * (titre, noms de participants actifs, corps des messages non
 * supprimés) — jamais dans un fil auquel il ne participe pas, donc
 * aucune fuite de contenu privé via la recherche. Requête vide =
 * toutes ses conversations. Insensible casse/accents.
 */
export function searchConversationsForUser(
  data: MessagingData,
  userId: string | null | undefined,
  query: string,
  options?: { includeArchived?: boolean },
): ConversationSearchResult[] {
  if (!userId) return []
  const needle = normalizeSearchText(query)
  const results: ConversationSearchResult[] = []
  for (const conversation of visibleConversationsForUser(data, userId, options)) {
    const state = conversationStateForUser(data, conversation.id, userId)
    if (!state) continue
    const matchedMessageIds =
      needle === ''
        ? []
        : data.messages
            .filter(
              (message) =>
                message.conversationId === conversation.id &&
                message.deletedAt == null &&
                normalizeSearchText(message.body).includes(needle),
            )
            .map((message) => message.id)
    const haystack = normalizeSearchText(
      [
        conversationDisplayTitle(data, conversation, userId),
        ...conversationParticipantNames(data, conversation.id),
      ].join(' '),
    )
    if (needle === '' || haystack.includes(needle) || matchedMessageIds.length > 0) {
      results.push({
        conversation,
        matchedMessageIds,
        archived: state.archived,
        muted: state.muted,
        unreadCount: state.unreadCount,
      })
    }
  }
  return results
}

/**
 * Garde de signalement d'un message (L4.7) : participant actif
 * uniquement, jamais son propre message, jamais un message
 * supprimé, pas de doublon ouvert du même signaleur. Un message
 * seedé sans propriétaire PEUT être signalé (comme les posts D14)
 * mais aucune action destructive de modération ne pourra le
 * toucher : seule la clôture « conserver » sera possible. Le
 * blocage et l'archivage n'empêchent PAS de signaler : c'est un
 * geste de sécurité, pas un contact.
 */
export type MessageReportEligibility =
  | { eligible: true }
  | { eligible: false; reason: MessagingRefusal }

export function canReportMessage(
  data: MessagingData,
  actorId: string | null | undefined,
  messageId: string,
): MessageReportEligibility {
  if (!actorId || !demoPersonById(actorId)) {
    return { eligible: false, reason: 'not-authenticated' }
  }
  const message = data.messages.find((item) => item.id === messageId)
  if (!message) return { eligible: false, reason: 'message-not-found' }
  if (!canAccessConversation(data, message.conversationId, actorId)) {
    return { eligible: false, reason: 'not-participant' }
  }
  if (message.authorId != null && message.authorId === actorId) {
    return { eligible: false, reason: 'own-message' }
  }
  if (message.deletedAt != null) {
    return { eligible: false, reason: 'message-deleted' }
  }
  const duplicate = data.communityReports.some(
    (report) =>
      report.targetType === 'message' &&
      report.targetId === messageId &&
      report.reporterId === actorId &&
      report.status === 'open',
  )
  if (duplicate) return { eligible: false, reason: 'duplicate-report' }
  return { eligible: true }
}

/** Catégories de signalement acceptées (alignées sur L3.5). */
export const REPORT_REASONS: readonly ReportReason[] = [
  'spam',
  'inappropriate',
  'harassment',
  'misinformation',
  'rights',
  'other',
]

/** Longueur maximale du détail libre d'un signalement de message. */
export const MAX_REPORT_DETAIL_LENGTH = 500

/**
 * Signaler un message (L4.7) : écrit le signalement avec le
 * snapshot MINIMAL du seul message signalé (texte, auteur + rôle,
 * horodatage, type de conversation — voir
 * `ReportedMessageSnapshot`). Ni l'id ni le titre de la
 * conversation, ni les autres messages, ni la liste des
 * participants n'entrent dans le signalement : la file de
 * modération n'aura rien d'autre à montrer, et un Admin non
 * participant reste sans aucun accès au fil. L'identité du
 * signaleur est stockée pour la déduplication et la notification
 * générique de clôture, jamais révélée à l'auteur.
 */
export function reportMessage(
  data: MessagingData,
  actorId: string | null | undefined,
  messageId: string,
  reason: ReportReason,
  detail: string,
  options?: MessagingOptions,
): MessagingResult<{ report: CommunityReport }> {
  const eligibility = canReportMessage(data, actorId, messageId)
  if (!eligibility.eligible) return fail(eligibility.reason)
  if (!REPORT_REASONS.includes(reason)) {
    return fail('invalid-report-reason')
  }
  const cleanDetail = detail.trim()
  if (cleanDetail.length > MAX_REPORT_DETAIL_LENGTH) {
    return fail('invalid-report-reason')
  }
  const message = data.messages.find(
    (item) => item.id === messageId,
  ) as Message
  const conversation = data.conversations.find(
    (item) => item.id === message.conversationId,
  ) as Conversation
  const author =
    message.authorId != null ? demoPersonById(message.authorId) : null
  const report: CommunityReport = {
    id: nextId(options, 'rep'),
    targetType: 'message',
    targetId: message.id,
    reporterId: actorId as string,
    reason,
    detail: cleanDetail || undefined,
    status: 'open',
    createdAt: nowIso(options),
    messageSnapshot: {
      body: message.body,
      authorId: message.authorId ?? null,
      authorName: message.author,
      authorRole: author?.role ?? null,
      messageCreatedAt: message.createdAt,
      conversationType: conversation.type,
    },
  }
  data.communityReports.unshift(report)
  return { ok: true, value: { report } }
}

/**
 * Destinataires d'une notification « nouveau message » (L4.5) :
 * participants ACTIFS connus de la conversation, hors expéditeur,
 * hors conversation en muet pour eux, hors blocage dans un sens
 * ou dans l'autre (L3.6), dédupliqués par utilisateur. Un
 * participant parti, un non-participant, un participant legacy
 * `userId: null` et l'expéditeur ne reçoivent jamais rien. La
 * préférence `message` de chacun est appliquée par le producteur
 * (`notifications.ts`), qui ne reçoit jamais le texte du message.
 */
export function messageNotificationRecipients(
  data: MessagingData,
  conversationId: string,
  senderId: string,
): string[] {
  const recipients: string[] = []
  for (const row of activeParticipants(data, conversationId)) {
    if (row.userId === null || row.userId === senderId || row.muted) {
      continue
    }
    if (recipients.includes(row.userId)) continue
    if (
      isBlockedBy(data.userBlocks, senderId, row.userId) ||
      isBlockedBy(data.userBlocks, row.userId, senderId)
    ) {
      continue
    }
    recipients.push(row.userId)
  }
  return recipients
}

// ---------------------------------------------------------------------------
// Mutations (brouillon modifié en place après validation complète)
// ---------------------------------------------------------------------------

function syncLegacyParticipantNames(
  data: MessagingData,
  conversation: Conversation,
): void {
  conversation.participants = conversationParticipantNames(data, conversation.id)
}

function newParticipantRow(
  conversationId: string,
  person: DirectoryPerson,
  role: 'member' | 'admin',
  joinedAt: string,
  options?: MessagingOptions,
): ConversationParticipant {
  return {
    id: nextId(options, 'cpart'),
    conversationId,
    userId: person.id,
    displayName: person.name,
    role,
    muted: false,
    archived: false,
    manualUnread: false,
    joinedAt,
    leftAt: null,
  }
}

/** Resynchronise le cache `status`/`read` legacy d'une conversation. */
function refreshMessageStatuses(
  data: MessagingData,
  conversationId: string,
): void {
  for (const message of data.messages) {
    if (message.conversationId !== conversationId) continue
    message.status = effectiveMessageStatus(data, message)
    message.read = message.status === 'read'
  }
}

function requireActor(
  actorId: string | null | undefined,
): DirectoryPerson | null {
  if (!actorId) return null
  return demoPersonById(actorId)
}

function validateRecipients(
  data: MessagingData,
  actorId: string,
  targetIds: string[],
): IneligibleRecipient[] {
  const ineligible: IneligibleRecipient[] = []
  for (const targetId of targetIds) {
    const check = recipientEligibility(data, actorId, targetId)
    if (!check.eligible) ineligible.push({ userId: targetId, reason: check.reason })
  }
  return ineligible
}

/**
 * Démarrer (ou rouvrir) la conversation privée avec une personne
 * (L4.1) : éligibilité vérifiée, unicité par paire — un fil privé
 * existant est réutilisé (`created: false`), jamais doublé, et
 * désarchivé pour l'acteur qui le rouvre.
 */
export function createOrReusePrivateConversation(
  data: MessagingData,
  actorId: string | null | undefined,
  targetId: string,
  options?: MessagingOptions,
): MessagingResult<{ conversation: Conversation; created: boolean }> {
  const actor = requireActor(actorId)
  if (!actor) return fail('not-authenticated')
  const check = recipientEligibility(data, actor.id, targetId)
  if (!check.eligible) {
    return fail(check.reason, [{ userId: targetId, reason: check.reason }])
  }
  const existing = findPrivateConversation(data, actor.id, targetId)
  if (existing) {
    const row = participantRowForUser(data, existing.id, actor.id)
    if (row) {
      row.archived = false
      row.manualUnread = false
    }
    return { ok: true, value: { conversation: existing, created: false } }
  }
  const now = nowIso(options)
  const conversation: Conversation = {
    id: nextId(options, 'conv'),
    type: 'private',
    title: '',
    participants: [],
    createdBy: actor.id,
    createdAt: now,
    updatedAt: now,
    communityGroupId: null,
  }
  data.conversations.unshift(conversation)
  data.conversationParticipants.push(
    newParticipantRow(conversation.id, actor, 'member', now, options),
    newParticipantRow(conversation.id, check.person, 'member', now, options),
  )
  syncLegacyParticipantNames(data, conversation)
  return { ok: true, value: { conversation, created: true } }
}

/**
 * Créer une conversation de groupe (L4.2) : acteur + au moins 2
 * invités éligibles (sinon c'est un fil privé), nom obligatoire,
 * créateur admin. Lien optionnel à un groupe Community : le groupe
 * doit exister et TOUS les participants doivent en être membres
 * actifs (le lien ne doit pas exposer le fil à des non-membres).
 * Tout ou rien : un invité inéligible refuse toute la création.
 */
export function createGroupConversation(
  data: MessagingData,
  actorId: string | null | undefined,
  participantIds: string[],
  title: string,
  options?: MessagingOptions & { communityGroupId?: string | null },
): MessagingResult<{ conversation: Conversation }> {
  const actor = requireActor(actorId)
  if (!actor) return fail('not-authenticated')
  const cleanTitle = title.trim()
  if (!cleanTitle || cleanTitle.length > MAX_CONVERSATION_TITLE_LENGTH) {
    return fail('invalid-title')
  }
  const inviteeIds = [...new Set(participantIds)].filter((id) => id !== actor.id)
  if (inviteeIds.length < 2) return fail('too-few-participants')
  const ineligible = validateRecipients(data, actor.id, inviteeIds)
  if (ineligible.length > 0) return fail(ineligible[0].reason, ineligible)

  const communityGroupId = options?.communityGroupId ?? null
  if (communityGroupId !== null) {
    if (!data.communityGroups.some((group) => group.id === communityGroupId)) {
      return fail('community-group-not-found')
    }
    const outsiders = [actor.id, ...inviteeIds].filter(
      (userId) => !isGroupMember(data.groupMemberships, communityGroupId, userId),
    )
    if (outsiders.length > 0) {
      return fail(
        'not-community-group-member',
        outsiders.map((userId) => ({
          userId,
          reason: 'not-community-group-member' as const,
        })),
      )
    }
  }

  const now = nowIso(options)
  const conversation: Conversation = {
    id: nextId(options, 'conv'),
    type: 'group',
    title: cleanTitle,
    participants: [],
    createdBy: actor.id,
    createdAt: now,
    updatedAt: now,
    communityGroupId,
  }
  data.conversations.unshift(conversation)
  data.conversationParticipants.push(
    newParticipantRow(conversation.id, actor, 'admin', now, options),
  )
  for (const inviteeId of inviteeIds) {
    const person = demoPersonById(inviteeId) as DirectoryPerson
    data.conversationParticipants.push(
      newParticipantRow(conversation.id, person, 'member', now, options),
    )
  }
  syncLegacyParticipantNames(data, conversation)
  return { ok: true, value: { conversation } }
}

function requireGroupAdmin(
  data: MessagingData,
  actorId: string | null | undefined,
  conversationId: string,
): MessagingResult<{ actor: DirectoryPerson; conversation: Conversation }> {
  const actor = requireActor(actorId)
  if (!actor) return fail('not-authenticated')
  const conversation = data.conversations.find((item) => item.id === conversationId)
  if (!conversation) return fail('conversation-not-found')
  if (!isActiveParticipant(data, conversationId, actor.id)) {
    return fail('not-participant')
  }
  if (conversation.type !== 'group') return fail('not-group-conversation')
  if (!isConversationAdmin(data, conversationId, actor.id)) {
    return fail('not-conversation-admin')
  }
  return { ok: true, value: { actor, conversation } }
}

/**
 * Ajouter des participants à un groupe (admin de la conversation
 * uniquement) : mêmes gardes d'éligibilité qu'à la création
 * (blocage/confidentialité), jamais un doublon actif. Une personne
 * partie précédemment réactive sa ligne (historique des accusés
 * conservé, rôle membre, archive/muet réinitialisés).
 */
export function addConversationParticipants(
  data: MessagingData,
  actorId: string | null | undefined,
  conversationId: string,
  userIds: string[],
  options?: MessagingOptions,
): MessagingResult<{ added: ConversationParticipant[] }> {
  const guard = requireGroupAdmin(data, actorId, conversationId)
  if (!guard.ok) return guard
  const { actor, conversation } = guard.value
  const targetIds = [...new Set(userIds)]
  if (targetIds.length === 0) return fail('too-few-participants')
  const ineligible: IneligibleRecipient[] = []
  for (const targetId of targetIds) {
    if (isActiveParticipant(data, conversationId, targetId)) {
      ineligible.push({ userId: targetId, reason: 'already-participant' })
      continue
    }
    const check = recipientEligibility(data, actor.id, targetId)
    if (!check.eligible) ineligible.push({ userId: targetId, reason: check.reason })
  }
  if (ineligible.length > 0) return fail(ineligible[0].reason, ineligible)
  if (conversation.communityGroupId) {
    const outsiders = targetIds.filter(
      (userId) =>
        !isGroupMember(
          data.groupMemberships,
          conversation.communityGroupId as string,
          userId,
        ),
    )
    if (outsiders.length > 0) {
      return fail(
        'not-community-group-member',
        outsiders.map((userId) => ({
          userId,
          reason: 'not-community-group-member' as const,
        })),
      )
    }
  }

  const now = nowIso(options)
  const added: ConversationParticipant[] = []
  for (const targetId of targetIds) {
    const person = demoPersonById(targetId) as DirectoryPerson
    const previous = participantRowForUser(data, conversationId, targetId)
    if (previous) {
      previous.displayName = person.name
      previous.role = 'member'
      previous.muted = false
      previous.archived = false
      previous.manualUnread = false
      previous.joinedAt = now
      previous.leftAt = null
      added.push(previous)
    } else {
      const row = newParticipantRow(conversationId, person, 'member', now, options)
      data.conversationParticipants.push(row)
      added.push(row)
    }
  }
  conversation.updatedAt = now
  syncLegacyParticipantNames(data, conversation)
  refreshMessageStatuses(data, conversationId)
  return { ok: true, value: { added } }
}

/**
 * Retirer un participant d'un groupe (admin uniquement, jamais
 * soi-même — utiliser `leaveConversation`). La ligne est conservée
 * avec `leftAt` : l'historique reste pour les autres, la personne
 * retirée perd l'accès. Un participant legacy `userId: null` ne
 * peut pas être retiré (seedé sans propriétaire, D14).
 */
export function removeConversationParticipant(
  data: MessagingData,
  actorId: string | null | undefined,
  conversationId: string,
  targetUserId: string,
  options?: MessagingOptions,
): MessagingResult<{ removed: ConversationParticipant }> {
  const guard = requireGroupAdmin(data, actorId, conversationId)
  if (!guard.ok) return guard
  const { actor, conversation } = guard.value
  if (targetUserId === actor.id) return fail('self')
  const row = participantRowForUser(data, conversationId, targetUserId)
  if (!row || row.leftAt != null) return fail('not-participant')
  const now = nowIso(options)
  row.leftAt = now
  row.manualUnread = false
  conversation.updatedAt = now
  syncLegacyParticipantNames(data, conversation)
  refreshMessageStatuses(data, conversationId)
  return { ok: true, value: { removed: row } }
}

/**
 * Quitter une conversation de groupe. Le dernier admin ne peut pas
 * partir tant qu'il reste d'autres participants actifs (promouvoir
 * d'abord un autre admin) ; seul participant restant, le départ est
 * autorisé. Un fil privé ne se quitte pas : on l'archive (L4.6).
 */
export function leaveConversation(
  data: MessagingData,
  actorId: string | null | undefined,
  conversationId: string,
  options?: MessagingOptions,
): MessagingResult<{ left: ConversationParticipant }> {
  const actor = requireActor(actorId)
  if (!actor) return fail('not-authenticated')
  const conversation = data.conversations.find((item) => item.id === conversationId)
  if (!conversation) return fail('conversation-not-found')
  const row = participantRowForUser(data, conversationId, actor.id)
  if (!row || row.leftAt != null) return fail('not-participant')
  if (conversation.type !== 'group') return fail('not-group-conversation')
  const active = activeParticipants(data, conversationId)
  const admins = active.filter((item) => item.role === 'admin')
  if (row.role === 'admin' && admins.length === 1 && active.length > 1) {
    return fail('last-admin')
  }
  const now = nowIso(options)
  row.leftAt = now
  row.manualUnread = false
  conversation.updatedAt = now
  syncLegacyParticipantNames(data, conversation)
  refreshMessageStatuses(data, conversationId)
  return { ok: true, value: { left: row } }
}

/** Promouvoir/rétrograder un participant (admin de groupe uniquement). */
export function setConversationParticipantRole(
  data: MessagingData,
  actorId: string | null | undefined,
  conversationId: string,
  targetUserId: string,
  role: 'member' | 'admin',
  options?: MessagingOptions,
): MessagingResult<{ participant: ConversationParticipant }> {
  const guard = requireGroupAdmin(data, actorId, conversationId)
  if (!guard.ok) return guard
  const row = participantRowForUser(data, conversationId, targetUserId)
  if (!row || row.leftAt != null) return fail('not-participant')
  if (role === 'member' && row.role === 'admin') {
    const admins = activeParticipants(data, conversationId).filter(
      (item) => item.role === 'admin',
    )
    if (admins.length === 1) return fail('last-admin')
  }
  row.role = role
  guard.value.conversation.updatedAt = nowIso(options)
  return { ok: true, value: { participant: row } }
}

/** Renommer un groupe (admin uniquement ; seedé sans admin = figé). */
export function renameGroupConversation(
  data: MessagingData,
  actorId: string | null | undefined,
  conversationId: string,
  title: string,
  options?: MessagingOptions,
): MessagingResult<{ conversation: Conversation }> {
  const guard = requireGroupAdmin(data, actorId, conversationId)
  if (!guard.ok) return guard
  const cleanTitle = title.trim()
  if (!cleanTitle || cleanTitle.length > MAX_CONVERSATION_TITLE_LENGTH) {
    return fail('invalid-title')
  }
  guard.value.conversation.title = cleanTitle
  guard.value.conversation.updatedAt = nowIso(options)
  return { ok: true, value: { conversation: guard.value.conversation } }
}

function validateBody(body: string): string | null {
  const clean = body.trim()
  if (!clean || clean.length > MAX_MESSAGE_LENGTH) return null
  return clean
}

/**
 * Envoyer un message (participant actif uniquement). Un blocage
 * entre l'acteur et un autre participant actif, dans un sens ou
 * dans l'autre, refuse l'envoi (L3.6) ; `whoCanMessage` n'est pas
 * revérifié dans un fil existant (le contact a déjà été accepté à
 * la création), seul le blocage le referme. `replyToId` doit viser
 * un message non supprimé du même fil. Le nouveau message
 * désarchive le fil pour les autres participants (il resurgit),
 * sans toucher à leur muet. La notification L4.5 est planifiée
 * par le service dans la même transaction (voir
 * `messageNotificationRecipients`).
 */
export function sendMessage(
  data: MessagingData,
  actorId: string | null | undefined,
  conversationId: string,
  body: string,
  options?: MessagingOptions & { replyToId?: string | null },
): MessagingResult<{ message: Message }> {
  const actor = requireActor(actorId)
  if (!actor) return fail('not-authenticated')
  const conversation = data.conversations.find((item) => item.id === conversationId)
  if (!conversation) return fail('conversation-not-found')
  if (!isActiveParticipant(data, conversationId, actor.id)) {
    return fail('not-participant')
  }
  const cleanBody = validateBody(body)
  if (cleanBody === null) return fail('invalid-body')
  if (conversationBlockedForUser(data, conversationId, actor.id)) {
    return fail('blocked')
  }
  const replyToId = options?.replyToId ?? null
  if (replyToId !== null) {
    const quoted = data.messages.find(
      (item) => item.id === replyToId && item.conversationId === conversationId,
    )
    if (!quoted || quoted.deletedAt != null) return fail('reply-target-invalid')
  }

  const now = nowIso(options)
  const message: Message = {
    id: nextId(options, 'msg'),
    conversationId,
    author: actor.name,
    authorId: actor.id,
    body: cleanBody,
    createdAt: now,
    read: false,
    status: 'sent',
    replyToId,
    editedAt: null,
    deletedAt: null,
  }
  data.messages.push(message)
  message.status = effectiveMessageStatus(data, message)
  message.read = message.status === 'read'
  conversation.updatedAt = now
  for (const row of activeParticipants(data, conversationId)) {
    if (row.userId === actor.id) {
      row.archived = false
      row.manualUnread = false
    } else {
      row.archived = false
    }
  }
  return { ok: true, value: { message } }
}

function requireOwnMessage(
  data: MessagingData,
  actorId: string | null | undefined,
  messageId: string,
): MessagingResult<{ actor: DirectoryPerson; message: Message }> {
  const actor = requireActor(actorId)
  if (!actor) return fail('not-authenticated')
  const message = data.messages.find((item) => item.id === messageId)
  if (!message) return fail('message-not-found')
  if (!isActiveParticipant(data, message.conversationId, actor.id)) {
    return fail('not-participant')
  }
  // D14 : un message seedé sans propriétaire (authorId null) n'est
  // le message de personne — ni modifiable, ni supprimable.
  if (message.authorId == null || message.authorId !== actor.id) {
    return fail('not-author')
  }
  if (message.deletedAt != null) return fail('message-deleted')
  return { ok: true, value: { actor, message } }
}

/** Modifier SON message (mention « Modifié » via `editedAt`, L4.4). */
export function editMessage(
  data: MessagingData,
  actorId: string | null | undefined,
  messageId: string,
  body: string,
  options?: MessagingOptions,
): MessagingResult<{ message: Message }> {
  const guard = requireOwnMessage(data, actorId, messageId)
  if (!guard.ok) return guard
  const cleanBody = validateBody(body)
  if (cleanBody === null) return fail('invalid-body')
  guard.value.message.body = cleanBody
  guard.value.message.editedAt = nowIso(options)
  return { ok: true, value: { message: guard.value.message } }
}

/**
 * Supprimer SON message (soft delete, L4.4) : la ligne est conservée
 * jusqu'au reset démo (T9.D5), le corps est masqué partout par les
 * aides de lecture/recherche/aperçu.
 */
export function deleteMessage(
  data: MessagingData,
  actorId: string | null | undefined,
  messageId: string,
  options?: MessagingOptions,
): MessagingResult<{ message: Message }> {
  const guard = requireOwnMessage(data, actorId, messageId)
  if (!guard.ok) return guard
  guard.value.message.deletedAt = nowIso(options)
  return { ok: true, value: { message: guard.value.message } }
}

/**
 * Marquer un fil comme lu : accusés `messageReads` pour les
 * messages d'autrui non supprimés (jusqu'à `upToMessageId` inclus
 * si fourni), efface `manualUnread`, resynchronise `status`/`read`.
 * Idempotent (unicité message+utilisateur).
 */
export function markConversationRead(
  data: MessagingData,
  actorId: string | null | undefined,
  conversationId: string,
  options?: MessagingOptions & { upToMessageId?: string },
): MessagingResult<{ marked: number }> {
  const actor = requireActor(actorId)
  if (!actor) return fail('not-authenticated')
  const conversation = data.conversations.find((item) => item.id === conversationId)
  if (!conversation) return fail('conversation-not-found')
  const row = participantRowForUser(data, conversationId, actor.id)
  if (!row || row.leftAt != null) return fail('not-participant')
  let upToCreatedAt: string | null = null
  if (options?.upToMessageId) {
    const target = data.messages.find(
      (item) =>
        item.id === options.upToMessageId &&
        item.conversationId === conversationId,
    )
    if (!target) return fail('message-not-found')
    upToCreatedAt = target.createdAt
  }
  const now = nowIso(options)
  let marked = 0
  for (const message of data.messages) {
    if (message.conversationId !== conversationId) continue
    if (message.authorId === actor.id || message.deletedAt != null) continue
    if (upToCreatedAt !== null && message.createdAt > upToCreatedAt) continue
    if (isMessageReadBy(data, message.id, actor.id)) continue
    const read: MessageRead = {
      id: nextId(options, 'mread'),
      messageId: message.id,
      userId: actor.id,
      readAt: now,
    }
    data.messageReads.push(read)
    marked += 1
  }
  row.manualUnread = false
  refreshMessageStatuses(data, conversationId)
  return { ok: true, value: { marked } }
}

/** Marquer un fil comme non lu (personnel, accusés conservés, L4.6). */
export function markConversationUnread(
  data: MessagingData,
  actorId: string | null | undefined,
  conversationId: string,
): MessagingResult<{ participant: ConversationParticipant }> {
  const actor = requireActor(actorId)
  if (!actor) return fail('not-authenticated')
  if (!data.conversations.some((item) => item.id === conversationId)) {
    return fail('conversation-not-found')
  }
  const row = participantRowForUser(data, conversationId, actor.id)
  if (!row || row.leftAt != null) return fail('not-participant')
  row.manualUnread = true
  return { ok: true, value: { participant: row } }
}

function setParticipantFlag(
  data: MessagingData,
  actorId: string | null | undefined,
  conversationId: string,
  flag: 'archived' | 'muted',
  value: boolean,
): MessagingResult<{ participant: ConversationParticipant }> {
  const actor = requireActor(actorId)
  if (!actor) return fail('not-authenticated')
  if (!data.conversations.some((item) => item.id === conversationId)) {
    return fail('conversation-not-found')
  }
  const row = participantRowForUser(data, conversationId, actor.id)
  if (!row || row.leftAt != null) return fail('not-participant')
  row[flag] = value
  return { ok: true, value: { participant: row } }
}

/** Archiver/désarchiver pour soi uniquement (L4.6). */
export function setConversationArchived(
  data: MessagingData,
  actorId: string | null | undefined,
  conversationId: string,
  archived: boolean,
): MessagingResult<{ participant: ConversationParticipant }> {
  return setParticipantFlag(data, actorId, conversationId, 'archived', archived)
}

/** Mettre en muet / réactiver pour soi uniquement (L4.5/L4.6). */
export function setConversationMuted(
  data: MessagingData,
  actorId: string | null | undefined,
  conversationId: string,
  muted: boolean,
): MessagingResult<{ participant: ConversationParticipant }> {
  return setParticipantFlag(data, actorId, conversationId, 'muted', muted)
}

// ---------------------------------------------------------------------------
// Migration / normalisation des bases démo existantes (Lot 4)
// ---------------------------------------------------------------------------

const MIGRATION_FALLBACK_TIMESTAMP = '2026-12-01T00:00:00.000Z'

function expandTimestamp(value: unknown, fallback: string): string {
  if (typeof value !== 'string' || !value) return fallback
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    // Date seule legacy : minuit UTC est un marqueur de migration,
    // pas une heure d'envoi prétendue réelle.
    return `${value}T00:00:00.000Z`
  }
  return Number.isNaN(new Date(value).getTime()) ? fallback : value
}

function slugForLegacyId(name: string): string {
  const slug = normalizeSearchText(name)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'participant'
}

/**
 * Normalise EN PLACE les collections messagerie d'une base démo
 * (seed frais ou localStorage pré-Lot 4), sans perte de données et
 * de façon idempotente. Appelée par le store à chaque lecture : une
 * ancienne base obtient `type`/`createdAt`/`updatedAt`, des lignes
 * `conversationParticipants` dérivées des noms legacy (résolus vers
 * les personas quand c'est possible, `userId: null` sinon — jamais
 * d'identité inventée), des `messageReads` dérivés du flag legacy
 * `read`, et des horodatages complets. Les lignes orphelines
 * (conversation/message absent) sont conservées mais ignorées par
 * toutes les aides (jointure obligatoire) : rien n'est effacé.
 *
 * Le store vide `conversationParticipants`/`messageReads` avant
 * d'appeler cette fonction quand la base stockée ne les contient
 * pas, pour que la dérivation parte des conversations STOCKÉES et
 * non des lignes du seed frais.
 */
export function normalizeMessagingDatabase(database: DemoDatabase): DemoDatabase {
  if (!Array.isArray(database.conversations)) database.conversations = []
  if (!Array.isArray(database.conversationParticipants)) {
    database.conversationParticipants = []
  }
  if (!Array.isArray(database.messages)) database.messages = []
  if (!Array.isArray(database.messageReads)) database.messageReads = []

  // 1. Messages : horodatage complet + champs Lot 4 par défaut.
  for (const message of database.messages) {
    message.createdAt = expandTimestamp(
      message.createdAt,
      MIGRATION_FALLBACK_TIMESTAMP,
    )
    if (message.authorId === undefined) message.authorId = null
    if (typeof message.read !== 'boolean') {
      message.read = message.status === 'read'
    }
    if (
      message.status !== 'sent' &&
      message.status !== 'delivered' &&
      message.status !== 'read'
    ) {
      message.status = message.read ? 'read' : 'delivered'
    }
    if (message.replyToId === undefined) message.replyToId = null
    if (message.editedAt === undefined) message.editedAt = null
    if (message.deletedAt === undefined) message.deletedAt = null
    else if (message.deletedAt !== null) {
      message.deletedAt = expandTimestamp(message.deletedAt, message.createdAt)
    }
    if (message.editedAt !== null) {
      message.editedAt = expandTimestamp(message.editedAt, message.createdAt)
    }
    if (message.moderationRemovedAt === undefined) {
      message.moderationRemovedAt = null
    } else if (message.moderationRemovedAt !== null) {
      message.moderationRemovedAt = expandTimestamp(
        message.moderationRemovedAt,
        message.createdAt,
      )
    }
  }

  // 2. Conversations : type/titre/horodatages par défaut.
  for (const conversation of database.conversations) {
    if (!Array.isArray(conversation.participants)) {
      conversation.participants = []
    }
    conversation.participants = conversation.participants.filter(
      (name, index, names) =>
        typeof name === 'string' &&
        name.trim() !== '' &&
        names.findIndex(
          (other) =>
            typeof other === 'string' &&
            normalizeName(other) === normalizeName(name),
        ) === index,
    )
    if (conversation.type !== 'private' && conversation.type !== 'group') {
      // `conv-1` est le fil seedé « Groupe de révision » (2 noms
      // legacy) : il reste un groupe après migration, comme au seed.
      conversation.type =
        conversation.id === 'conv-1' || conversation.participants.length > 2
          ? 'group'
          : 'private'
    }
    if (typeof conversation.title !== 'string') conversation.title = ''
    if (conversation.createdBy === undefined) conversation.createdBy = null
    if (conversation.communityGroupId === undefined) {
      conversation.communityGroupId = null
    }
    const thread = database.messages
      .filter((message) => message.conversationId === conversation.id)
      .map((message) => message.createdAt)
      .sort()
    conversation.createdAt = expandTimestamp(
      conversation.createdAt,
      thread[0] ?? MIGRATION_FALLBACK_TIMESTAMP,
    )
    conversation.updatedAt = expandTimestamp(
      conversation.updatedAt,
      thread[thread.length - 1] ?? conversation.createdAt,
    )
  }

  // 3. Participants : réparation + déduplication + dérivation legacy.
  const seenParticipantKeys = new Set<string>()
  database.conversationParticipants = database.conversationParticipants.filter(
    (row) => {
      if (!row || typeof row.conversationId !== 'string') return false
      const key =
        row.userId != null
          ? `${row.conversationId}::${row.userId}`
          : `${row.conversationId}::name:${normalizeName(row.displayName ?? '')}`
      if (seenParticipantKeys.has(key)) return false
      seenParticipantKeys.add(key)
      return true
    },
  )
  for (const row of database.conversationParticipants) {
    const conversation = database.conversations.find(
      (item) => item.id === row.conversationId,
    )
    if (row.userId === undefined) row.userId = null
    if (typeof row.displayName !== 'string' || !row.displayName.trim()) {
      row.displayName =
        (row.userId ? lookupDemoProfile(row.userId)?.name : null) ??
        'Participant démo'
    }
    if (row.role !== 'member' && row.role !== 'admin') row.role = 'member'
    if (typeof row.muted !== 'boolean') row.muted = false
    if (typeof row.archived !== 'boolean') row.archived = false
    if (typeof row.manualUnread !== 'boolean') row.manualUnread = false
    row.joinedAt = expandTimestamp(
      row.joinedAt,
      conversation?.createdAt ?? MIGRATION_FALLBACK_TIMESTAMP,
    )
    if (row.leftAt === undefined) row.leftAt = null
    else if (row.leftAt !== null) {
      row.leftAt = expandTimestamp(row.leftAt, row.joinedAt)
    }
    if (typeof row.id !== 'string' || !row.id) {
      row.id = `cpart-${row.conversationId}-${row.userId ?? slugForLegacyId(row.displayName)}`
    }
  }
  for (const conversation of database.conversations) {
    const rows = conversationParticipantRows(
      database as MessagingData,
      conversation.id,
    )
    for (const name of conversation.participants) {
      const represented = rows.some(
        (row) => normalizeName(row.displayName) === normalizeName(name),
      )
      if (represented) continue
      const userId = resolveDemoPersonIdByName(name)
      if (
        userId !== null &&
        rows.some((row) => row.userId === userId)
      ) {
        continue
      }
      const row: ConversationParticipant = {
        id: `cpart-${conversation.id}-${userId ?? slugForLegacyId(name)}`,
        conversationId: conversation.id,
        userId,
        displayName: name,
        role:
          userId !== null && conversation.createdBy === userId
            ? 'admin'
            : 'member',
        muted: false,
        archived: false,
        manualUnread: false,
        joinedAt: conversation.createdAt,
        leftAt: null,
      }
      database.conversationParticipants.push(row)
      rows.push(row)
    }
    // Le tableau legacy suit les lignes actives, sauf si seuls la
    // casse/les accents diffèrent (« Étudiante démo » du seed).
    const activeNames = conversationParticipantNames(
      database as MessagingData,
      conversation.id,
    )
    const sameNames =
      activeNames.length === conversation.participants.length &&
      activeNames.every((name) =>
        conversation.participants.some(
          (legacy) => normalizeName(legacy) === normalizeName(name),
        ),
      )
    if (!sameNames) conversation.participants = activeNames
  }

  // 4. Accusés : déduplication + dérivation du flag legacy `read`.
  const seenReadKeys = new Set<string>()
  database.messageReads = database.messageReads.filter((row) => {
    if (!row || typeof row.messageId !== 'string' || typeof row.userId !== 'string') {
      return false
    }
    const key = `${row.messageId}::${row.userId}`
    if (seenReadKeys.has(key)) return false
    seenReadKeys.add(key)
    row.readAt = expandTimestamp(row.readAt, MIGRATION_FALLBACK_TIMESTAMP)
    if (typeof row.id !== 'string' || !row.id) {
      row.id = `mread-${row.messageId}-${row.userId}`
    }
    return true
  })
  for (const message of database.messages) {
    if (!message.read) continue
    // Ancien flag global : « lu » valait pour le fil entier. On le
    // traduit en accusés des participants actifs connus (hors
    // auteur) — approximation documentée, jamais de perte du flag.
    for (const row of activeParticipants(
      database as MessagingData,
      message.conversationId,
    )) {
      if (row.userId === null || row.userId === message.authorId) continue
      if (isMessageReadBy(database as MessagingData, message.id, row.userId)) {
        continue
      }
      database.messageReads.push({
        id: `mread-${message.id}-${row.userId}`,
        messageId: message.id,
        userId: row.userId,
        readAt: message.createdAt,
      })
    }
  }

  // 5. Cache status/read resynchronisé sur les accusés.
  for (const conversation of database.conversations) {
    refreshMessageStatuses(database as MessagingData, conversation.id)
  }

  return database
}
