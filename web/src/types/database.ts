export type UserRole = 'student' | 'teacher' | 'admin'
export type PreferredLanguage = 'fr' | 'ar'
export type AnnouncementAudience = 'all' | 'student' | 'teacher' | 'admin'
export type NotificationType =
  | 'system'
  | 'announcement'
  | 'account'
  | 'grade_submitted'
  | 'grade_rejected'
  | 'grade_under_review'
  | 'grade_published'
  | 'exam_published'
  | 'correction_published'
  | 'timetable_published'
  | 'document_published'
  | 'club_event'
  | 'report_filed'
  | 'community_reply'
  | 'community_reaction'
  | 'group_invitation'
  | 'group_approved'
  | 'message_received'
  | 'accepted_answer'
  | 'moderation_decision'
  | 'task_reminder'
export type AdminPermissionName =
  | 'manage_users'
  | 'manage_academic_structure'
  | 'manage_announcements'
  | 'moderate_content'
  | 'view_audit_logs'
  | 'publish_grades'
  | 'manage_documents'
  | 'manage_exam_archive'
  | 'manage_services'
  | 'manage_timetable'

/* Lot A — academic content (SQL 11). */
export type ResourceKind =
  | 'cours'
  | 'td'
  | 'tp'
  | 'exam'
  | 'correction'
  | 'other'
export type ContentStatus = 'draft' | 'published' | 'withdrawn'
export type ExamFileKind = 'paper' | 'correction'
export type TimetableEntryType = 'cours' | 'td' | 'tp' | 'other'
export type FavouriteTargetType =
  | 'subject'
  | 'chapter'
  | 'resource'
  | 'document'
  | 'exam_paper'
  | 'timetable_entry'

/* Lot C — directory / public profiles / privacy (SQL 13). */
export type ProfileDirectoryVisibility =
  | 'everyone'
  | 'authenticated'
  | 'nobody'
export type ProfileContactPreference =
  | 'everyone'
  | 'teachers_only'
  | 'nobody'

/* Lot D — community (SQL 14). */
export type CommunityGroupType =
  | 'class'
  | 'specialty'
  | 'level'
  | 'subject'
  | 'revision'
  | 'exam_revision'
  | 'teacher_official'
  | 'teacher_only'
export type CommunityGroupVisibility = 'public' | 'request' | 'invite'
export type GroupMembershipRole = 'member' | 'manager'
export type GroupMembershipStatus =
  | 'active'
  | 'pending'
  | 'invited'
  | 'rejected'
  | 'banned'
export type CommunityPostKind = 'discussion' | 'question'
export type CommunityContentStatus = 'visible' | 'hidden_pending' | 'removed'
export type PostReactionKind = 'like' | 'love' | 'idea' | 'thanks'
export type ReportTargetType =
  | 'post'
  | 'comment'
  | 'user'
  | 'message'
  /* Lot G (SQL 17): campus-life moderation targets. */
  | 'club'
  | 'club_event'
  | 'lost_found_item'
export type ReportCategory =
  | 'spam'
  | 'inappropriate'
  | 'harassment'
  | 'misinformation'
  | 'rights'
  | 'exam_leak'
  | 'other'
export type ReportStatus = 'open' | 'reviewed'

/* Lot E — messaging (SQL 15). Participants only: no admin read path
   exists for conversations/messages; the only moderation view of a
   private message is the reported-message snapshot in reports. */
export type ConversationType = 'direct' | 'group'
export type ConversationParticipantRole = 'member' | 'admin'
export type MessageReactionKind = 'like' | 'love' | 'idea' | 'thanks'
export type ModerationActionKind =
  | 'kept'
  | 'hidden'
  | 'removed'
  | 'restored'
  | 'warned'
  | 'pinned'
  | 'unpinned'

/* Lot F — productivity / revision (SQL 16). Strictly owner-only:
   another user AND the admin get 0 rows on every table below; there
   is no admin read path and no moderation exception. */
export type StudyTaskPriority = 'low' | 'medium' | 'high'
export type StudyTaskStatus = 'todo' | 'in_progress' | 'done'
export type StudyTaskRecurrence = 'none' | 'daily' | 'weekly'
export type PomodoroSessionType = 'focus' | 'short_break' | 'long_break'
export type PomodoroSessionStatus =
  | 'running'
  | 'paused'
  | 'completed'
  | 'abandoned'
export type CalendarReminderSource =
  | 'task'
  | 'timetable_entry'
  | 'exam_paper'
  | 'announcement'
export type ProgressGoalMetric =
  | 'tasks_completed'
  | 'focus_minutes'
  | 'cards_reviewed'
  | 'notes_created'

/* Lot G — campus life / content (SQL 17). */
export type CampusContentStatus = 'draft' | 'published' | 'archived'
export type ClubCategory =
  | 'tech'
  | 'culture'
  | 'sport'
  | 'science'
  | 'social'
  | 'other'
export type ClubMembershipRole = 'member' | 'manager'
export type ClubMembershipStatus =
  | 'active'
  | 'pending'
  | 'invited'
  | 'rejected'
  | 'banned'
export type ClubEventStatus = 'draft' | 'published' | 'cancelled'
export type ClubEventAudience = 'all' | 'members' | 'student' | 'teacher'
export type EventRegistrationStatus =
  | 'registered'
  | 'waitlisted'
  | 'cancelled'
export type LostFoundType = 'lost' | 'found'
export type LostFoundStatus = 'open' | 'claimed' | 'resolved' | 'removed'
export type LostFoundCategory =
  | 'electronics'
  | 'documents'
  | 'keys'
  | 'clothing'
  | 'other'
export type LostFoundContactPreference = 'in_app' | 'admin_relay'
export type InternshipStatus =
  | 'draft'
  | 'published'
  | 'expired'
  | 'archived'
export type StudentServiceCategory =
  | 'administration'
  | 'library'
  | 'guidance'
  | 'health'
  | 'sport'
  | 'other'
export type CampusPlaceCategory =
  | 'building'
  | 'service'
  | 'room'
  | 'landmark'
  | 'other'

/* Lot B — results / grades (SQL 12). */
export type GradeAssessmentType = 'ds' | 'tp' | 'exam' | 'other'
export type GradeAssessmentStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'published'
  | 'correcting'

export type Profile = {
  id: string
  role: UserRole
  full_name: string
  email: string
  phone: string | null
  preferred_language: PreferredLanguage
  avatar_url: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type StudentProfile = {
  user_id: string
  student_number: string | null
  department_id: string | null
  level_id: string | null
  group_id: string | null
  created_at: string
  updated_at: string
}

export type TeacherProfile = {
  user_id: string
  employee_number: string | null
  department_id: string | null
  title: string | null
  office_room: string | null
  created_at: string
  updated_at: string
}

export type AdminProfile = {
  user_id: string
  function_title: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export type AdminPermissionRecord = {
  id: string
  user_id: string
  permission: AdminPermissionName
  granted_by: string | null
  created_at: string
}

export type AcademicDepartment = {
  id: string
  code: string
  name_fr: string
  name_ar: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export type AcademicLevel = {
  id: string
  code: string
  name_fr: string
  name_ar: string
  rank: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export type AcademicGroup = {
  id: string
  department_id: string
  level_id: string
  code: string
  name_fr: string | null
  name_ar: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type AcademicAnnouncement = {
  id: string
  title_fr: string
  title_ar: string
  body_fr: string
  body_ar: string
  audience: AnnouncementAudience
  department_id: string | null
  level_id: string | null
  group_id: string | null
  is_published: boolean
  published_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export type TeacherGroup = {
  teacher_id: string
  group_id: string
  created_at: string
}

export type NotificationRecord = {
  id: string
  user_id: string
  title_fr: string
  title_ar: string
  body_fr: string
  body_ar: string
  type: NotificationType
  link: string | null
  is_read: boolean
  read_at: string | null
  created_at: string
}

export type NotificationPreference = {
  user_id: string
  type: NotificationType
  enabled: boolean
  created_at: string
  updated_at: string
}

export type AcademicSubject = {
  id: string
  department_id: string
  level_id: string | null
  semester: number | null
  academic_year: string | null
  code: string
  name_fr: string
  name_ar: string
  description_fr: string | null
  description_ar: string | null
  credits: number | null
  is_active: boolean
  created_by: string | null
  created_at: string
  updated_at: string
}

export type TeacherSubject = {
  teacher_id: string
  subject_id: string
  is_responsible: boolean
  created_at: string
}

export type SubjectChapter = {
  id: string
  subject_id: string
  position: number
  title_fr: string
  title_ar: string
  description_fr: string | null
  description_ar: string | null
  is_active: boolean
  created_by: string | null
  created_at: string
  updated_at: string
}

export type AcademicResource = {
  id: string
  subject_id: string
  chapter_id: string | null
  kind: ResourceKind
  title_fr: string
  title_ar: string
  description_fr: string | null
  description_ar: string | null
  storage_path: string | null
  file_name: string | null
  file_size_bytes: number | null
  mime_type: string | null
  external_url: string | null
  status: ContentStatus
  published_by: string | null
  published_at: string | null
  correction_authorized_by: string | null
  correction_authorized_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export type AdministrativeDocument = {
  id: string
  title_fr: string
  title_ar: string
  description_fr: string | null
  description_ar: string | null
  audience: AnnouncementAudience
  department_id: string | null
  level_id: string | null
  group_id: string | null
  storage_path: string | null
  file_name: string | null
  file_size_bytes: number | null
  mime_type: string | null
  status: ContentStatus
  published_by: string | null
  published_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export type ExamPaper = {
  id: string
  subject_id: string
  title_fr: string
  title_ar: string
  session_label: string | null
  academic_year: string | null
  semester: number | null
  exam_date: string | null
  source_note: string | null
  version: number
  status: ContentStatus
  withdrawn_reason: string | null
  created_by: string | null
  published_by: string | null
  published_at: string | null
  created_at: string
  updated_at: string
}

export type ExamFile = {
  id: string
  exam_paper_id: string
  kind: ExamFileKind
  storage_path: string
  file_name: string | null
  file_size_bytes: number | null
  mime_type: string | null
  is_published: boolean
  correction_authorized_by: string | null
  correction_authorized_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export type ExamDownload = {
  id: string
  user_id: string
  exam_file_id: string
  downloaded_at: string
}

export type TimetableEntry = {
  id: string
  group_id: string
  subject_id: string
  teacher_id: string | null
  weekday: number
  start_time: string
  end_time: string
  room: string | null
  entry_type: TimetableEntryType
  semester: number | null
  academic_year: string | null
  status: ContentStatus
  published_by: string | null
  published_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export type Favourite = {
  id: string
  user_id: string
  target_type: FavouriteTargetType
  target_id: string
  created_at: string
}

export type GradeAssessment = {
  id: string
  subject_id: string
  department_id: string | null
  level_id: string | null
  group_id: string | null
  teacher_id: string
  title_fr: string
  title_ar: string
  assessment_type: GradeAssessmentType
  semester: number | null
  academic_year: string | null
  assessment_date: string | null
  max_score: number
  coefficient: number | null
  status: GradeAssessmentStatus
  submitted_by: string | null
  submitted_at: string | null
  reviewed_by: string | null
  reviewed_at: string | null
  published_by: string | null
  published_at: string | null
  rejection_reason: string | null
  correction_reason: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export type GradeEntry = {
  id: string
  assessment_id: string
  student_id: string
  score: number | null
  is_absent: boolean
  entered_by: string | null
  updated_by: string | null
  created_at: string
  updated_at: string
}

export type GradeEntryNote = {
  entry_id: string
  note: string
  updated_by: string | null
  created_at: string
  updated_at: string
}

export type GradeAuditEvent = {
  id: string
  assessment_id: string | null
  entry_id: string | null
  student_id: string | null
  actor_id: string | null
  action: string
  from_status: GradeAssessmentStatus | null
  to_status: GradeAssessmentStatus | null
  reason: string | null
  metadata: Record<string, unknown>
  created_at: string
}

export type GradeRosterStudent = {
  student_id: string
  full_name: string
  student_number: string | null
}

export type ProfilePrivacySettings = {
  user_id: string
  directory_visibility: ProfileDirectoryVisibility
  show_department: boolean
  show_level: boolean
  show_group: boolean
  show_title: boolean
  show_office: boolean
  show_avatar: boolean
  contact_preference: ProfileContactPreference
  message_preference: ProfileContactPreference
  created_at: string
  updated_at: string
}

/**
 * Row returned by the SQL 13 public-profile RPCs. Deliberately has
 * NO email / phone / student_number / employee_number / admin notes:
 * the server never sends them to the directory.
 */
export type PublicProfileRow = {
  id: string
  full_name: string
  role: UserRole
  avatar_path: string | null
  department_id: string | null
  department_name_fr: string | null
  department_name_ar: string | null
  level_id: string | null
  level_name_fr: string | null
  level_name_ar: string | null
  group_id: string | null
  group_code: string | null
  group_name_fr: string | null
  group_name_ar: string | null
  title: string | null
  office_room: string | null
  contact_allowed: boolean
  message_allowed: boolean
  is_self: boolean
  is_directory_hidden: boolean
  total_count: number
}

export type CommunityGroup = {
  id: string
  name: string
  description: string | null
  type: CommunityGroupType
  visibility: CommunityGroupVisibility
  subject_id: string | null
  department_id: string | null
  level_id: string | null
  academic_group_id: string | null
  exam_session: string | null
  ends_at: string | null
  created_by: string | null
  archived_at: string | null
  archived_by: string | null
  created_at: string
  updated_at: string
}

export type GroupMembership = {
  id: string
  group_id: string
  user_id: string
  role: GroupMembershipRole
  status: GroupMembershipStatus
  invited_by: string | null
  created_at: string
  updated_at: string
}

export type CommunityPost = {
  id: string
  author_id: string | null
  group_id: string | null
  subject_id: string | null
  kind: CommunityPostKind
  title: string
  body: string
  anonymous: boolean
  status: CommunityContentStatus
  pinned: boolean
  pinned_by: string | null
  pinned_at: string | null
  edited_at: string | null
  deleted_at: string | null
  created_at: string
  updated_at: string
}

export type CommunityComment = {
  id: string
  post_id: string
  parent_id: string | null
  author_id: string | null
  body: string
  anonymous: boolean
  is_accepted: boolean
  accepted_by: string | null
  accepted_at: string | null
  status: CommunityContentStatus
  edited_at: string | null
  deleted_at: string | null
  created_at: string
  updated_at: string
}

export type PostReaction = {
  post_id: string
  user_id: string
  kind: PostReactionKind
  created_at: string
  updated_at: string
}

export type PostAttachment = {
  id: string
  post_id: string
  resource_id: string | null
  storage_path: string | null
  file_name: string | null
  file_size_bytes: number | null
  mime_type: string | null
  created_by: string | null
  created_at: string
}

export type UserBlock = {
  blocker_id: string
  blocked_id: string
  created_at: string
}

export type CommunityReport = {
  id: string
  reporter_id: string | null
  target_type: ReportTargetType
  target_id: string
  target_author_id: string | null
  category: ReportCategory
  reason: string
  status: ReportStatus
  reviewed_by: string | null
  reviewed_at: string | null
  snapshot_body: string | null
  snapshot_author_id: string | null
  snapshot_author_name: string | null
  snapshot_author_role: UserRole | null
  snapshot_created_at: string | null
  snapshot_conversation_type: string | null
  /* Server-side audit/purge link only; never returned by the queue. */
  snapshot_conversation_id: string | null
  snapshot_attachment_count: number | null
  created_at: string
  updated_at: string
}

export type ModerationAction = {
  id: string
  report_id: string | null
  target_type: ReportTargetType
  target_id: string
  target_author_id: string | null
  action: ModerationActionKind
  actor_id: string | null
  reason: string
  created_at: string
}

export type CommunitySeen = {
  user_id: string
  post_id: string
  seen_at: string
}

export type Conversation = {
  id: string
  type: ConversationType
  title: string | null
  direct_key: string | null
  community_group_id: string | null
  created_by: string | null
  last_message_at: string | null
  created_at: string
  updated_at: string
}

export type ConversationParticipant = {
  conversation_id: string
  user_id: string
  role: ConversationParticipantRole
  joined_at: string
  left_at: string | null
  last_read_at: string | null
  manual_unread: boolean
  muted: boolean
  archived_at: string | null
  created_at: string
  updated_at: string
}

export type Message = {
  id: string
  conversation_id: string
  sender_id: string | null
  body: string
  reply_to_id: string | null
  edited_at: string | null
  deleted_at: string | null
  moderation_removed_at: string | null
  created_at: string
  updated_at: string
}

export type MessageRead = {
  message_id: string
  user_id: string
  read_at: string
}

export type MessageReaction = {
  message_id: string
  user_id: string
  kind: MessageReactionKind
  created_at: string
  updated_at: string
}

export type MessageAttachment = {
  id: string
  message_id: string
  conversation_id: string
  storage_path: string
  file_name: string | null
  file_size_bytes: number | null
  mime_type: string | null
  created_by: string | null
  created_at: string
}

/** Row of list_my_conversations (SQL 15): own inbox entry only. */
export type MyConversationRow = {
  conversation_id: string
  type: ConversationType
  title: string | null
  community_group_id: string | null
  created_by: string | null
  created_at: string
  updated_at: string
  last_message_at: string | null
  my_role: ConversationParticipantRole
  my_muted: boolean
  my_archived_at: string | null
  my_manual_unread: boolean
  my_last_read_at: string | null
  my_joined_at: string
  participant_ids: string[]
  active_participant_count: number
  unread_count: number
  last_message_id: string | null
  last_message_sender_id: string | null
  last_message_body: string | null
  last_message_created_at: string | null
  last_message_deleted: boolean
  last_message_moderation_removed: boolean
  matched_message_count: number
  total_count: number
}

/** Row of list_conversation_messages (SQL 15): message + read receipts. */
export type ConversationMessageRow = Message & {
  read_count: number
  reader_ids: string[]
}

/** Row of search_my_messages (SQL 15): own conversations only. */
export type MessageSearchRow = {
  message_id: string
  conversation_id: string
  conversation_type: ConversationType
  conversation_title: string | null
  sender_id: string | null
  body: string
  created_at: string
  total_count: number
}

/** Row of search_community_posts (SQL 14): post + visible counts. */
export type CommunityPostSearchRow = CommunityPost & {
  comment_count: number
  reaction_count: number
  accepted_comment_id: string | null
  total_count: number
}

/** Row of list_community_groups (SQL 14): group + my membership. */
export type CommunityGroupListRow = CommunityGroup & {
  member_count: number
  post_count: number
  latest_post_at: string | null
  my_status: GroupMembershipStatus | null
  my_role: GroupMembershipRole | null
  total_count: number
}

/**
 * Row of moderation_queue (SQL 14). Deliberately has NO reporter id or
 * name: the reporter is never revealed, not even to moderators
 * through this queue. The real author (even anonymous) is shown.
 */
export type ModerationQueueRow = {
  report_id: string
  target_type: ReportTargetType
  target_id: string
  category: ReportCategory
  reason: string
  status: ReportStatus
  created_at: string
  reviewed_at: string | null
  target_title: string | null
  target_body: string | null
  target_author_id: string | null
  target_author_name: string | null
  target_author_role: UserRole | null
  target_anonymous: boolean
  target_status: CommunityContentStatus | null
  target_group_id: string | null
  target_post_id: string | null
  snapshot_body: string | null
  snapshot_author_name: string | null
  snapshot_author_role: UserRole | null
  snapshot_created_at: string | null
  snapshot_conversation_type: string | null
  snapshot_attachment_count: number | null
  open_reports_count: number
  total_count: number
}

/** Row of moderation_audit (SQL 14): traceability, no reporter. */
export type ModerationAuditRow = {
  id: string
  report_id: string | null
  target_type: ReportTargetType
  target_id: string
  target_author_id: string | null
  target_author_name: string | null
  target_author_role: UserRole | null
  action: ModerationActionKind
  actor_id: string | null
  actor_name: string | null
  actor_role: UserRole | null
  reason: string
  created_at: string
  total_count: number
}

export type StudyTask = {
  id: string
  user_id: string
  subject_id: string | null
  title: string
  description: string | null
  priority: StudyTaskPriority
  status: StudyTaskStatus
  due_at: string | null
  reminder_at: string | null
  reminder_sent_at: string | null
  recurrence: StudyTaskRecurrence
  recurrence_until: string | null
  completed_at: string | null
  spawned_next_task_id: string | null
  created_at: string
  updated_at: string
}

export type StudyNote = {
  id: string
  user_id: string
  subject_id: string | null
  chapter_id: string | null
  title: string
  body: string
  pinned: boolean
  tags: string[]
  created_at: string
  updated_at: string
}

export type NoteAttachment = {
  id: string
  note_id: string
  user_id: string
  storage_path: string
  file_name: string | null
  file_size_bytes: number | null
  mime_type: string | null
  created_at: string
}

export type FlashcardDeck = {
  id: string
  user_id: string
  subject_id: string | null
  chapter_id: string | null
  title: string
  description: string | null
  created_at: string
  updated_at: string
}

export type Flashcard = {
  id: string
  deck_id: string
  user_id: string
  subject_id: string | null
  front: string
  back: string
  position: number
  ease_factor: number
  interval_days: number
  repetitions: number
  lapses: number
  due_at: string
  last_reviewed_at: string | null
  created_at: string
  updated_at: string
}

export type FlashcardReview = {
  id: string
  card_id: string
  user_id: string
  quality: number
  ease_factor_after: number
  interval_days_after: number
  repetitions_after: number
  client_review_id: string
  reviewed_at: string
}

export type PomodoroSettings = {
  user_id: string
  focus_minutes: number
  short_break_minutes: number
  long_break_minutes: number
  cycles_before_long_break: number
  created_at: string
  updated_at: string
}

export type PomodoroSession = {
  id: string
  user_id: string
  session_type: PomodoroSessionType
  status: PomodoroSessionStatus
  subject_id: string | null
  task_id: string | null
  deck_id: string | null
  planned_seconds: number
  accumulated_seconds: number
  started_at: string
  resumed_at: string | null
  ended_at: string | null
  client_session_id: string
  created_at: string
  updated_at: string
}

export type CalendarReminder = {
  id: string
  user_id: string
  source_type: CalendarReminderSource
  source_id: string
  remind_at: string
  sent_at: string | null
  created_at: string
  updated_at: string
}

export type UserProgressGoal = {
  id: string
  user_id: string
  subject_id: string | null
  title: string
  metric: ProgressGoalMetric
  target_value: number
  period_start: string
  period_end: string
  created_at: string
  updated_at: string
}

/** Row of my_productivity_progress (SQL 16): separated indicators. */
export type ProductivityProgress = {
  tasks_total: number
  tasks_done: number
  tasks_open: number
  tasks_overdue: number
  notes_total: number
  decks_total: number
  cards_total: number
  cards_due: number
  cards_reviewed_total: number
  focus_sessions_completed: number
  focus_minutes_total: number
  focus_minutes_7d: number
}


/* Lot G rows (SQL 17). Content starts empty; nothing is seeded. */
export type Club = {
  id: string
  name_fr: string
  name_ar: string
  description_fr: string
  description_ar: string
  category: ClubCategory
  logo_path: string | null
  contact_email: string | null
  contact_phone: string | null
  contact_url: string | null
  meeting_info_fr: string | null
  meeting_info_ar: string | null
  source_url: string | null
  source_date: string | null
  status: CampusContentStatus
  published_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export type ClubMembership = {
  id: string
  club_id: string
  user_id: string
  role: ClubMembershipRole
  status: ClubMembershipStatus
  invited_by: string | null
  decided_by: string | null
  decided_at: string | null
  joined_at: string | null
  created_at: string
  updated_at: string
}

export type ClubEvent = {
  id: string
  club_id: string
  title_fr: string
  title_ar: string
  description_fr: string
  description_ar: string
  location_fr: string | null
  location_ar: string | null
  starts_at: string
  ends_at: string | null
  audience: ClubEventAudience
  capacity: number | null
  status: ClubEventStatus
  published_at: string | null
  cancelled_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export type ClubEventRegistration = {
  id: string
  event_id: string
  user_id: string
  status: EventRegistrationStatus
  registered_at: string
  cancelled_at: string | null
  created_at: string
  updated_at: string
}

export type LostFoundItem = {
  id: string
  item_type: LostFoundType
  title_fr: string
  title_ar: string | null
  description_fr: string
  description_ar: string | null
  category: LostFoundCategory
  location_fr: string | null
  location_ar: string | null
  occurred_at: string | null
  photo_path: string | null
  reporter_id: string
  status: LostFoundStatus
  contact_preference: LostFoundContactPreference
  /* claimed_by / resolved_by are NOT granted for direct select (SQL 17);
     the claimer identity is only revealed by get_lost_found_claim. */
  claimed_at: string | null
  resolved_at: string | null
  created_at: string
  updated_at: string
}

export type Internship = {
  id: string
  title_fr: string
  title_ar: string
  organization_fr: string
  organization_ar: string | null
  description_fr: string
  description_ar: string
  location_fr: string | null
  location_ar: string | null
  starts_on: string | null
  ends_on: string | null
  application_deadline: string | null
  department_id: string | null
  level_id: string | null
  application_url: string | null
  contact_email: string | null
  source_url: string | null
  source_date: string | null
  status: InternshipStatus
  published_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export type StudentService = {
  id: string
  name_fr: string
  name_ar: string
  description_fr: string
  description_ar: string
  category: StudentServiceCategory
  location_fr: string | null
  location_ar: string | null
  opening_hours_fr: string | null
  opening_hours_ar: string | null
  contact_email: string | null
  contact_phone: string | null
  contact_url: string | null
  source_url: string | null
  source_date: string | null
  status: CampusContentStatus
  published_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export type CampusPlace = {
  id: string
  name_fr: string
  name_ar: string
  description_fr: string | null
  description_ar: string | null
  category: CampusPlaceCategory
  building_fr: string | null
  building_ar: string | null
  floor: string | null
  room: string | null
  latitude: number | null
  longitude: number | null
  accessibility_fr: string | null
  accessibility_ar: string | null
  source_url: string | null
  source_date: string | null
  status: CampusContentStatus
  published_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

/** Row of club_summaries (SQL 17): counts + my own membership. */
export type ClubSummary = {
  club_id: string
  member_count: number
  my_role: ClubMembershipRole | null
  my_status: ClubMembershipStatus | null
}

/** Row of club_event_summaries (SQL 17). */
export type ClubEventSummary = {
  event_id: string
  registered_count: number
  waitlisted_count: number
  my_status: EventRegistrationStatus | null
}

/** Row of get_lost_found_claim (SQL 17): reporter/admin/claimer only. */
export type LostFoundClaim = {
  claimed_by: string | null
  claimed_at: string | null
  contact_preference: LostFoundContactPreference
}

type TableDefinition<Row, Insert, Update> = {
  Row: Row
  Insert: Insert
  Update: Update
  Relationships: []
}

export type Database = {
  public: {
    Tables: {
      profiles: TableDefinition<
        Profile,
        {
          id: string
          role?: UserRole
          full_name: string
          email: string
          phone?: string | null
          preferred_language?: PreferredLanguage
          avatar_url?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        },
        {
          role?: UserRole
          full_name?: string
          email?: string
          phone?: string | null
          preferred_language?: PreferredLanguage
          avatar_url?: string | null
          is_active?: boolean
        }
      >
      student_profiles: TableDefinition<
        StudentProfile,
        {
          user_id: string
          student_number?: string | null
          department_id?: string | null
          level_id?: string | null
          group_id?: string | null
        },
        {
          student_number?: string | null
          department_id?: string | null
          level_id?: string | null
          group_id?: string | null
        }
      >
      teacher_profiles: TableDefinition<
        TeacherProfile,
        {
          user_id: string
          employee_number?: string | null
          department_id?: string | null
          title?: string | null
          office_room?: string | null
        },
        {
          employee_number?: string | null
          department_id?: string | null
          title?: string | null
          office_room?: string | null
        }
      >
      admin_profiles: TableDefinition<
        AdminProfile,
        {
          user_id: string
          function_title?: string | null
          notes?: string | null
        },
        {
          function_title?: string | null
          notes?: string | null
        }
      >
      admin_permissions: TableDefinition<
        AdminPermissionRecord,
        {
          id?: string
          user_id: string
          permission: AdminPermissionName
          granted_by?: string | null
          created_at?: string
        },
        {
          permission?: AdminPermissionName
          granted_by?: string | null
        }
      >
      academic_departments: TableDefinition<
        AcademicDepartment,
        {
          id?: string
          code: string
          name_fr: string
          name_ar: string
          is_active?: boolean
        },
        {
          code?: string
          name_fr?: string
          name_ar?: string
          is_active?: boolean
        }
      >
      academic_levels: TableDefinition<
        AcademicLevel,
        {
          id?: string
          code: string
          name_fr: string
          name_ar: string
          rank: number
          is_active?: boolean
        },
        {
          code?: string
          name_fr?: string
          name_ar?: string
          rank?: number
          is_active?: boolean
        }
      >
      academic_groups: TableDefinition<
        AcademicGroup,
        {
          id?: string
          department_id: string
          level_id: string
          code: string
          name_fr?: string | null
          name_ar?: string | null
          is_active?: boolean
        },
        {
          department_id?: string
          level_id?: string
          code?: string
          name_fr?: string | null
          name_ar?: string | null
          is_active?: boolean
        }
      >
      academic_announcements: TableDefinition<
        AcademicAnnouncement,
        {
          id?: string
          title_fr: string
          title_ar: string
          body_fr: string
          body_ar: string
          audience?: AnnouncementAudience
          department_id?: string | null
          level_id?: string | null
          group_id?: string | null
          is_published?: boolean
          published_at?: string | null
          created_by?: string | null
        },
        {
          title_fr?: string
          title_ar?: string
          body_fr?: string
          body_ar?: string
          audience?: AnnouncementAudience
          department_id?: string | null
          level_id?: string | null
          group_id?: string | null
          is_published?: boolean
          published_at?: string | null
        }
      >
      notifications: TableDefinition<
        NotificationRecord,
        {
          id?: string
          user_id: string
          title_fr: string
          title_ar: string
          body_fr: string
          body_ar: string
          type?: NotificationType
          link?: string | null
          is_read?: boolean
          read_at?: string | null
        },
        {
          title_fr?: string
          title_ar?: string
          body_fr?: string
          body_ar?: string
          type?: NotificationType
          link?: string | null
          is_read?: boolean
          read_at?: string | null
        }
      >
      notification_preferences: TableDefinition<
        NotificationPreference,
        { user_id: string; type: NotificationType; enabled?: boolean },
        { enabled?: boolean }
      >
      academic_subjects: TableDefinition<
        AcademicSubject,
        { id?: string; department_id: string; level_id?: string | null; semester?: number | null; academic_year?: string | null; code: string; name_fr: string; name_ar: string; description_fr?: string | null; description_ar?: string | null; credits?: number | null; is_active?: boolean; created_by?: string | null },
        { department_id?: string; level_id?: string | null; semester?: number | null; academic_year?: string | null; code?: string; name_fr?: string; name_ar?: string; description_fr?: string | null; description_ar?: string | null; credits?: number | null; is_active?: boolean }
      >
      teacher_subjects: TableDefinition<
        TeacherSubject,
        { teacher_id: string; subject_id: string; is_responsible?: boolean },
        { is_responsible?: boolean }
      >
      subject_chapters: TableDefinition<
        SubjectChapter,
        { id?: string; subject_id: string; position: number; title_fr: string; title_ar: string; description_fr?: string | null; description_ar?: string | null; is_active?: boolean; created_by?: string | null },
        { subject_id?: string; position?: number; title_fr?: string; title_ar?: string; description_fr?: string | null; description_ar?: string | null; is_active?: boolean }
      >
      academic_resources: TableDefinition<
        AcademicResource,
        { id?: string; subject_id: string; chapter_id?: string | null; kind?: ResourceKind; title_fr: string; title_ar: string; description_fr?: string | null; description_ar?: string | null; storage_path?: string | null; file_name?: string | null; file_size_bytes?: number | null; mime_type?: string | null; external_url?: string | null; status?: ContentStatus; published_by?: string | null; published_at?: string | null; correction_authorized_by?: string | null; correction_authorized_at?: string | null; created_by?: string | null },
        { subject_id?: string; chapter_id?: string | null; kind?: ResourceKind; title_fr?: string; title_ar?: string; description_fr?: string | null; description_ar?: string | null; storage_path?: string | null; file_name?: string | null; file_size_bytes?: number | null; mime_type?: string | null; external_url?: string | null; status?: ContentStatus; published_by?: string | null; published_at?: string | null; correction_authorized_by?: string | null; correction_authorized_at?: string | null }
      >
      administrative_documents: TableDefinition<
        AdministrativeDocument,
        { id?: string; title_fr: string; title_ar: string; description_fr?: string | null; description_ar?: string | null; audience?: AnnouncementAudience; department_id?: string | null; level_id?: string | null; group_id?: string | null; storage_path?: string | null; file_name?: string | null; file_size_bytes?: number | null; mime_type?: string | null; status?: ContentStatus; published_by?: string | null; published_at?: string | null; created_by?: string | null },
        { title_fr?: string; title_ar?: string; description_fr?: string | null; description_ar?: string | null; audience?: AnnouncementAudience; department_id?: string | null; level_id?: string | null; group_id?: string | null; storage_path?: string | null; file_name?: string | null; file_size_bytes?: number | null; mime_type?: string | null; status?: ContentStatus; published_by?: string | null; published_at?: string | null }
      >
      exam_papers: TableDefinition<
        ExamPaper,
        { id?: string; subject_id: string; title_fr: string; title_ar: string; session_label?: string | null; academic_year?: string | null; semester?: number | null; exam_date?: string | null; source_note?: string | null; version?: number; status?: ContentStatus; withdrawn_reason?: string | null; created_by?: string | null; published_by?: string | null; published_at?: string | null },
        { subject_id?: string; title_fr?: string; title_ar?: string; session_label?: string | null; academic_year?: string | null; semester?: number | null; exam_date?: string | null; source_note?: string | null; version?: number; status?: ContentStatus; withdrawn_reason?: string | null; published_by?: string | null; published_at?: string | null }
      >
      exam_files: TableDefinition<
        ExamFile,
        { id?: string; exam_paper_id: string; kind: ExamFileKind; storage_path: string; file_name?: string | null; file_size_bytes?: number | null; mime_type?: string | null; is_published?: boolean; correction_authorized_by?: string | null; correction_authorized_at?: string | null; created_by?: string | null },
        { kind?: ExamFileKind; storage_path?: string; file_name?: string | null; file_size_bytes?: number | null; mime_type?: string | null; is_published?: boolean; correction_authorized_by?: string | null; correction_authorized_at?: string | null }
      >
      exam_downloads: TableDefinition<
        ExamDownload,
        { id?: string; user_id: string; exam_file_id: string; downloaded_at?: string },
        Record<string, never>
      >
      timetable_entries: TableDefinition<
        TimetableEntry,
        { id?: string; group_id: string; subject_id: string; teacher_id?: string | null; weekday: number; start_time: string; end_time: string; room?: string | null; entry_type?: TimetableEntryType; semester?: number | null; academic_year?: string | null; status?: ContentStatus; published_by?: string | null; published_at?: string | null; created_by?: string | null },
        { group_id?: string; subject_id?: string; teacher_id?: string | null; weekday?: number; start_time?: string; end_time?: string; room?: string | null; entry_type?: TimetableEntryType; semester?: number | null; academic_year?: string | null; status?: ContentStatus; published_by?: string | null; published_at?: string | null }
      >
      favourites: TableDefinition<
        Favourite,
        { id?: string; user_id: string; target_type: FavouriteTargetType; target_id: string },
        { target_type?: FavouriteTargetType; target_id?: string }
      >
      grade_assessments: TableDefinition<
        GradeAssessment,
        { id?: string; subject_id: string; department_id?: string | null; level_id?: string | null; group_id?: string | null; teacher_id: string; title_fr: string; title_ar: string; assessment_type?: GradeAssessmentType; semester?: number | null; academic_year?: string | null; assessment_date?: string | null; max_score: number; coefficient?: number | null; status?: GradeAssessmentStatus; rejection_reason?: string | null; correction_reason?: string | null; created_by?: string | null },
        { title_fr?: string; title_ar?: string; assessment_type?: GradeAssessmentType; semester?: number | null; academic_year?: string | null; assessment_date?: string | null; max_score?: number; coefficient?: number | null; department_id?: string | null; level_id?: string | null; group_id?: string | null; status?: GradeAssessmentStatus; rejection_reason?: string | null; correction_reason?: string | null }
      >
      grade_entries: TableDefinition<
        GradeEntry,
        { id?: string; assessment_id: string; student_id: string; score?: number | null; is_absent?: boolean; entered_by?: string | null; updated_by?: string | null },
        { score?: number | null; is_absent?: boolean; updated_by?: string | null }
      >
      grade_entry_notes: TableDefinition<
        GradeEntryNote,
        { entry_id: string; note: string; updated_by?: string | null },
        { note?: string; updated_by?: string | null }
      >
      grade_audit_events: TableDefinition<
        GradeAuditEvent,
        Record<string, never>,
        Record<string, never>
      >
      profile_privacy_settings: TableDefinition<
        ProfilePrivacySettings,
        {
          user_id: string
          directory_visibility?: ProfileDirectoryVisibility
          show_department?: boolean
          show_level?: boolean
          show_group?: boolean
          show_title?: boolean
          show_office?: boolean
          show_avatar?: boolean
          contact_preference?: ProfileContactPreference
          message_preference?: ProfileContactPreference
        },
        {
          directory_visibility?: ProfileDirectoryVisibility
          show_department?: boolean
          show_level?: boolean
          show_group?: boolean
          show_title?: boolean
          show_office?: boolean
          show_avatar?: boolean
          contact_preference?: ProfileContactPreference
          message_preference?: ProfileContactPreference
        }
      >
      community_groups: TableDefinition<
        CommunityGroup,
        { id?: string; name: string; description?: string | null; type: CommunityGroupType; visibility?: CommunityGroupVisibility; subject_id?: string | null; department_id?: string | null; level_id?: string | null; academic_group_id?: string | null; exam_session?: string | null; ends_at?: string | null; created_by?: string | null },
        { name?: string; description?: string | null; visibility?: CommunityGroupVisibility; ends_at?: string | null; archived_at?: string | null }
      >
      group_memberships: TableDefinition<
        GroupMembership,
        { id?: string; group_id: string; user_id: string; role?: GroupMembershipRole; status?: GroupMembershipStatus; invited_by?: string | null },
        { role?: GroupMembershipRole; status?: GroupMembershipStatus }
      >
      community_posts: TableDefinition<
        CommunityPost,
        { id?: string; author_id?: string | null; group_id?: string | null; subject_id?: string | null; kind?: CommunityPostKind; title: string; body: string; anonymous?: boolean },
        { title?: string; body?: string; anonymous?: boolean; deleted_at?: string | null }
      >
      community_comments: TableDefinition<
        CommunityComment,
        { id?: string; post_id: string; parent_id?: string | null; author_id?: string | null; body: string; anonymous?: boolean },
        { body?: string; anonymous?: boolean; deleted_at?: string | null }
      >
      post_reactions: TableDefinition<
        PostReaction,
        { post_id: string; user_id: string; kind?: PostReactionKind },
        { kind?: PostReactionKind }
      >
      post_attachments: TableDefinition<
        PostAttachment,
        { id?: string; post_id: string; resource_id?: string | null; storage_path?: string | null; file_name?: string | null; file_size_bytes?: number | null; mime_type?: string | null; created_by?: string | null },
        Record<string, never>
      >
      user_blocks: TableDefinition<
        UserBlock,
        { blocker_id: string; blocked_id: string },
        Record<string, never>
      >
      reports: TableDefinition<
        CommunityReport,
        Record<string, never>,
        Record<string, never>
      >
      moderation_actions: TableDefinition<
        ModerationAction,
        Record<string, never>,
        Record<string, never>
      >
      community_seen: TableDefinition<
        CommunitySeen,
        { user_id: string; post_id: string; seen_at?: string },
        { seen_at?: string }
      >
      /* Lot E: writes go through RPCs; direct writes exist only for
         own reactions / own attachment metadata (RLS + triggers). */
      conversations: TableDefinition<
        Conversation,
        Record<string, never>,
        Record<string, never>
      >
      conversation_participants: TableDefinition<
        ConversationParticipant,
        Record<string, never>,
        Record<string, never>
      >
      messages: TableDefinition<Message, Record<string, never>, Record<string, never>>
      message_reads: TableDefinition<
        MessageRead,
        Record<string, never>,
        Record<string, never>
      >
      message_reactions: TableDefinition<
        MessageReaction,
        { message_id: string; user_id: string; kind?: MessageReactionKind },
        { kind?: MessageReactionKind }
      >
      message_attachments: TableDefinition<
        MessageAttachment,
        {
          id?: string
          message_id: string
          conversation_id: string
          storage_path: string
          file_name?: string | null
          file_size_bytes?: number | null
          mime_type?: string | null
          created_by?: string | null
        },
        Record<string, never>
      >
      /* Lot F: owner-only; SRS/session/reminder-sent columns are
         RPC-only (not granted for direct writes in SQL 16). */
      study_tasks: TableDefinition<
        StudyTask,
        { id?: string; user_id: string; subject_id?: string | null; title: string; description?: string | null; priority?: StudyTaskPriority; status?: StudyTaskStatus; due_at?: string | null; reminder_at?: string | null; recurrence?: StudyTaskRecurrence; recurrence_until?: string | null },
        { subject_id?: string | null; title?: string; description?: string | null; priority?: StudyTaskPriority; status?: StudyTaskStatus; due_at?: string | null; reminder_at?: string | null; recurrence?: StudyTaskRecurrence; recurrence_until?: string | null }
      >
      study_notes: TableDefinition<
        StudyNote,
        { id?: string; user_id: string; subject_id?: string | null; chapter_id?: string | null; title: string; body?: string; pinned?: boolean; tags?: string[] },
        { subject_id?: string | null; chapter_id?: string | null; title?: string; body?: string; pinned?: boolean; tags?: string[] }
      >
      note_attachments: TableDefinition<
        NoteAttachment,
        { id?: string; note_id: string; user_id: string; storage_path: string; file_name?: string | null; file_size_bytes?: number | null; mime_type?: string | null },
        Record<string, never>
      >
      flashcard_decks: TableDefinition<
        FlashcardDeck,
        { id?: string; user_id: string; subject_id?: string | null; chapter_id?: string | null; title: string; description?: string | null },
        { subject_id?: string | null; chapter_id?: string | null; title?: string; description?: string | null }
      >
      flashcards: TableDefinition<
        Flashcard,
        { id?: string; deck_id: string; user_id: string; subject_id?: string | null; front: string; back: string; position?: number },
        { subject_id?: string | null; front?: string; back?: string; position?: number }
      >
      flashcard_reviews: TableDefinition<
        FlashcardReview,
        Record<string, never>,
        Record<string, never>
      >
      pomodoro_settings: TableDefinition<
        PomodoroSettings,
        { user_id: string; focus_minutes?: number; short_break_minutes?: number; long_break_minutes?: number; cycles_before_long_break?: number },
        { focus_minutes?: number; short_break_minutes?: number; long_break_minutes?: number; cycles_before_long_break?: number }
      >
      pomodoro_sessions: TableDefinition<
        PomodoroSession,
        Record<string, never>,
        Record<string, never>
      >
      calendar_reminders: TableDefinition<
        CalendarReminder,
        { id?: string; user_id: string; source_type: CalendarReminderSource; source_id: string; remind_at: string },
        { remind_at?: string }
      >
      user_progress_goals: TableDefinition<
        UserProgressGoal,
        { id?: string; user_id: string; subject_id?: string | null; title: string; metric: ProgressGoalMetric; target_value: number; period_start: string; period_end: string },
        { subject_id?: string | null; title?: string; metric?: ProgressGoalMetric; target_value?: number; period_start?: string; period_end?: string }
      >
      clubs: TableDefinition<
        Club,
        Partial<Club> & { name_fr: string; name_ar: string; description_fr: string; description_ar: string; created_by: string },
        Partial<Club>
      >
      club_memberships: TableDefinition<
        ClubMembership,
        { club_id: string; user_id: string; role?: ClubMembershipRole; status?: ClubMembershipStatus },
        { role?: ClubMembershipRole; status?: ClubMembershipStatus }
      >
      club_events: TableDefinition<
        ClubEvent,
        Partial<ClubEvent> & { club_id: string; title_fr: string; title_ar: string; description_fr: string; description_ar: string; starts_at: string; created_by: string },
        Partial<ClubEvent>
      >
      club_event_registrations: TableDefinition<
        ClubEventRegistration,
        { event_id: string; user_id: string; status?: EventRegistrationStatus },
        { status?: EventRegistrationStatus }
      >
      lost_found_items: TableDefinition<
        LostFoundItem,
        Partial<LostFoundItem> & { item_type: LostFoundType; title_fr: string; description_fr: string; reporter_id: string },
        Partial<LostFoundItem>
      >
      internships: TableDefinition<
        Internship,
        Partial<Internship> & { title_fr: string; title_ar: string; organization_fr: string; description_fr: string; description_ar: string; created_by: string },
        Partial<Internship>
      >
      student_services: TableDefinition<
        StudentService,
        Partial<StudentService> & { name_fr: string; name_ar: string; description_fr: string; description_ar: string; created_by: string },
        Partial<StudentService>
      >
      campus_places: TableDefinition<
        CampusPlace,
        Partial<CampusPlace> & { name_fr: string; name_ar: string; created_by: string },
        Partial<CampusPlace>
      >
    }
    Views: Record<string, never>
    Functions: {
      current_user_role: {
        Args: Record<string, never>
        Returns: UserRole | null
      }
      is_admin: {
        Args: Record<string, never>
        Returns: boolean
      }
      has_admin_permission: {
        Args: { permission_name: AdminPermissionName }
        Returns: boolean
      }
      current_user_department_id: {
        Args: Record<string, never>
        Returns: string | null
      }
      current_user_level_id: {
        Args: Record<string, never>
        Returns: string | null
      }
      current_user_group_ids: {
        Args: Record<string, never>
        Returns: string[]
      }
      current_user_level_ids: {
        Args: Record<string, never>
        Returns: string[]
      }
      current_user_department_ids: {
        Args: Record<string, never>
        Returns: string[]
      }
      mark_notification_read: {
        Args: { notification_id: string }
        Returns: undefined
      }
      exam_download_counts: {
        Args: Record<string, never>
        Returns: { exam_file_id: string; downloads: number }[]
      }
      grade_roster: {
        Args: { p_assessment_id: string }
        Returns: GradeRosterStudent[]
      }
      search_directory: {
        Args: {
          p_query?: string | null
          p_role?: UserRole | null
          p_department_id?: string | null
          p_level_id?: string | null
          p_group_id?: string | null
          p_limit?: number
          p_offset?: number
        }
        Returns: PublicProfileRow[]
      }
      get_public_profile: {
        Args: { p_user_id: string }
        Returns: PublicProfileRow[]
      }
      public_profiles: {
        Args: { p_user_ids: string[] }
        Returns: PublicProfileRow[]
      }
      search_community_posts: {
        Args: {
          p_query?: string | null
          p_group_id?: string | null
          p_subject_id?: string | null
          p_kind?: CommunityPostKind | null
          p_unanswered_only?: boolean
          p_sort?: string
          p_limit?: number
          p_offset?: number
        }
        Returns: CommunityPostSearchRow[]
      }
      list_community_groups: {
        Args: {
          p_query?: string | null
          p_type?: CommunityGroupType | null
          p_only_mine?: boolean
          p_limit?: number
          p_offset?: number
        }
        Returns: CommunityGroupListRow[]
      }
      get_community_post: {
        Args: { p_post_id: string }
        Returns: CommunityPostSearchRow[]
      }
      list_post_comments: {
        Args: { p_post_id: string }
        Returns: CommunityComment[]
      }
      find_duplicate_post: {
        Args: { p_title: string; p_body: string }
        Returns: string | null
      }
      accept_answer: {
        Args: { p_comment_id: string; p_accept?: boolean }
        Returns: undefined
      }
      set_post_pinned: {
        Args: { p_post_id: string; p_pinned: boolean; p_reason?: string }
        Returns: undefined
      }
      report_content: {
        Args: {
          p_target_type: ReportTargetType
          p_target_id: string
          p_category: ReportCategory
          p_reason: string
        }
        Returns: string
      }
      moderate_content: {
        Args: {
          p_report_id: string
          p_action: ModerationActionKind
          p_reason?: string
        }
        Returns: string
      }
      moderate_target: {
        Args: {
          p_target_type: ReportTargetType
          p_target_id: string
          p_action: ModerationActionKind
          p_reason?: string
        }
        Returns: string
      }
      moderation_queue: {
        Args: { p_status?: ReportStatus | null; p_limit?: number; p_offset?: number }
        Returns: ModerationQueueRow[]
      }
      moderation_audit: {
        Args: { p_limit?: number; p_offset?: number }
        Returns: ModerationAuditRow[]
      }
      is_conversation_participant: {
        Args: { p_conversation_id: string }
        Returns: boolean
      }
      create_or_get_direct_conversation: {
        Args: { p_recipient_id: string }
        Returns: { conversation_id: string; created: boolean }[]
      }
      create_group_conversation: {
        Args: {
          p_title: string
          p_participant_ids: string[]
          p_community_group_id?: string | null
        }
        Returns: string
      }
      add_conversation_participants: {
        Args: { p_conversation_id: string; p_user_ids: string[] }
        Returns: number
      }
      remove_conversation_participant: {
        Args: { p_conversation_id: string; p_user_id: string }
        Returns: undefined
      }
      leave_conversation: {
        Args: { p_conversation_id: string }
        Returns: undefined
      }
      set_conversation_participant_role: {
        Args: {
          p_conversation_id: string
          p_user_id: string
          p_role: ConversationParticipantRole
        }
        Returns: undefined
      }
      rename_group_conversation: {
        Args: { p_conversation_id: string; p_title: string }
        Returns: undefined
      }
      send_message: {
        Args: {
          p_conversation_id: string
          p_body: string
          p_reply_to_id?: string | null
          p_has_attachment?: boolean
        }
        Returns: string
      }
      edit_message: {
        Args: { p_message_id: string; p_body: string }
        Returns: undefined
      }
      delete_message: {
        Args: { p_message_id: string }
        Returns: undefined
      }
      mark_conversation_read: {
        Args: {
          p_conversation_id: string
          p_up_to_message_id?: string | null
        }
        Returns: number
      }
      set_conversation_state: {
        Args: {
          p_conversation_id: string
          p_muted?: boolean | null
          p_archived?: boolean | null
          p_manual_unread?: boolean | null
        }
        Returns: undefined
      }
      list_my_conversations: {
        Args: {
          p_query?: string | null
          p_archived?: boolean
          p_limit?: number
          p_offset?: number
        }
        Returns: MyConversationRow[]
      }
      list_conversation_messages: {
        Args: {
          p_conversation_id: string
          p_before_created_at?: string | null
          p_before_id?: string | null
          p_limit?: number
        }
        Returns: ConversationMessageRow[]
      }
      search_my_messages: {
        Args: { p_query: string; p_limit?: number; p_offset?: number }
        Returns: MessageSearchRow[]
      }
      my_unread_message_count: {
        Args: Record<string, never>
        Returns: number
      }
      review_flashcard: {
        Args: {
          p_card_id: string
          p_quality: number
          p_client_review_id: string
        }
        Returns: Flashcard
      }
      complete_study_task: {
        Args: { p_task_id: string; p_completed?: boolean }
        Returns: StudyTask
      }
      start_pomodoro_session: {
        Args: {
          p_client_session_id: string
          p_session_type?: PomodoroSessionType
          p_planned_seconds?: number
          p_subject_id?: string | null
          p_task_id?: string | null
          p_deck_id?: string | null
        }
        Returns: PomodoroSession
      }
      set_pomodoro_session_state: {
        Args: { p_session_id: string; p_action: string }
        Returns: PomodoroSession
      }
      my_productivity_progress: {
        Args: Record<string, never>
        Returns: ProductivityProgress
      }
      club_summaries: {
        Args: Record<string, never>
        Returns: ClubSummary[]
      }
      club_event_summaries: {
        Args: Record<string, never>
        Returns: ClubEventSummary[]
      }
      register_for_club_event: {
        Args: { p_event_id: string }
        Returns: ClubEventRegistration
      }
      cancel_club_event_registration: {
        Args: { p_event_id: string }
        Returns: ClubEventRegistration
      }
      claim_lost_found_item: {
        Args: { p_item_id: string }
        Returns: string
      }
      withdraw_lost_found_claim: {
        Args: { p_item_id: string }
        Returns: string
      }
      resolve_lost_found_item: {
        Args: { p_item_id: string }
        Returns: string
      }
      get_lost_found_claim: {
        Args: { p_item_id: string }
        Returns: LostFoundClaim[]
      }
      report_campus_life: {
        Args: {
          p_target_type: ReportTargetType
          p_target_id: string
          p_category: ReportCategory
          p_reason: string
        }
        Returns: string
      }
      moderate_campus_life: {
        Args: {
          p_target_type: ReportTargetType
          p_target_id: string
          p_action: ModerationActionKind
          p_reason?: string
        }
        Returns: string
      }
    }
    Enums: {
      user_role: UserRole
      preferred_language: PreferredLanguage
      announcement_audience: AnnouncementAudience
      notification_type: NotificationType
      admin_permission: AdminPermissionName
      resource_kind: ResourceKind
      content_status: ContentStatus
      exam_file_kind: ExamFileKind
      timetable_entry_type: TimetableEntryType
      favourite_target_type: FavouriteTargetType
      grade_assessment_type: GradeAssessmentType
      grade_assessment_status: GradeAssessmentStatus
      profile_directory_visibility: ProfileDirectoryVisibility
      profile_contact_preference: ProfileContactPreference
      community_group_type: CommunityGroupType
      community_group_visibility: CommunityGroupVisibility
      group_membership_role: GroupMembershipRole
      group_membership_status: GroupMembershipStatus
      community_post_kind: CommunityPostKind
      community_content_status: CommunityContentStatus
      post_reaction_kind: PostReactionKind
      report_target_type: ReportTargetType
      report_category: ReportCategory
      report_status: ReportStatus
      moderation_action_kind: ModerationActionKind
      conversation_type: ConversationType
      conversation_participant_role: ConversationParticipantRole
      message_reaction_kind: MessageReactionKind
      study_task_priority: StudyTaskPriority
      study_task_status: StudyTaskStatus
      study_task_recurrence: StudyTaskRecurrence
      pomodoro_session_type: PomodoroSessionType
      pomodoro_session_status: PomodoroSessionStatus
      calendar_reminder_source: CalendarReminderSource
      progress_goal_metric: ProgressGoalMetric
      campus_content_status: CampusContentStatus
      club_category: ClubCategory
      club_membership_role: ClubMembershipRole
      club_membership_status: ClubMembershipStatus
      club_event_status: ClubEventStatus
      club_event_audience: ClubEventAudience
      event_registration_status: EventRegistrationStatus
      lost_found_type: LostFoundType
      lost_found_status: LostFoundStatus
      lost_found_category: LostFoundCategory
      lost_found_contact_preference: LostFoundContactPreference
      internship_status: InternshipStatus
      student_service_category: StudentServiceCategory
      campus_place_category: CampusPlaceCategory
    }
    CompositeTypes: Record<string, never>
  }
}
