/**
 * Lot H — missing-schema detection.
 *
 * Reality (2026-12-14): foundations SQL 01–07 are executed on the
 * real project, SQL 10–19 are not yet. A module whose tables/RPCs
 * live in a not-yet-executed file must degrade to a clear honest
 * "not installed yet — run SQL file X" state, never a raw PostgREST
 * error, crash, infinite loading or demo data.
 *
 * `backendError()` (client.ts) normalizes such backend messages to
 * `missing_schema:<file>` and records the lowest missing file so
 * the global banner (MissingSchemaBanner) can name it in FR/AR.
 */

export const SQL_FILE_BY_TABLE: Record<string, string> = {
  // SQL 11 — academic content
  academic_subjects: '11_academic_content.sql',
  teacher_subjects: '11_academic_content.sql',
  subject_chapters: '11_academic_content.sql',
  academic_resources: '11_academic_content.sql',
  administrative_documents: '11_academic_content.sql',
  exam_papers: '11_academic_content.sql',
  exam_files: '11_academic_content.sql',
  exam_downloads: '11_academic_content.sql',
  timetable_entries: '11_academic_content.sql',
  favourites: '11_academic_content.sql',
  // SQL 12 — grades
  grade_assessments: '12_results_grades.sql',
  grade_entries: '12_results_grades.sql',
  grade_entry_notes: '12_results_grades.sql',
  grade_audit_events: '12_results_grades.sql',
  // SQL 13 — directory / privacy
  profile_privacy_settings: '13_directory_privacy.sql',
  // SQL 14 — community
  community_groups: '14_community.sql',
  group_memberships: '14_community.sql',
  community_posts: '14_community.sql',
  community_comments: '14_community.sql',
  post_reactions: '14_community.sql',
  post_attachments: '14_community.sql',
  user_blocks: '14_community.sql',
  reports: '14_community.sql',
  moderation_actions: '14_community.sql',
  community_seen: '14_community.sql',
  // SQL 15 — messaging
  conversations: '15_messaging.sql',
  conversation_participants: '15_messaging.sql',
  messages: '15_messaging.sql',
  message_reads: '15_messaging.sql',
  message_reactions: '15_messaging.sql',
  message_attachments: '15_messaging.sql',
  message_purge_runs: '15_messaging.sql',
  // SQL 16 — productivity
  study_tasks: '16_productivity.sql',
  study_notes: '16_productivity.sql',
  note_attachments: '16_productivity.sql',
  flashcard_decks: '16_productivity.sql',
  flashcards: '16_productivity.sql',
  flashcard_reviews: '16_productivity.sql',
  pomodoro_settings: '16_productivity.sql',
  pomodoro_sessions: '16_productivity.sql',
  calendar_reminders: '16_productivity.sql',
  user_progress_goals: '16_productivity.sql',
  // SQL 17 — campus life
  clubs: '17_campus_life.sql',
  club_memberships: '17_campus_life.sql',
  club_events: '17_campus_life.sql',
  club_event_registrations: '17_campus_life.sql',
  lost_found_items: '17_campus_life.sql',
  internships: '17_campus_life.sql',
  student_services: '17_campus_life.sql',
  campus_places: '17_campus_life.sql',
  // SQL 19 — notification preferences
  notification_preferences: '19_notification_preferences.sql',
}

export const SQL_FILE_BY_FUNCTION: Record<string, string> = {
  exam_download_counts: '11_academic_content.sql',
  grade_roster: '12_results_grades.sql',
  search_directory: '13_directory_privacy.sql',
  get_public_profile: '13_directory_privacy.sql',
  public_profiles: '13_directory_privacy.sql',
  search_community_posts: '14_community.sql',
  list_community_groups: '14_community.sql',
  get_community_post: '14_community.sql',
  list_post_comments: '14_community.sql',
  accept_answer: '14_community.sql',
  set_post_pinned: '14_community.sql',
  find_duplicate_post: '14_community.sql',
  report_content: '14_community.sql',
  moderate_content: '14_community.sql',
  moderate_target: '14_community.sql',
  moderation_queue: '14_community.sql',
  moderation_audit: '14_community.sql',
  create_or_get_direct_conversation: '15_messaging.sql',
  create_group_conversation: '15_messaging.sql',
  add_conversation_participants: '15_messaging.sql',
  remove_conversation_participant: '15_messaging.sql',
  leave_conversation: '15_messaging.sql',
  set_conversation_participant_role: '15_messaging.sql',
  rename_group_conversation: '15_messaging.sql',
  send_message: '15_messaging.sql',
  edit_message: '15_messaging.sql',
  delete_message: '15_messaging.sql',
  mark_conversation_read: '15_messaging.sql',
  set_conversation_state: '15_messaging.sql',
  list_my_conversations: '15_messaging.sql',
  list_conversation_messages: '15_messaging.sql',
  search_my_messages: '15_messaging.sql',
  my_unread_message_count: '15_messaging.sql',
  review_flashcard: '16_productivity.sql',
  complete_study_task: '16_productivity.sql',
  start_pomodoro_session: '16_productivity.sql',
  set_pomodoro_session_state: '16_productivity.sql',
  my_productivity_progress: '16_productivity.sql',
  club_summaries: '17_campus_life.sql',
  club_event_summaries: '17_campus_life.sql',
  register_for_club_event: '17_campus_life.sql',
  cancel_club_event_registration: '17_campus_life.sql',
  claim_lost_found_item: '17_campus_life.sql',
  withdraw_lost_found_claim: '17_campus_life.sql',
  resolve_lost_found_item: '17_campus_life.sql',
  get_lost_found_claim: '17_campus_life.sql',
  report_campus_life: '17_campus_life.sql',
  moderate_campus_life: '17_campus_life.sql',
}

const MISSING_PATTERNS: RegExp[] = [
  /could not find the table '(?:public\.)?([a-z_]+)'/i,
  /relation "(?:public\.)?([a-z_]+)" does not exist/i,
  /could not find the function (?:public\.)?([a-z_]+)/i,
  /function (?:public\.)?([a-z_]+)\([^)]*\) does not exist/i,
]

/**
 * Returns the SQL file to run, '' when the schema is missing but the
 * object is unknown, or null when this is not a missing-schema error.
 */
export function missingSchemaFile(message: string): string | null {
  if (!message) return null
  if (message.startsWith('missing_schema:')) {
    return message.slice('missing_schema:'.length)
  }
  for (const pattern of MISSING_PATTERNS) {
    const match = message.match(pattern)
    if (match) {
      const name = match[1].toLowerCase()
      return SQL_FILE_BY_TABLE[name] ?? SQL_FILE_BY_FUNCTION[name] ?? ''
    }
  }
  // Enum value added by SQL 10 not present yet.
  if (/invalid input value for enum/i.test(message)) {
    return '10_enum_extensions.sql'
  }
  if (/schema cache/i.test(message) && /could not find/i.test(message)) {
    return ''
  }
  return null
}

export function isMissingSchemaError(error: string | null): boolean {
  return error !== null && missingSchemaFile(error) !== null
}

/* Global record for the banner (lowest missing file wins). */
let recordedFile: string | null = null
export const MISSING_SCHEMA_EVENT = 'fstsbz:missing-schema'

export function recordMissingSchema(file: string): void {
  if (
    recordedFile === null ||
    (file !== '' && (recordedFile === '' || file < recordedFile))
  ) {
    recordedFile = file
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(MISSING_SCHEMA_EVENT))
  }
}

export function recordedMissingSchemaFile(): string | null {
  return recordedFile
}

export function clearRecordedMissingSchema(): void {
  recordedFile = null
}

/**
 * Optional lookups (e.g. notification preferences before SQL 19)
 * must not raise the global banner on a page that otherwise works.
 */
let suppressRecord = false
export async function withoutMissingSchemaRecord<T>(
  run: () => Promise<T>,
): Promise<T> {
  suppressRecord = true
  try {
    return await run()
  } finally {
    suppressRecord = false
  }
}
export function missingSchemaRecordSuppressed(): boolean {
  return suppressRecord
}
