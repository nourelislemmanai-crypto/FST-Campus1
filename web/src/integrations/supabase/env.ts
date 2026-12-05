const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? ''
const publishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? ''

export type SupabaseConfigError = 'missing' | 'secret_key'

function decodeJwtPayload(value: string): unknown {
  try {
    const segment = value.split('.')[1]

    if (!segment) {
      return null
    }

    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized.padEnd(
      normalized.length + ((4 - (normalized.length % 4)) % 4),
      '=',
    )

    return JSON.parse(atob(padded))
  } catch {
    return null
  }
}

function isSecretKey(value: string): boolean {
  if (value.startsWith('sb_secret_')) {
    return true
  }

  if (!value.startsWith('eyJ')) {
    return false
  }

  const payload = decodeJwtPayload(value)

  return (
    typeof payload === 'object' &&
    payload !== null &&
    'role' in payload &&
    payload.role === 'service_role'
  )
}

export const supabaseConfigError: SupabaseConfigError | null =
  !url || !publishableKey
    ? 'missing'
    : isSecretKey(publishableKey)
      ? 'secret_key'
      : null

export const supabaseUrl = url
export const supabasePublishableKey = publishableKey
