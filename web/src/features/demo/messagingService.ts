import {
  addConversationParticipants,
  createGroupConversation,
  createOrReusePrivateConversation,
  deleteMessage,
  demoPersonById,
  editMessage,
  eligibleRecipients,
  isActiveParticipant,
  leaveConversation,
  markConversationRead,
  markConversationUnread,
  removeConversationParticipant,
  renameGroupConversation,
  reportMessage,
  sendMessage,
  setConversationArchived,
  setConversationMuted,
  setConversationParticipantRole,
} from './messaging'
import type {
  MessagingData,
  MessagingOptions,
  MessagingResult,
} from './messaging'
import { isBlockedBy } from './groups'
import type { DirectoryPerson } from './groups'
import {
  notificationPreferenceEnabled,
  planMessageNotifications,
} from './notifications'
import type { MessageNotificationWording } from './notifications'
import { loadDemoDatabaseSnapshot, transactDemoDatabase } from './store'
import type {
  DemoCollection,
  DemoDatabase,
  NotificationItem,
  ReportReason,
} from './types'
import { createId } from './utils'

/**
 * Lot 4 (L4.1/L4.2/L4.3) — service messagerie démo.
 *
 * Enveloppes asynchrones des mutations pures de `messaging.ts`,
 * exécutées dans une transaction du store démo
 * (`transactDemoDatabase`) : création de conversation +
 * participants, envoi + désarchivage, lecture + accusés sont
 * atomiques dans le localStorage de ce navigateur.
 *
 * C'est LA couche d'écriture de la messagerie pour les
 * sous-étapes UI du Lot 4 : les pages ne doivent pas écrire
 * `conversations` / `conversationParticipants` / `messages` /
 * `messageReads` via `createRecord` direct (aucune garde ne
 * s'appliquerait). Les lectures d'affichage passent par
 * `useDemoCollection` + les aides pures de `messaging.ts`
 * (`visibleConversationsForUser`, `messagesForUser`, recherche…),
 * qui appliquent la garde participants-uniquement (L4.7).
 *
 * Lot 4 (L4.5/L4.7) : l'envoi produit les notifications locales
 * « nouveau message » dans la MÊME transaction (planifiées par
 * `planMessageNotifications`, jamais de texte du message), le
 * signalement d'un message et la décision de modération sur un
 * message signalé sont aussi transactionnels (clôture du
 * signalement + soft delete éventuel + trace + notifications
 * génériques aux parties, sans révéler le signaleur).
 */

const CONVERSATION_COLLECTIONS: DemoCollection[] = [
  'conversations',
  'conversationParticipants',
]
const MESSAGE_COLLECTIONS: DemoCollection[] = [
  'conversations',
  'conversationParticipants',
  'messages',
  'messageReads',
]

/** Instantané cohérent des collections messagerie. */
export async function loadMessagingData(): Promise<MessagingData> {
  const database = await loadDemoDatabaseSnapshot()
  return {
    conversations: database.conversations,
    conversationParticipants: database.conversationParticipants,
    messages: database.messages,
    messageReads: database.messageReads,
    privacySettings: database.privacySettings,
    groupMemberships: database.groupMemberships,
    userBlocks: database.userBlocks,
    communityGroups: database.communityGroups,
    communityReports: database.communityReports,
  }
}

/** Destinataires éligibles de l'acteur (sélecteur L4.1). */
export async function listEligibleRecipients(
  actorId: string | null | undefined,
): Promise<DirectoryPerson[]> {
  return eligibleRecipients(await loadMessagingData(), actorId)
}

export function startPrivateConversation(
  actorId: string | null | undefined,
  targetId: string,
  options?: MessagingOptions,
): Promise<
  MessagingResult<{
    conversation: MessagingData['conversations'][number]
    created: boolean
  }>
> {
  return transactDemoDatabase(CONVERSATION_COLLECTIONS, (database) =>
    createOrReusePrivateConversation(database, actorId, targetId, options),
  )
}

export function startGroupConversation(
  actorId: string | null | undefined,
  participantIds: string[],
  title: string,
  options?: MessagingOptions & { communityGroupId?: string | null },
): Promise<
  MessagingResult<{ conversation: MessagingData['conversations'][number] }>
> {
  return transactDemoDatabase(CONVERSATION_COLLECTIONS, (database) =>
    createGroupConversation(database, actorId, participantIds, title, options),
  )
}

export function addParticipantsToConversation(
  actorId: string | null | undefined,
  conversationId: string,
  userIds: string[],
  options?: MessagingOptions,
) {
  return transactDemoDatabase(MESSAGE_COLLECTIONS, (database) =>
    addConversationParticipants(database, actorId, conversationId, userIds, options),
  )
}

export function removeParticipantFromConversation(
  actorId: string | null | undefined,
  conversationId: string,
  targetUserId: string,
  options?: MessagingOptions,
) {
  return transactDemoDatabase(MESSAGE_COLLECTIONS, (database) =>
    removeConversationParticipant(
      database,
      actorId,
      conversationId,
      targetUserId,
      options,
    ),
  )
}

export function leaveGroupConversation(
  actorId: string | null | undefined,
  conversationId: string,
  options?: MessagingOptions,
) {
  return transactDemoDatabase(MESSAGE_COLLECTIONS, (database) =>
    leaveConversation(database, actorId, conversationId, options),
  )
}

export function setParticipantRole(
  actorId: string | null | undefined,
  conversationId: string,
  targetUserId: string,
  role: 'member' | 'admin',
  options?: MessagingOptions,
) {
  return transactDemoDatabase(CONVERSATION_COLLECTIONS, (database) =>
    setConversationParticipantRole(
      database,
      actorId,
      conversationId,
      targetUserId,
      role,
      options,
    ),
  )
}

export function renameConversation(
  actorId: string | null | undefined,
  conversationId: string,
  title: string,
  options?: MessagingOptions,
) {
  return transactDemoDatabase(['conversations'], (database) =>
    renameGroupConversation(database, actorId, conversationId, title, options),
  )
}

/**
 * Envoyer un message ET produire ses notifications locales L4.5
 * dans la même transaction : autres participants actifs, hors
 * muets, hors blocages, préférence `message` respectée, jamais de
 * doublon pour le même message, jamais le texte du message dans
 * le titre ou le corps (expéditeur + contexte de conversation
 * seulement, lien profond vers le fil). La rédaction vient de la
 * page (langue de l'expéditeur, limite démo documentée).
 */
export function sendConversationMessage(
  actorId: string | null | undefined,
  conversationId: string,
  body: string,
  options: MessagingOptions & {
    replyToId?: string | null
    notificationWording: MessageNotificationWording
  },
) {
  return transactDemoDatabase(
    [...MESSAGE_COLLECTIONS, 'notifications'],
    (database) => {
      const result = sendMessage(database, actorId, conversationId, body, options)
      if (!result.ok || !actorId) return result
      const conversation = database.conversations.find(
        (item) => item.id === conversationId,
      )
      const sender = demoPersonById(actorId)
      if (conversation && sender) {
        const planned = planMessageNotifications({
          data: database,
          preferences: database.notificationPreferences,
          existing: database.notifications,
          conversation,
          message: result.value.message,
          senderId: actorId,
          senderName: sender.name,
          wording: options.notificationWording,
          idFactory: options.idFactory,
        })
        database.notifications.unshift(...planned)
      }
      return result
    },
  )
}

/**
 * Signaler le message d'un autre participant (L4.7). Gardes et
 * snapshot minimal : voir `reportMessage` (`messaging.ts`).
 */
export function reportConversationMessage(
  actorId: string | null | undefined,
  messageId: string,
  reason: ReportReason,
  detail: string,
  options?: MessagingOptions,
) {
  return transactDemoDatabase(['communityReports'], (database) =>
    reportMessage(database, actorId, messageId, reason, detail, options),
  )
}

export function editConversationMessage(
  actorId: string | null | undefined,
  messageId: string,
  body: string,
  options?: MessagingOptions,
) {
  return transactDemoDatabase(['messages'], (database) =>
    editMessage(database, actorId, messageId, body, options),
  )
}

export function deleteConversationMessage(
  actorId: string | null | undefined,
  messageId: string,
  options?: MessagingOptions,
) {
  return transactDemoDatabase(['messages'], (database) =>
    deleteMessage(database, actorId, messageId, options),
  )
}

export function markConversationAsRead(
  actorId: string | null | undefined,
  conversationId: string,
  options?: MessagingOptions & { upToMessageId?: string },
) {
  return transactDemoDatabase(
    ['conversationParticipants', 'messages', 'messageReads'],
    (database) => markConversationRead(database, actorId, conversationId, options),
  )
}

export function markConversationAsUnread(
  actorId: string | null | undefined,
  conversationId: string,
) {
  return transactDemoDatabase(['conversationParticipants'], (database) =>
    markConversationUnread(database, actorId, conversationId),
  )
}

export function setConversationArchivedForUser(
  actorId: string | null | undefined,
  conversationId: string,
  archived: boolean,
) {
  return transactDemoDatabase(['conversationParticipants'], (database) =>
    setConversationArchived(database, actorId, conversationId, archived),
  )
}

export function setConversationMutedForUser(
  actorId: string | null | undefined,
  conversationId: string,
  muted: boolean,
) {
  return transactDemoDatabase(['conversationParticipants'], (database) =>
    setConversationMuted(database, actorId, conversationId, muted),
  )
}

/** Décisions possibles sur un message signalé (L4.7) : pas de
 * masquage ni d'avertissement pour un message privé — conserver
 * (clore) ou supprimer (soft delete tracé). */
export type MessageReportDecision = 'kept' | 'removed'

export type MessageModerationRefusal =
  | 'not-admin'
  | 'report-not-found'
  | 'already-reviewed'
  | 'reason-required'
  | 'snapshot-missing'
  | 'message-not-found'
  | 'ownerless'
  | 'already-deleted'

export type MessageModerationResult =
  | { ok: true; value: { action: MessageReportDecision; closedReports: number } }
  | { ok: false; reason: MessageModerationRefusal }

/** Rédaction des notifications de décision (langue de l'admin). */
export interface MessageModerationWording {
  authorTitle: string
  /** Gabarit `{decision}` + `{reason}`, comme L3.7. */
  authorBody: string
  decisions: Record<MessageReportDecision, string>
  reporterTitle: string
  reporterBody: string
  /** Motif tracé quand « conserver » est décidé sans motif saisi. */
  fallbackReason: string
}

function appendModerationNotification(
  database: DemoDatabase,
  input: {
    userId: string | null | undefined
    actorId: string
    title: string
    body: string
    targetType: NotificationItem['targetType']
    targetId?: string
    sourceId: string
    now: string
    idFactory?: (prefix: string) => string
  },
): void {
  const { userId, actorId } = input
  if (!userId || userId === actorId) return
  if (
    isBlockedBy(database.userBlocks, actorId, userId) ||
    isBlockedBy(database.userBlocks, userId, actorId)
  ) {
    return
  }
  if (
    !notificationPreferenceEnabled(
      database.notificationPreferences,
      userId,
      'moderation',
    )
  ) {
    return
  }
  database.notifications.unshift({
    id: input.idFactory ? input.idFactory('notif') : createId('notif'),
    userId,
    type: 'moderation',
    title: input.title,
    body: input.body,
    targetType: input.targetType,
    targetId: input.targetId,
    sourceId: input.sourceId,
    createdAt: input.now,
    read: false,
  })
}

/**
 * Décider d'un signalement de message (L4.7), Admin démo
 * uniquement, en une transaction : clôture du signalement,
 * soft delete du message si `removed` (placeholder « supprimé
 * par la modération » pour les participants, jamais d'édition
 * silencieuse, pas de restauration), trace `moderationActions`,
 * notification à l'auteur (décision + motif, signaleur jamais
 * révélé) et notification générique au(x) signaleur(s).
 *
 * Garde-fous : motif obligatoire pour supprimer ; message seedé
 * sans propriétaire = lecture seule (D14, seule la clôture
 * « conserver » passe) ; message déjà supprimé par son auteur =
 * refus explicite (on ne réattribue pas sa suppression à la
 * modération), l'admin clôt alors par « conserver ». Quand un
 * message est supprimé, les autres signalements ouverts sur LE
 * MÊME message sont clos dans la même transaction et leurs
 * signaleurs notifiés génériquement. Cette fonction ne donne à
 * l'admin aucun accès de lecture à la conversation : elle ne
 * touche que le message visé par le signalement.
 */
export function decideMessageReport(
  actorId: string | null | undefined,
  reportId: string,
  action: MessageReportDecision,
  reason: string,
  wording: MessageModerationWording,
  options?: MessagingOptions,
): Promise<MessageModerationResult> {
  return transactDemoDatabase(
    ['communityReports', 'messages', 'moderationActions', 'notifications'],
    (database): MessageModerationResult => {
      const admin = actorId ? demoPersonById(actorId) : null
      if (!admin || admin.role !== 'admin' || !actorId) {
        return { ok: false, reason: 'not-admin' }
      }
      const report = database.communityReports.find(
        (item) => item.id === reportId && item.targetType === 'message',
      )
      if (!report) return { ok: false, reason: 'report-not-found' }
      if (report.status !== 'open') {
        return { ok: false, reason: 'already-reviewed' }
      }
      const finalReason = reason.trim() || wording.fallbackReason
      if (action === 'removed' && !reason.trim()) {
        return { ok: false, reason: 'reason-required' }
      }
      const message = database.messages.find(
        (item) => item.id === report.targetId,
      )
      if (action === 'removed') {
        if (!report.messageSnapshot) {
          return { ok: false, reason: 'snapshot-missing' }
        }
        if (!message) return { ok: false, reason: 'message-not-found' }
        if (message.authorId == null) {
          return { ok: false, reason: 'ownerless' }
        }
        if (message.deletedAt != null) {
          return { ok: false, reason: 'already-deleted' }
        }
      }

      const now = options?.now ?? new Date().toISOString()
      const nextId = (prefix: string) =>
        options?.idFactory ? options.idFactory(prefix) : createId(prefix)

      report.status = 'reviewed'
      const reporterIds = new Set<string>([report.reporterId])
      let closedReports = 1
      if (action === 'removed' && message) {
        message.deletedAt = now
        message.moderationRemovedAt = now
        for (const other of database.communityReports) {
          if (
            other.id !== report.id &&
            other.targetType === 'message' &&
            other.targetId === report.targetId &&
            other.status === 'open'
          ) {
            other.status = 'reviewed'
            reporterIds.add(other.reporterId)
            closedReports += 1
          }
        }
      }
      database.moderationActions.unshift({
        id: nextId('mod'),
        targetType: 'message',
        targetId: report.targetId,
        action,
        actorId,
        reason: finalReason,
        createdAt: now,
      })

      const authorId = report.messageSnapshot?.authorId ?? message?.authorId
      const authorTarget =
        message &&
        authorId != null &&
        isActiveParticipant(database, message.conversationId, authorId)
          ? {
              targetType: 'conversation' as const,
              targetId: message.conversationId,
            }
          : { targetType: 'community' as const, targetId: undefined }
      appendModerationNotification(database, {
        userId: authorId,
        actorId,
        title: wording.authorTitle,
        body: wording.authorBody
          .replace('{decision}', wording.decisions[action])
          .replace('{reason}', finalReason),
        targetType: authorTarget.targetType,
        targetId: authorTarget.targetId,
        sourceId: report.id,
        now,
        idFactory: options?.idFactory,
      })
      for (const reporterId of reporterIds) {
        if (reporterId === authorId) continue
        appendModerationNotification(database, {
          userId: reporterId,
          actorId,
          title: wording.reporterTitle,
          body: wording.reporterBody,
          targetType: 'community',
          sourceId: report.id,
          now,
          idFactory: options?.idFactory,
        })
      }
      return { ok: true, value: { action, closedReports } }
    },
  )
}

/**
 * Marquer comme lues les notifications « nouveau message » de
 * l'utilisateur pour une conversation (L4.5) : ouvrir le fil —
 * ou le regarder quand un message arrive dans un autre onglet du
 * même navigateur — vaut lecture, le centre de notifications ne
 * garde pas un non-lu fantôme. Ne touche que les notifications
 * `message` du destinataire pour cette conversation.
 */
export function markConversationNotificationsRead(
  actorId: string | null | undefined,
  conversationId: string,
): Promise<number> {
  if (!actorId) return Promise.resolve(0)
  return transactDemoDatabase(['notifications'], (database) => {
    let marked = 0
    for (const notification of database.notifications) {
      if (
        notification.userId === actorId &&
        notification.type === 'message' &&
        notification.targetType === 'conversation' &&
        notification.targetId === conversationId &&
        !notification.read
      ) {
        notification.read = true
        marked += 1
      }
    }
    return marked
  })
}
