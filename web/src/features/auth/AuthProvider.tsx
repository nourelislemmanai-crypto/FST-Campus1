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
import type { Profile, UserRole } from '../../types/database'
import { AuthContext } from './authContext'
import { toAuthErrorCode } from './authErrors'
import {
  clearDemoSession,
  readDemoSession,
  saveDemoSession,
  type DemoSession,
} from './demoSession'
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
  // Demo role session, only ever used while Supabase is unconfigured.
  // It is read once from localStorage and kept in state so route guards
  // and layouts react to login/logout without a reload.
  const [demoSession, setDemoSession] = useState<DemoSession | null>(() =>
    authUnavailable ? readDemoSession() : null,
  )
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
    // A demo logout clears the local demo session too.
    clearDemoSession()
    setDemoSession(null)
    setSession(null)
    setProfile(null)
    setProfileError(null)
  }, [])

  const signInDemo = useCallback((role: UserRole) => {
    // Demo mode exists only while Supabase is unconfigured. When the
    // backend is configured the real auth path applies and this is a
    // no-op, so a demo role can never bypass real authentication.
    if (!authUnavailable) {
      return
    }
    setDemoSession(saveDemoSession(role))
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
      demoSession,
      signIn,
      signUp,
      signOut,
      signInDemo,
      requestPasswordReset,
      updatePassword,
      refreshProfile,
    }),
    [
      session,
      profile,
      loading,
      profileError,
      demoSession,
      signIn,
      signUp,
      signOut,
      signInDemo,
      requestPasswordReset,
      updatePassword,
      refreshProfile,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
