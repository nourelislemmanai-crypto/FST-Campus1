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
    }
    CompositeTypes: Record<string, never>
  }
}
