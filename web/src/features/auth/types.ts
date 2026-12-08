import type { Session, User } from '@supabase/supabase-js'
import type {
  AdminPermissionName,
  Profile,
  UserRole,
} from '../../types/database'
import type { DemoSession } from './demoSession'

export type PublicSignUpRole = 'student' | 'teacher'

export type ValidationErrorKey =
  | 'required'
  | 'email'
  | 'nameMin'
  | 'passwordMin'
  | 'passwordMismatch'

export type AuthErrorCode =
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'user_already_exists'
  | 'weak_password'
  | 'over_email_send_rate_limit'
  | 'same_password'
  | 'session_missing'
  | 'profile_unavailable'
  | 'account_inactive'
  | 'unknown'

export interface AuthResult {
  error: AuthErrorCode | null
}

export interface SignUpResult extends AuthResult {
  needsEmailConfirmation: boolean
}

export interface SignUpInput {
  fullName: string
  email: string
  password: string
  role: PublicSignUpRole
  language: 'fr' | 'ar'
}

export interface AuthContextValue {
  session: Session | null
  user: User | null
  profile: Profile | null
  role: UserRole | null
  loading: boolean
  profileError: AuthErrorCode | null
  /**
   * Real admin permissions from `admin_permissions` (server rows).
   * Empty for non-admins and in Demo Mode (demo switches are separate).
   * UI gating only — RLS is the real enforcement.
   */
  adminPermissions: AdminPermissionName[]
  hasAdminPermission: (permission: AdminPermissionName) => boolean
  /**
   * Demo role session, set only while Supabase is not configured.
   * Never a real authentication: it only unlocks the demo role spaces.
   */
  demoSession: DemoSession | null
  signIn: (email: string, password: string) => Promise<AuthResult>
  signUp: (input: SignUpInput) => Promise<SignUpResult>
  signOut: () => Promise<void>
  /**
   * Enter as a demo role. No-op when Supabase is configured: the real
   * auth path applies there and no demo mode is offered. The optional
   * `studentId` selects a demo student persona (F3 / QA-D10-10); it
   * only applies to the student role and must be one of the seeded
   * student ids — anything else falls back to the default persona.
   */
  signInDemo: (role: UserRole, studentId?: string) => void
  requestPasswordReset: (email: string) => Promise<AuthResult>
  updatePassword: (password: string) => Promise<AuthResult>
  refreshProfile: () => Promise<void>
}

export function roleHome(role: UserRole | null | undefined): string {
  switch (role) {
    case 'teacher':
      return '/espace/enseignant'
    case 'admin':
      return '/espace/administration'
    case 'student':
      return '/espace/etudiant'
    default:
      return '/compte'
  }
}
