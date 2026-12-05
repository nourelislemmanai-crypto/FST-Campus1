import type { AuthError } from '@supabase/supabase-js'
import type { AuthErrorCode } from './types'

const KNOWN_CODES = new Set<AuthErrorCode>([
  'invalid_credentials',
  'email_not_confirmed',
  'user_already_exists',
  'weak_password',
  'over_email_send_rate_limit',
  'same_password',
  'session_missing',
  'profile_unavailable',
])

export function toAuthErrorCode(error: AuthError): AuthErrorCode {
  const code = error.code as AuthErrorCode | undefined

  if (code && KNOWN_CODES.has(code)) {
    return code
  }

  if (error.name === 'AuthSessionMissingError') {
    return 'session_missing'
  }

  const message = error.message.toLowerCase()

  if (message.includes('invalid login credentials')) {
    return 'invalid_credentials'
  }

  if (message.includes('email not confirmed')) {
    return 'email_not_confirmed'
  }

  if (
    message.includes('already registered') ||
    message.includes('already been registered')
  ) {
    return 'user_already_exists'
  }

  if (message.includes('password should be at least')) {
    return 'weak_password'
  }

  if (message.includes('rate limit') || message.includes('too many')) {
    return 'over_email_send_rate_limit'
  }

  if (message.includes('different from the old password')) {
    return 'same_password'
  }

  if (message.includes('auth session missing')) {
    return 'session_missing'
  }

  return 'unknown'
}
