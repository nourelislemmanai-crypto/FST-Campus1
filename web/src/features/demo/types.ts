import type { UserRole } from '../../types/database'

export interface LocalizedText {
  fr: string
  ar: string
}

export type AnnouncementCategory = 'academic' | 'exam' | 'campus' | 'event'
export type Audience = 'all' | 'student' | 'teacher' | 'admin'

export interface Announcement {
  id: string
  title: LocalizedText
  body: LocalizedText
  category: AnnouncementCategory
  audience: Audience
  author: string
  publishedAt: string
  pinned: boolean
  /**
   * Lot 8: demo owner id of the creating admin session
   * (`demo-admin`). Absent/null on seeded announcements: they are
   * ownerless showcase content, read-only for everyone including
   * the demo admin (D14) — never silently edited or deleted.
   */
  authorId?: string | null
  /**
   * Lot 8: publication state. `draft` is visible to the demo admin
   * only; absent on seeded/pre-Lot 8 rows = `published`.
   */
  status?: 'draft' | 'published'
}

/**
 * Lot 8 — one demo admin permission switch. The five names mirror
 * the real `admin_permissions` table (`AdminPermissionName`); in the
 * demo they live in localStorage, are toggled from the admin
 * dashboard, and are actually enforced by the demo UI/store helpers.
 * This is demo JavaScript, not real security: anyone with browser
 * access can reset the demo data. Real enforcement is RLS (later).
 */
export interface AdminPermissionSetting {
  /** The permission name itself (`manage_users`, …). */
  id: string
  enabled: boolean
  /** ISO timestamp of the last toggle (absent on the seed). */
  updatedAt?: string
  /** Demo profile id that last toggled it (absent on the seed). */
  updatedBy?: string
}

/**
 * Lot 8 — trace of an administration action that has no dedicated
 * journal yet (announcements, permission toggles, academic content
 * writes). Moderation decisions keep `moderationActions` and grade
 * workflow steps keep `gradeAudit`; the admin audit page merges the
 * three. Entries are never editable/deletable through the UI.
 */
export interface AdminAuditEntry {
  id: string
  /** Demo profile id of the actor (`demo-admin`, …). */
  actorId: string
  /** Display-name snapshot of the actor. */
  actorLabel: string
  /** Machine action name, e.g. `announcement_created`. */
  action: string
  /** Target family, e.g. `announcement`, `permission`, `subject`. */
  targetType: string
  targetId: string
  /** Human-readable target snapshot (title/name at action time). */
  targetLabel?: string
  reason?: string
  /** Full ISO timestamp. */
  at: string
}

export interface AcademicYear {
  id: string
  label: string
  startYear: number
}

export interface Specialty {
  id: string
  departmentId: string
  name: LocalizedText
  code: string
}

export interface Chapter {
  id: string
  subjectId: string
  order: number
  title: LocalizedText
  description: LocalizedText
}

export interface Department {
  id: string
  code: string
  name: LocalizedText
  head: string
}

export interface AcademicLevel {
  id: string
  code: string
  name: LocalizedText
  rank: number
}

export interface AcademicGroup {
  id: string
  name: string
  departmentId: string
  levelId: string
  studentCount: number
}

export interface Subject {
  id: string
  code: string
  name: LocalizedText
  departmentId: string
  semester: number
  credits: number
}

export interface Room {
  id: string
  code: string
  building: string
  capacity: number
  type: 'lecture' | 'lab' | 'tutorial'
}

export type DocumentCategory = 'administrative' | 'academic' | 'form' | 'guide'

export interface DocumentItem {
  id: string
  title: LocalizedText
  description: LocalizedText
  category: DocumentCategory
  audience: Audience
  fileName: string
  pages: number
  updatedAt: string
  /** Demo subject the document belongs to (optional). */
  subjectId?: string
  /** Demo chapter the document belongs to (optional). */
  chapterId?: string
  /** Demo semester (1-6) the document belongs to (optional). */
  semester?: number
  /** Demo academic year the document belongs to (optional). */
  yearId?: string
}

export type TimetableType = 'course' | 'td' | 'tp' | 'exam'

export interface TimetableEntry {
  id: string
  day: number
  start: string
  end: string
  subjectId: string
  groupId: string
  teacher: string
  roomId: string
  type: TimetableType
}

export type ResourceType =
  | 'course'
  | 'td'
  | 'tp'
  | 'exam'
  | 'correction'
  | 'video'
  | 'external'

export interface ResourceItem {
  id: string
  title: LocalizedText
  description: LocalizedText
  type: ResourceType
  subjectId: string
  /** Demo chapter the resource belongs to (optional). */
  chapterId?: string
  levelId: string
  /** Demo academic year the resource belongs to (optional). */
  yearId?: string
  /** Demo specialty the resource belongs to (optional). */
  specialtyId?: string
  fileType: 'PDF' | 'DOCX' | 'PPTX' | 'ZIP' | 'LINK'
  size: string
  updatedAt: string
  downloads: number
  /** Mock link for video/external resources only — never a real file. */
  url?: string
}

export interface DemoStudent {
  id: string
  name: LocalizedText
  groupId: string
  levelId: string
}

export type GradeWorkflowStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'published'
  | 'rejected'

export interface ResultRecord {
  id: string
  studentId: string
  semester: number
  subjectId: string
  cc: number
  exam: number
  credits: number
  /** Demo workflow status. Undefined on pre-Batch-C local data = published. */
  status?: GradeWorkflowStatus
  submittedBy?: string
  reviewedBy?: string
  publishedAt?: string
}

export interface GradeAuditEntry {
  id: string
  recordId: string
  action: string
  actor: string
  at: string
  note?: string
}

export type ExamSession = 'normal' | 'rattrapage' | 'principal'
export type ExamType = 'ds' | 'exam' | 'controle' | 'tp'

export interface ExamPaper {
  id: string
  title: LocalizedText
  subjectId: string
  /** Demo chapter the paper covers (optional). */
  chapterId?: string
  /** Demo semester (1-6) of the paper (optional; defaults to the subject's). */
  semester?: number
  levelId: string
  year: number
  session: ExamSession
  type: ExamType
  pages: number
  fileType: 'PDF'
  /** Demo correction example only — never an official correction. */
  hasCorrection: boolean
  correctionLabel?: string
  /** Demo specialty the paper belongs to (optional). */
  specialtyId?: string
}

export type LostFoundType = 'lost' | 'found'
export type LostFoundStatus = 'open' | 'resolved'
export type LostFoundCategory =
  | 'electronics'
  | 'documents'
  | 'keys'
  | 'clothing'
  | 'other'

export interface LostFoundItem {
  id: string
  title: LocalizedText
  description: LocalizedText
  type: LostFoundType
  category: LostFoundCategory
  location: string
  reportedAt: string
  status: LostFoundStatus
  contact: string
}

export type InternshipType = 'internship' | 'job'
export type InternshipDomain =
  | 'software'
  | 'networks'
  | 'data'
  | 'engineering'
  | 'management'

export interface Internship {
  id: string
  title: LocalizedText
  company: string
  domain: InternshipDomain
  location: string
  duration: string
  deadline: string
  type: InternshipType
  remote: boolean
  description: LocalizedText
}

export type ClubCategory = 'tech' | 'culture' | 'sport' | 'science' | 'social'

export interface Club {
  id: string
  name: LocalizedText
  description: LocalizedText
  category: ClubCategory
  members: number
  meeting: string
  joined: boolean
}

export interface CampusEvent {
  id: string
  title: LocalizedText
  description: LocalizedText
  clubId: string
  date: string
  location: string
  seats: number
  registered: boolean
}

export type MapLocationType = 'building' | 'service' | 'room' | 'landmark'

export interface MapLocation {
  id: string
  name: LocalizedText
  type: MapLocationType
  building: string
  floor: string
  description: LocalizedText
  x: number
  y: number
}

export type StudyPriority = 'low' | 'medium' | 'high'

export interface StudyTask {
  id: string
  title: string
  subjectId: string
  dueDate: string
  priority: StudyPriority
  done: boolean
  createdAt: string
}

export type StudySessionKind = 'pomodoro' | 'revision'

export interface StudySession {
  id: string
  // Nullable (Phase 0, D5): a completed Pomodoro with no task selected is
  // recorded unattributed (taskId null) instead of being silently dropped
  // or misattributed to an arbitrary task. Consumers must handle null.
  taskId: string | null
  minutes: number
  date: string
  kind: StudySessionKind
}

export type CommunityPostKind = 'discussion' | 'question'

export type CommunityContentStatus = 'visible' | 'hidden_pending' | 'removed'

export interface CommunityPost {
  id: string
  title: string
  body: string
  author: string
  /**
   * Demo owner id (`demo-student` / `demo-teacher` / `demo-admin`, or
   * a real profile id). Absent/null on seeded posts: they are ownerless
   * showcase content — editable/deletable by nobody, never "Vous".
   * New posts store the creating session's profile id (D14/D17).
   */
  authorId?: string | null
  /**
   * Role of the author at creation time, shown as a role badge next
   * to the name (Lot 2, community requirement 4). Seeded posts carry
   * 'student' (their author label is "Étudiant démo"). Hidden when
   * the post is anonymous: a role badge would partly de-anonymise.
   * Never derived from the display name — it is stored at creation.
   */
  authorRole?: UserRole | null
  group: string
  /**
   * Lot 3 (L3.1): id of the CommunityGroup this post belongs to.
   * `undefined` (or null) = public post, no group. The legacy `group`
   * field above is untouched: it is the theme label displayed on the
   * seeded posts, not a real group.
   */
  groupId?: string | null
  createdAt: string
  likes: number
  anonymous: boolean
  /**
   * Lot 2 (L2.2): 'question' posts can have one accepted answer.
   * Defaults to 'discussion' for legacy/seeded rows.
   */
  kind?: CommunityPostKind
  /**
   * Lot 2 (L2.4): optional demo subject link. Always undefined until
   * the real academic structure (T1.D2) is entered — never an
   * invented subject.
   */
  subjectId?: string
  /** Lot 2 (L2.5): pinned posts sort first and carry a badge. */
  pinned?: boolean
  pinnedBy?: string | null
  pinnedAt?: string | null
  /**
   * Lot 2 (moderation lite): 'visible' by default. 'hidden_pending'
   * = hidden from readers while a report is reviewed; 'removed' =
   * removed by moderation, shown as a placeholder, never silently
   * deleted. Seeded ownerless content is never moderated (D14).
   */
  status?: CommunityContentStatus
}

export interface CommunityComment {
  id: string
  postId: string
  author: string
  /**
   * Same ownerless convention as CommunityPost.authorId (D14/D17):
   * null on seeded comments, the creating session's profile id on new
   * ones.
   */
  authorId?: string | null
  /** Role badge, same convention as CommunityPost.authorRole. */
  authorRole?: UserRole | null
  body: string
  createdAt: string
  /**
   * Lot 2 (L2.1): id of the parent comment for a reply; null/undefined
   * = top-level comment. Replies are one level deep: a reply to a
   * reply attaches to the top-level ancestor.
   */
  parentId?: string | null
  /** Lot 2 (L2.2): the accepted answer of a question post (at most one). */
  isAccepted?: boolean
  /** Lot 2 (L2.1): set when the author edits their own comment. */
  editedAt?: string | null
  /**
   * Lot 2 (L2.1, Q4 default): soft delete. A deleted comment keeps
   * its replies and renders as "Commentaire supprimé" — no silent
   * disappearance of a thread.
   */
  deletedAt?: string | null
  /** Lot 2 (moderation lite): same values as CommunityPost.status. */
  status?: CommunityContentStatus
}

/** Lot 2 (L2.3): one reaction per user per post (see CommunityPage). */
export type PostReactionKind = 'like' | 'love' | 'idea' | 'thanks'

export interface PostReaction {
  id: string
  postId: string
  /** Demo profile id of the reacting session (never a visitor). */
  authorId: string
  reaction: PostReactionKind
  createdAt: string
}

/**
 * Lot 4 (L4.7): `message` joins the report targets. A message
 * report NEVER grants access to its conversation: the moderation
 * queue only ever sees the minimal snapshot stored on the report
 * (see `ReportedMessageSnapshot`), never the thread, the other
 * messages or the participant list.
 */
export type ReportTargetType = 'post' | 'comment' | 'user' | 'message'
export type ReportReason =
  | 'spam'
  | 'inappropriate'
  | 'harassment'
  | 'misinformation'
  | 'rights'
  | 'other'
export type ReportStatus = 'open' | 'reviewed'

/**
 * Lot 2 (moderation lite, community requirement 5): a report filed by
 * a logged-in demo member. The reporter is never revealed to the
 * author. Reports on seeded ownerless content can be filed but no
 * moderation action is ever taken on them (D14).
 */
/**
 * Lot 4 (L4.7) — minimal snapshot of a reported private message,
 * captured at report time. This is ALL the moderation queue may
 * see of a conversation: the reported text itself, its author
 * (name + platform role, `authorId: null` = seeded ownerless,
 * D14), its timestamp and the conversation KIND. Deliberately
 * absent: conversation id/title, other messages, participant
 * list, reporter identity. The snapshot also freezes what was
 * reported if the author later edits or deletes the message.
 */
export interface ReportedMessageSnapshot {
  body: string
  authorId: string | null
  authorName: string
  authorRole: 'student' | 'teacher' | 'admin' | null
  messageCreatedAt: string
  conversationType: ConversationType
}

export interface CommunityReport {
  id: string
  targetType: ReportTargetType
  targetId: string
  reporterId: string
  reason: ReportReason
  detail?: string
  status: ReportStatus
  createdAt: string
  /** Lot 4 (L4.7): only on `targetType: 'message'` reports. */
  messageSnapshot?: ReportedMessageSnapshot
}

/** Lot 2 (moderation lite): every moderation decision is traced. */
export type ModerationActionKind =
  | 'kept'
  | 'hidden'
  | 'removed'
  | 'restored'
  | 'pinned'
  | 'unpinned'
  /** Lot 3 (L3.5): warn the author without hiding or removing content. */
  | 'warned'

export interface ModerationAction {
  id: string
  targetType: ReportTargetType | 'post'
  targetId: string
  action: ModerationActionKind
  actorId: string
  reason: string
  createdAt: string
}

/**
 * Lot 3 (L3.1) — CommunityGroup: a collective space inside Community.
 *
 * Honesty rule: academic groups (class / specialty / level / subject /
 * teacher_official) are labelled « Démo » until the real academic
 * structure (T1.D2) is entered — no group is ever presented as official
 * before that decision. Revision groups are created by students; exam
 * revision groups are tied to a subject and a session and are archived
 * after the session. This type mirrors the planned Supabase table
 * `community_groups` (PLAN.md §8) but lives in the local demo store.
 */
export type CommunityGroupType =
  | 'class'
  | 'specialty'
  | 'level'
  | 'subject'
  | 'revision'
  | 'exam_revision'
  | 'teacher_official'

export type CommunityGroupVisibility = 'public' | 'request' | 'invite'

export interface CommunityGroup {
  /** Unique id (e.g. `cgroup-…`). */
  id: string
  /** Display name. Seeded academic groups carry the suffix « (Démo) ». */
  name: string
  /** Kind of group; drives creation rights and the UI labels. */
  type: CommunityGroupType
  /**
   * `public` = anyone may join immediately; `request` = join on manager
   * approval; `invite` = join by invitation only.
   */
  visibility: CommunityGroupVisibility
  /** Demo subject this group is about (subject / teacher_official / exam_revision). */
  subjectId?: string
  /** Demo profile id of the creator (`demo-student` / `demo-teacher` / `demo-admin`). */
  createdBy: string
  /** ISO creation date. */
  createdAt: string
  /**
   * ISO archival date, or null/undefined while the group is live.
   * An archived group is read-only (L3.3).
   */
  archivedAt?: string | null
  /**
   * Demo end date of an exam revision group (fictional date, e.g.
   * the end of the session). Only meaningful for `exam_revision`.
   */
  endsAt?: string | null
  /** Exam session an `exam_revision` group prepares for. */
  session?: ExamSession
}

/**
 * Lot 3 (L3.1) — membership of a demo profile in a CommunityGroup.
 * Mirrors the planned Supabase table `group_memberships` (PLAN.md §8).
 */
export interface GroupMembership {
  id: string
  groupId: string
  userId: string
  /** `manager` approves/refuses join requests and manages the group. */
  role: 'member' | 'manager'
  /** `active` = member; `pending` = join requested, awaiting approval; `invited` = invited, awaiting acceptance. */
  status: 'active' | 'pending' | 'invited'
  createdAt: string
}

/**
 * Lot 3 (L3.6) — a demo profile blocking another. The pair
 * (`blockerId`, `blockedId`) is unique: a blocker blocks a given user
 * at most once (enforced by the store/UI layer — the demo store has no
 * database constraint). Blocked content is hidden from the blocker and
 * the blocked user can no longer contact them.
 */
export interface UserBlock {
  id: string
  blockerId: string
  blockedId: string
  createdAt: string
}

/**
 * Lot 3 (L3.4) — who may see my profile / contact me.
 * Mirrors the planned Supabase table `privacy_settings` (PLAN.md §2):
 * `profile_visibility` and `who_can_message`. `groups` = only members
 * of my groups; `nobody` = closed. No email is ever shown (demo: never).
 */
export type PrivacyVisibility = 'everyone' | 'groups' | 'nobody'

export interface PrivacySettings {
  id: string
  userId: string
  profileVisibility: PrivacyVisibility
  whoCanMessage: PrivacyVisibility
  updatedAt: string
}

/**
 * Lot 3 (L3.7) — per-type notification preference of a demo profile.
 * Mirrors the planned Supabase table `notification_preferences`
 * (PLAN.md §2): (`user_id`, `type`, `enabled`). A disabled type stays
 * silent: no local notification of that type is produced for the user.
 */
export type NotificationPreferenceType =
  | 'community_reply'
  | 'community_reaction'
  | 'group_post'
  // L3.7 extension (documented): invitation / approval / refusal of a
  // group membership is a producer of its own, so it needs its own
  // preference type — without it, it could not be turned off.
  | 'group_membership'
  | 'moderation'
  | 'message'

export interface NotificationPreference {
  id: string
  userId: string
  type: NotificationPreferenceType
  enabled: boolean
}

/**
 * Lot 4 (L4.1/L4.2) — internal messaging conversation.
 * Mirrors the planned Supabase table `conversations` (PLAN.md §2):
 * `type` (`private` / `group`), `title`, plus the demo-only fields
 * below. Honest boundary (Voie A): rows live in this browser's
 * localStorage only — no real delivery, no realtime, no server.
 *
 * `participants` is the LEGACY display-name array (pre-Lot 4 seed
 * convention). Since Lot 4 the source of truth is the
 * `conversationParticipants` collection; this array is kept in sync
 * with the ACTIVE participants' display names so existing pages keep
 * compiling/rendering during the Lot 4 UI steps. New code must use
 * `conversationParticipants` (ids + roles), never match on names.
 *
 * `createdBy` follows the ownerless convention (D14/D17): null on
 * seeded conversations, the creating session's profile id on new
 * ones. A seeded conversation has no owner and no conversation
 * admin: its membership is frozen (nobody can add/remove/rename).
 */
export type ConversationType = 'private' | 'group'

export interface Conversation {
  id: string
  type: ConversationType
  /**
   * Group name (required for `group`), or an optional subject for a
   * seeded `private` thread. New private conversations store `''`
   * and the UI derives the title from the other participant
   * (`conversationDisplayTitle` in `messaging.ts`).
   */
  title: string
  /** Legacy display names of active participants — see header. */
  participants: string[]
  /** Creator profile id, or null on seeded ownerless rows (D14). */
  createdBy?: string | null
  /** Full ISO timestamp (date + time) since Lot 4 (L4.3). */
  createdAt: string
  /** Full ISO timestamp of the last activity (message / membership). */
  updatedAt: string
  /**
   * Optional link to a Community group (L4.2, both directions).
   * Null/absent = standalone conversation. The link never grants
   * access by itself: only active conversation participants can
   * read the thread (L4.7).
   */
  communityGroupId?: string | null
}

/**
 * Lot 4 (L4.2) — membership of one person in one conversation.
 * Mirrors the planned Supabase table `conversation_participants`:
 * (`conversation_id`, `user_id`, `role` member/admin, `muted`,
 * `archived`, `joined_at`, `left_at`), unique per
 * (conversationId, userId) for known users.
 *
 * `userId: null` is the documented legacy case: a seeded participant
 * known only by display name (« Étudiant démo ») with no demo
 * persona id. Such a row is ownerless/read-only (D14): it grants
 * access to NO session, can never send/edit/be removed, and is
 * never an eligible recipient — inventing an id for it would invent
 * an identity. `displayName` is the snapshot shown in lists.
 *
 * `archived` / `muted` / `manualUnread` are PER PARTICIPANT (L4.6):
 * changing them touches only this row, never the other members.
 * `leftAt` set = the person left/was removed: history is kept for
 * the remaining participants, the departed person loses access.
 */
export interface ConversationParticipant {
  id: string
  conversationId: string
  /** Demo profile id, or null for a legacy seeded name (see header). */
  userId: string | null
  /** Display-name snapshot (persona name or legacy seeded name). */
  displayName: string
  /** `admin` manages group membership/title; private rows are `member`. */
  role: 'member' | 'admin'
  /** Per-participant mute (L4.5/L4.6): silences message notifications. */
  muted: boolean
  /** Per-participant archive (L4.6). */
  archived: boolean
  /** Manually marked unread (L4.6) without deleting read receipts. */
  manualUnread: boolean
  /** Full ISO timestamp of (re)joining. */
  joinedAt: string
  /** Full ISO timestamp of leaving/removal, or null while active. */
  leftAt?: string | null
}

/**
 * Lot 4 (L4.3) — delivery state of a message. In the local demo
 * there is no realtime and no server: `delivered` only means the
 * row is stored in this browser's demo store, visible to the other
 * participants in this same browser. `read` is derived from
 * `messageReads` (all known other active participants have read).
 */
export type MessageStatus = 'sent' | 'delivered' | 'read'

export interface Message {
  id: string
  conversationId: string
  author: string
  /**
   * Same ownerless convention as CommunityPost.authorId (D17): null on
   * seeded messages, the creating session's profile id on new ones.
   * Only a message whose authorId matches the current session renders
   * as "Vous". Seeded ownerless messages are read-only for everyone,
   * including the demo admin (D14): nobody can edit/delete them.
   */
  authorId?: string | null
  body: string
  /** Full ISO timestamp (date + time) since Lot 4 (L4.3). */
  createdAt: string
  /**
   * Legacy global read flag (pre-Lot 4), kept in sync by the
   * messaging service: true only when `status` is `read`. New code
   * must use `messageReads` / `status`, not this flag.
   */
  read: boolean
  status: MessageStatus
  /** Id of the quoted message in the same conversation (L4.4). */
  replyToId?: string | null
  /** Set when the author edits their own message (L4.4). */
  editedAt?: string | null
  /**
   * Soft delete by the author (L4.4): the row is kept until the demo
   * reset (T9.D5 default), renders as « Message supprimé », and its
   * body is excluded from search/previews by the messaging helpers.
   */
  deletedAt?: string | null
  /**
   * Lot 4 (L4.7): set (with `deletedAt`) when moderation removes
   * the message after a report. Renders as « Message supprimé par
   * la modération » for the participants — never a silent
   * disappearance, never an edit. The decision is traced in
   * `moderationActions`; there is no restore for a reported
   * private message.
   */
  moderationRemovedAt?: string | null
}

/**
 * Lot 4 (L4.3) — one read receipt. Mirrors the planned Supabase
 * table `message_reads` (`message_id`, `user_id`, `read_at`),
 * unique per (messageId, userId). Receipts are never deleted:
 * « mark unread » is the per-participant `manualUnread` flag.
 */
export interface MessageRead {
  id: string
  messageId: string
  userId: string
  /** Full ISO timestamp. */
  readAt: string
}

/**
 * Lot 4 — message attachment, TYPE ONLY (doc Lot 4 table:
 * `messageAttachments` forme définie, aucune donnée). There is no
 * collection, no upload and no file UI in Voie A: attachments need
 * Storage (F9.4, Voie B). This shape only prepares the bascule.
 */
export interface MessageAttachment {
  id: string
  messageId: string
  fileName: string
  mimeType?: string
  sizeBytes?: number
  /** Future Storage path (Voie B) — never set in the demo. */
  storagePath?: string
  createdAt: string
}

/**
 * Lot 3 (L3.7): the three legacy types plus the community /
 * messaging types (PLAN.md §11, extended with `group_membership` —
 * see NotificationPreferenceType). The demo notification store only
 * ever holds local in-app notifications — never email, never push.
 */
export type NotificationType =
  | 'system'
  | 'announcement'
  | 'account'
  | 'community_reply'
  | 'community_reaction'
  | 'group_post'
  | 'group_membership'
  | 'moderation'
  | 'message'

export interface NotificationItem {
  id: string
  /**
   * L3.7 recipient (documented minimal change): the profile id this
   * notification is addressed to. `undefined` = seeded GLOBAL
   * notification, visible to everyone (legacy behaviour, unchanged).
   * Local producers always write a `userId`; NotificationsPage shows
   * the globals plus the current session's own rows only.
   */
  userId?: string
  type: NotificationType
  title: string
  /**
   * Never put private content in the body: title + deep link only
   * (L3.7). A notification must never reveal the body of a private
   * message, a hidden post or a report — the reader opens the target
   * through `targetType` / `targetId` and the usual access guards
   * decide what they may see there.
   */
  body: string
  /**
   * Lot 3 (L3.7): deep-link target. `targetType` says what the link
   * opens (post, comment, group, profile, report); `targetId` is its
   * id. Both optional: legacy notifications have no target.
   * `community` (documented extension) links to the Community page
   * itself — used when there is no content to open for the recipient
   * (report reviewed, membership refused) without revealing anything.
   */
  targetType?:
    | 'post'
    | 'comment'
    | 'group'
    | 'profile'
    | 'report'
    | 'community'
    // Lot 4 (L4.5 preparation): deep link to a conversation the
    // recipient participates in. The link carries no message text;
    // the Messages page guards decide what is shown.
    | 'conversation'
  targetId?: string
  /**
   * Lot 4 (L4.5): id of the event that produced this notification
   * (the message id for `type: 'message'`). Deduplication key with
   * (`userId`, `type`): one message never notifies a participant
   * twice, even if the producer runs again.
   */
  sourceId?: string
  createdAt: string
  read: boolean
}

export type FavouriteItemType =
  | 'exam'
  | 'resource'
  | 'document'
  | 'club'
  | 'event'
  | 'post'

export interface Favourite {
  id: string
  itemType: FavouriteItemType
  itemId: string
  createdAt: string
}

/** Personal study note (demo only, stored locally). */
export interface StudyNote {
  id: string
  title: string
  content: string
  /** Demo subject the note is linked to (optional). */
  subjectId?: string
  /** Demo chapter the note is linked to (optional). */
  chapterId?: string
  /** Lot 6: pinned notes sort first. Absent on pre-Lot 6 records = false. */
  pinned?: boolean
  createdAt: string
  updatedAt: string
}

/** A flashcard deck, grouped by demo subject/chapter. */
export interface FlashcardDeck {
  id: string
  title: string
  /** Demo subject the deck belongs to (optional). */
  subjectId?: string
  /** Demo chapter the deck belongs to (optional). */
  chapterId?: string
  createdAt: string
}

export interface Flashcard {
  id: string
  deckId: string
  question: string
  answer: string
  /** Marked "known" in study mode (demo progress only). */
  known: boolean
  /**
   * Lot 6: number of study-mode answers recorded for this card
   * (known or unknown). Absent on pre-Lot 6 records = 0 recorded
   * reviews; the seeded `known` flags predate review counting and
   * are never back-filled with invented review counts.
   */
  reviews?: number
  /** Local date (YYYY-MM-DD) of the last recorded review, if any. */
  lastReviewedAt?: string
  createdAt: string
}

export type CalendarEventKind = 'exam' | 'deadline' | 'event' | 'session'

export type CalendarEventSource = 'exam' | 'task' | 'event' | 'manual'

/**
 * Demo calendar event. Dates are fictional examples: an 'exam' entry is
 * explicitly labelled as a demo example, never a real exam date.
 */
export interface CalendarEvent {
  id: string
  title: LocalizedText
  description: LocalizedText
  date: string
  kind: CalendarEventKind
  /** Where the event comes from; 'manual' = demo event created for the calendar. */
  source: CalendarEventSource
  /** Id of the source record when source is not 'manual'. */
  sourceId?: string
  location?: string
}

export interface DemoDatabase {
  announcements: Announcement[]
  departments: Department[]
  academicYears: AcademicYear[]
  specialties: Specialty[]
  chapters: Chapter[]
  levels: AcademicLevel[]
  groups: AcademicGroup[]
  subjects: Subject[]
  rooms: Room[]
  documents: DocumentItem[]
  timetable: TimetableEntry[]
  resources: ResourceItem[]
  students: DemoStudent[]
  results: ResultRecord[]
  gradeAudit: GradeAuditEntry[]
  exams: ExamPaper[]
  lostFound: LostFoundItem[]
  internships: Internship[]
  clubs: Club[]
  events: CampusEvent[]
  mapLocations: MapLocation[]
  studyTasks: StudyTask[]
  studySessions: StudySession[]
  communityPosts: CommunityPost[]
  communityComments: CommunityComment[]
  postReactions: PostReaction[]
  communityReports: CommunityReport[]
  moderationActions: ModerationAction[]
  /** Lot 3 (L3.1): community groups and their memberships. */
  communityGroups: CommunityGroup[]
  groupMemberships: GroupMembership[]
  /** Lot 3 (L3.6): user blocks (unique blockerId + blockedId). */
  userBlocks: UserBlock[]
  /** Lot 3 (L3.4): per-user privacy settings. */
  privacySettings: PrivacySettings[]
  /** Lot 3 (L3.7): per-user, per-type notification preferences. */
  notificationPreferences: NotificationPreference[]
  conversations: Conversation[]
  /** Lot 4 (L4.2): conversation memberships (source of truth). */
  conversationParticipants: ConversationParticipant[]
  messages: Message[]
  /** Lot 4 (L4.3): per-user read receipts. */
  messageReads: MessageRead[]
  notifications: NotificationItem[]
  favourites: Favourite[]
  /** Lot 8: demo admin permission switches (seeded all enabled). */
  adminPermissions: AdminPermissionSetting[]
  /** Lot 8: administration action trace (see AdminAuditEntry). */
  adminAudit: AdminAuditEntry[]
  studyNotes: StudyNote[]
  flashcardDecks: FlashcardDeck[]
  flashcards: Flashcard[]
  calendarEvents: CalendarEvent[]
}

export type DemoCollection = keyof DemoDatabase
