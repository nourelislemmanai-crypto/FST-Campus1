import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../../integrations/supabase'
import { supabaseConfigError } from '../../integrations/supabase/env'
import type { Profile } from '../../types/database'
import { AuthContext } from './authContext'
import { toAuthErrorCode } from './authErrors'
import type {
  AuthErrorCode,
  AuthResult,
  SignUpInput,
  SignUpResult,
} from './types'

function getRedirectUrl(path: string) {
  return `${window.location.origin}${path}`
}

/**
 * When Supabase is not configured, `supabase` is a Proxy that throws on
 * any property access. Nothing in this provider may touch it in that
 * case: the app runs as a self-contained demo with no session and no
 * profile, and every auth action fails safely instead of throwing.
 */
const authUnavailable = supabaseConfigError !== null

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  // No loading phase when Supabase is unavailable: there is no session
  // to wait for, the demo renders immediately.
  const [loading, setLoading] = useState(!authUnavailable)
  const [profileError, setProfileError] = useState<AuthErrorCode | null>(null)
  const profileRequest = useRef(0)
  const userId = session?.user.id ?? null

  const loadProfile = useCallback(async (id: string) => {
    if (authUnavailable) {
      return
    }

    const requestId = ++profileRequest.current

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .maybeSingle()

    if (requestId !== profileRequest.current) {
      return
    }

    if (error) {
      setProfile(null)
      setProfileError('profile_unavailable')
      return
    }

    if (!data) {
      setProfile(null)
      setProfileError('profile_unavailable')
      return
    }

    setProfileError(null)
    setProfile(data)
  }, [])

  useEffect(() => {
    if (authUnavailable) {
      return
    }

    let active = true

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) {
        return
      }

      setSession(data.session)
      setLoading(false)

      if (data.session) {
        void loadProfile(data.session.user.id)
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setLoading(false)

      if (nextSession) {
        void loadProfile(nextSession.user.id)
      } else {
        profileRequest.current += 1
        setProfile(null)
        setProfileError(null)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [loadProfile])

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      if (authUnavailable) {
        return { error: 'unknown' }
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      return { error: error ? toAuthErrorCode(error) : null }
    },
    [],
  )

  const signUp = useCallback(
    async ({
      fullName,
      email,
      password,
      role,
      language,
    }: SignUpInput): Promise<SignUpResult> => {
      if (authUnavailable) {
        return { error: 'unknown', needsEmailConfirmation: false }
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: getRedirectUrl('/auth/login'),
          data: {
            full_name: fullName.trim(),
            role,
            preferred_language: language,
          },
        },
      })

      if (error) {
        return {
          error: toAuthErrorCode(error),
          needsEmailConfirmation: false,
        }
      }

      return {
        error: null,
        needsEmailConfirmation: !data.session,
      }
    },
    [],
  )

  const signOut = useCallback(async () => {
    if (!authUnavailable) {
      await supabase.auth.signOut()
    }
    setSession(null)
    setProfile(null)
    setProfileError(null)
  }, [])

  const requestPasswordReset = useCallback(
    async (email: string): Promise<AuthResult> => {
      if (authUnavailable) {
        return { error: 'unknown' }
      }

      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: getRedirectUrl('/auth/reset-password'),
        },
      )

      return { error: error ? toAuthErrorCode(error) : null }
    },
    [],
  )

  const updatePassword = useCallback(
    async (password: string): Promise<AuthResult> => {
      if (authUnavailable) {
        return { error: 'unknown' }
      }

      const { error } = await supabase.auth.updateUser({ password })

      return { error: error ? toAuthErrorCode(error) : null }
    },
    [],
  )

  const refreshProfile = useCallback(async () => {
    if (authUnavailable) {
      return
    }
    if (userId) {
      await loadProfile(userId)
    }
  }, [userId, loadProfile])

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      role: profile?.role ?? null,
      loading,
      profileError,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      updatePassword,
      refreshProfile,
    }),
    [
      session,
      profile,
      loading,
      profileError,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      updatePassword,
      refreshProfile,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
