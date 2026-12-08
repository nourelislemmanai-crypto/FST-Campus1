import { isBlockedBy } from './groups'
import { messageNotificationRecipients } from './messaging'
import type { MessagingData } from './messaging'
import { createRecord, listCollection } from './store'
import type {
  Conversation,
  Message,
  NotificationItem,
  NotificationPreference,
  NotificationPreferenceType,
  UserBlock,
} from './types'
import { createId } from './utils'

/**
 * Lot 3 (L3.7) — local notification producers.
 *
 * This module is the SINGLE writer of the demo `notifications`
 * collection: every producer (community reply/reaction, group post,
 * moderation decision, group invitation/approval) goes through
 * `notifyLocal`, never through a direct `createRecord('notifications')`
 * call site. The one transactional exception is the Lot 4 message
 * producer (`planMessageNotifications` below): it only PLANS rows,
 * and `messagingService` appends them inside the same store
 * transaction that creates the message, so a message and its
 * notifications are all-or-nothing and never duplicated. The
 * seeded global notifications (no `userId`) are the only rows not
 * written here.
 *
 * Honest boundary (Voie A): a notification produced here lives in
 * this browser's localStorage only — no push, no email, no delivery
 * to another device. The real producers arrive with the Supabase
 * bascule (Voie B), where this helper becomes a service call with
 * the same shape.
 *
 * Privacy rules enforced here, for every producer:
 * - never notify yourself of your own action (`actorId === userId`);
 * - never notify across a block, in EITHER direction: if the actor
 *   blocked the recipient, or the recipient blocked the actor, the
 *   notification is silently dropped (L3.6 — a blocked person must
 *   not be able to reach the blocker, and blocking someone means
 *   not sending them anything either);
 * - a disabled preference for the type = silence (nothing written);
 * - a MISSING preference row = enabled (default), so browsers seeded
 *   before a type existed (e.g. `group_membership`) still receive
 *   that type until the user turns it off;
 * - no recipient (`userId` null/undefined, e.g. seeded ownerless
 *   content, D14) = nothing written.
 *
 * Callers remain responsible for the CONTENT rule: title/body are
 * generic (« Nouvelle réponse à votre publication ») plus a deep
 * link — never the text of a comment/message, never the title of a
 * restricted-group post, never a reporter's name. The moderation
 * reason is the one exception: it is shown to the author, because
 * it is the reason for the decision on THEIR content.
 *
 * Titles/bodies are written in the ACTOR's language at event time
 * (documented demo limit): there is no re-translation at display
 * time, so a recipient reading in the other language sees the
 * actor's wording. The type badge and page chrome stay localised.
 */

/** Preference types in display order (NotificationsPage toggles). */
export const NOTIFICATION_PREFERENCE_TYPES: readonly NotificationPreferenceType[] =
  [
    'community_reply',
    'community_reaction',
    'group_post',
    'group_membership',
    'moderation',
    'message',
  ]

/**
 * Is `type` enabled for `userId`? A missing preference row counts as
 * ENABLED (default) — see the module header. Used by the producers
 * (via `notifyLocal`) and by the preferences UI.
 */
export function notificationPreferenceEnabled(
  preferences: NotificationPreference[],
  userId: string,
  type: NotificationPreferenceType,
): boolean {
  const row = preferences.find(
    (item) => item.userId === userId && item.type === type,
  )
  return row?.enabled ?? true
}

export interface NotifyLocalInput {
  /** Recipient profile id. Null/undefined (ownerless seed, D14) = no-op. */
  userId: string | null | undefined
  type: NotificationPreferenceType
  /** Generic title in the actor's language — never private content. */
  title: string
  /** Generic body in the actor's language — never private content. */
  body: string
  targetType?: NotificationItem['targetType']
  targetId?: string
  /** Actor profile id: self-notification and block checks need it. */
  actorId?: string | null
  /** Current `userBlocks` rows, for the both-directions block check. */
  blocks?: UserBlock[]
  /**
   * Current `notificationPreferences` rows, when the caller already
   * has them loaded (ModerationPage): skips the extra store read so
   * a chained decision (author + reporter) is not delayed by two
   * more latency round-trips. Undefined = read them here.
   */
  preferences?: NotificationPreference[]
}

/**
 * Write one local notification for `userId`, unless a guard above
 * drops it. Returns true when a row was written.
 */
export async function notifyLocal(input: NotifyLocalInput): Promise<boolean> {
  const { userId, type, actorId, blocks } = input
  if (!userId) return false
  if (actorId != null && actorId === userId) return false
  if (
    blocks &&
    actorId != null &&
    (isBlockedBy(blocks, actorId, userId) ||
      isBlockedBy(blocks, userId, actorId))
  ) {
    return false
  }
  const preferences =
    input.preferences ?? (await listCollection('notificationPreferences'))
  if (!notificationPreferenceEnabled(preferences, userId, type)) {
    return false
  }
  await createRecord('notifications', {
    id: createId('notif'),
    userId,
    type,
    title: input.title,
    body: input.body,
    targetType: input.targetType,
    targetId: input.targetId,
    createdAt: new Date().toISOString(),
    read: false,
  })
  return true
}

/**
 * Lot 4 (L4.5) — wording of a « new message » notification, in the
 * sender's language at send time (same documented demo limit as
 * the other producers). Templates carry `{sender}` and, for a
 * group, `{group}` (the conversation name its participants
 * already know). They must NEVER carry the message text: the
 * planner below does not even read `message.body`.
 */
export interface MessageNotificationWording {
  /** Private thread title, e.g. « Nouveau message de {sender} ». */
  privateTitle: string
  /** Group thread title, e.g. « Nouveau message de {sender} dans {group} ». */
  groupTitle: string
  /** Generic body — no private content, ever. */
  body: string
}

export interface PlanMessageNotificationsInput {
  data: MessagingData
  preferences: NotificationPreference[]
  /** Rows already in the collection, for the dedupe check. */
  existing: NotificationItem[]
  conversation: Conversation
  message: Message
  senderId: string
  senderName: string
  wording: MessageNotificationWording
  /** Id factory (injectable for tests/determinism). */
  idFactory?: (prefix: string) => string
}

/**
 * Plan the local `message` notifications for one new message.
 * Pure: returns the rows to append, writes nothing.
 *
 * Recipients (`messageNotificationRecipients`): other ACTIVE
 * participants only — never the sender, never a departed or
 * non-participant, never a legacy name-only row — minus muted
 * conversations and cross-block pairs, then minus anyone who
 * disabled the `message` preference. Dedupe: a participant who
 * already has a `message` notification with `sourceId` = this
 * message id gets no second row, so re-running the producer for
 * the same message is a no-op. The deep link targets the
 * conversation; the Messages page re-checks participation before
 * showing anything.
 */
export function planMessageNotifications(
  input: PlanMessageNotificationsInput,
): NotificationItem[] {
  const { data, conversation, message, senderId, senderName, wording } =
    input
  const title =
    conversation.type === 'group'
      ? wording.groupTitle
          .replace('{sender}', senderName)
          .replace('{group}', conversation.title)
      : wording.privateTitle.replace('{sender}', senderName)
  const planned: NotificationItem[] = []
  for (const userId of messageNotificationRecipients(
    data,
    conversation.id,
    senderId,
  )) {
    if (
      !notificationPreferenceEnabled(input.preferences, userId, 'message')
    ) {
      continue
    }
    const already = [...input.existing, ...planned].some(
      (row) =>
        row.userId === userId &&
        row.type === 'message' &&
        row.sourceId === message.id,
    )
    if (already) continue
    planned.push({
      id: input.idFactory ? input.idFactory('notif') : createId('notif'),
      userId,
      type: 'message',
      title,
      body: wording.body.replace('{sender}', senderName),
      targetType: 'conversation',
      targetId: conversation.id,
      sourceId: message.id,
      createdAt: message.createdAt,
      read: false,
    })
  }
  return planned
}
