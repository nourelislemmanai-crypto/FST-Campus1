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

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [profileError, setProfileError] = useState<AuthErrorCode | null>(null)
  const profileRequest = useRef(0)
  const userId = session?.user.id ?? null

  const loadProfile = useCallback(async (id: string) => {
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
    await supabase.auth.signOut()
    setSession(null)
    setProfile(null)
    setProfileError(null)
  }, [])

  const requestPasswordReset = useCallback(
    async (email: string): Promise<AuthResult> => {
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
      const { error } = await supabase.auth.updateUser({ password })

      return { error: error ? toAuthErrorCode(error) : null }
    },
    [],
  )

  const refreshProfile = useCallback(async () => {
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
