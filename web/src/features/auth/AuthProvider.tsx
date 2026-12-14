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
import type {
  AdminPermissionName,
  Profile,
  UserRole,
} from '../../types/database'
import { AuthContext } from './authContext'
import { toAuthErrorCode } from './authErrors'
import {
  clearDemoSession,
  readDemoSession,
  saveDemoSession,
  type DemoSession,
} from './demoSession'
import { demoModeEnabled } from './demoMode'
import {
  shouldKeepProfileOnLoadError,
  shouldLoadProfile,
} from './authSession'
import { DEMO_STUDENT_PERSONAS, DEMO_USERS } from './demoUsers'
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
 * case: the app runs without a real session and every auth action fails
 * safely instead of throwing. In Demo Mode (see `./demoMode`) a demo
 * session unlocks a clearly labelled mock profile instead; otherwise
 * there is no profile.
 */
const authUnavailable = supabaseConfigError !== null

/**
 * Demo Mode (see `./demoMode`): explicit `VITE_DEMO_MODE` flag + Vite
 * dev server + no Supabase config. When it is off, no demo session can
 * exist — the provider never reads one and `signInDemo` is a no-op.
 */
const demoActive = demoModeEnabled

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  // No loading phase when Supabase is unavailable: there is no session
  // to wait for, the demo renders immediately.
  const [loading, setLoading] = useState(!authUnavailable)
  const [profileError, setProfileError] = useState<AuthErrorCode | null>(null)
  const [adminPermissions, setAdminPermissions] = useState<
    AdminPermissionName[]
  >([])
  // Demo role session, only ever set while Demo Mode is enabled (see
  // `./demoMode`). It is read once from localStorage and kept in state
  // so route guards and layouts react to login/logout without a reload.
  const [demoSession, setDemoSession] = useState<DemoSession | null>(() =>
    demoActive ? readDemoSession() : null,
  )

  // A demo session stored by the old implicit-demo behaviour (or a
  // previous dev run) must never unlock anything once Demo Mode is off:
  // clear it from this browser.
  useEffect(() => {
    if (!demoActive) {
      clearDemoSession()
    }
  }, [])
  const profileRequest = useRef(0)
  // Id of the user whose profile is currently loaded. Lets auth events
  // for the same user (token refresh, tab refocus) skip the profile
  // reload entirely instead of risking a transient error wiping it.
  const loadedProfileUserId = useRef<string | null>(null)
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

    if (error || !data) {
      // A transient failure must never log a signed-in user out of
      // their space: keep the already loaded profile for this user.
      if (shouldKeepProfileOnLoadError(loadedProfileUserId.current, id)) {
        return
      }
      loadedProfileUserId.current = null
      setProfile(null)
      setAdminPermissions([])
      setProfileError('profile_unavailable')
      return
    }

    // A deactivated account gets no role and no space: RLS helpers
    // (current_user_role/is_admin) already require is_active, the UI
    // mirrors that instead of presenting a usable profile.
    if (!data.is_active) {
      loadedProfileUserId.current = null
      setProfile(null)
      setAdminPermissions([])
      setProfileError('account_inactive')
      return
    }

    loadedProfileUserId.current = id
    setProfileError(null)
    setProfile(data)

    if (data.role === 'admin') {
      const { data: rows, error: permError } = await supabase
        .from('admin_permissions')
        .select('permission')
        .eq('user_id', id)
      if (requestId === profileRequest.current) {
        setAdminPermissions(
          permError ? [] : (rows ?? []).map((row) => row.permission),
        )
      }
    } else {
      setAdminPermissions([])
    }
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
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession)
      setLoading(false)

      if (!nextSession) {
        profileRequest.current += 1
        loadedProfileUserId.current = null
        setProfile(null)
        setAdminPermissions([])
        setProfileError(null)
        return
      }

      // TOKEN_REFRESHED / USER_UPDATED for the same user must not
      // reload (and potentially wipe) the profile mid-navigation.
      if (
        shouldLoadProfile(
          event,
          nextSession.user.id,
          loadedProfileUserId.current,
        )
      ) {
        // Deferred: calling Supabase queries synchronously inside the
        // auth callback can deadlock on the auth lock (supabase-js
        // documented pitfall), leaving the profile unloaded.
        const id = nextSession.user.id
        setTimeout(() => {
          void loadProfile(id)
        }, 0)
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
    setAdminPermissions([])
    setProfileError(null)
  }, [])

  const signInDemo = useCallback((role: UserRole, studentId?: string) => {
    // Demo Mode only. When it is off (production build, flag unset, or
    // Supabase configured) this is a no-op, so a demo role can never
    // bypass real authentication.
    if (!demoActive) {
      return
    }
    setDemoSession(saveDemoSession(role, studentId))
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

  // In Demo Mode the visitor is the mock profile of their demo role
  // (see `./demoUsers`). Everywhere else the profile comes from
  // Supabase (or stays null). No Supabase user is fabricated: `user`
  // stays `null` in Demo Mode. For a demo student session with a
  // persona selected at login (F3 / QA-D10-10), the persona's profile
  // is used; otherwise the default student profile applies.
  const effectiveProfile =
    demoActive && demoSession
      ? demoSession.role === 'student' && demoSession.studentId
        ? (DEMO_STUDENT_PERSONAS[demoSession.studentId] ??
          DEMO_USERS.student)
        : DEMO_USERS[demoSession.role]
      : profile

  const hasAdminPermission = useCallback(
    (permission: AdminPermissionName) =>
      adminPermissions.includes(permission),
    [adminPermissions],
  )

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      profile: effectiveProfile,
      role: effectiveProfile?.role ?? null,
      loading,
      profileError,
      adminPermissions,
      hasAdminPermission,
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
      effectiveProfile,
      loading,
      profileError,
      adminPermissions,
      hasAdminPermission,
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
