import {
  addConversationParticipants,
  createGroupConversation,
  createOrReusePrivateConversation,
  deleteMessage,
  editMessage,
  eligibleRecipients,
  leaveConversation,
  markConversationRead,
  markConversationUnread,
  removeConversationParticipant,
  renameGroupConversation,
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
import type { DirectoryPerson } from './groups'
import { loadDemoDatabaseSnapshot, transactDemoDatabase } from './store'
import type { DemoCollection } from './types'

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
 * Aucune notification n'est produite ici (producteur L4.5,
 * sous-étape suivante, via `notifyLocal`).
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

export function sendConversationMessage(
  actorId: string | null | undefined,
  conversationId: string,
  body: string,
  options?: MessagingOptions & { replyToId?: string | null },
) {
  return transactDemoDatabase(MESSAGE_COLLECTIONS, (database) =>
    sendMessage(database, actorId, conversationId, body, options),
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
