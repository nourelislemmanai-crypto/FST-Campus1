import type { Session, User } from '@supabase/supabase-js'
import type { Profile, UserRole } from '../../types/database'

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
  signIn: (email: string, password: string) => Promise<AuthResult>
  signUp: (input: SignUpInput) => Promise<SignUpResult>
  signOut: () => Promise<void>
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
