export type UserRole = 'student' | 'teacher' | 'admin'
export type PreferredLanguage = 'fr' | 'ar'
export type AnnouncementAudience = 'all' | 'student' | 'teacher' | 'admin'
export type NotificationType = 'system' | 'announcement' | 'account'
export type AdminPermissionName =
  | 'manage_users'
  | 'manage_academic_structure'
  | 'manage_announcements'
  | 'moderate_content'
  | 'view_audit_logs'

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
    }
    Enums: {
      user_role: UserRole
      preferred_language: PreferredLanguage
      announcement_audience: AnnouncementAudience
      notification_type: NotificationType
      admin_permission: AdminPermissionName
    }
    CompositeTypes: Record<string, never>
  }
}
