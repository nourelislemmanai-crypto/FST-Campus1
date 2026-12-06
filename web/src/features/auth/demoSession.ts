import type { UserRole } from '../../types/database'

/**
 * Local demo session for the frontend demo, used ONLY while Demo Mode is
 * enabled (`demoModeEnabled` in `./demoMode`: explicit `VITE_DEMO_MODE`
 * flag + Vite dev server + no Supabase config).
 *
 * This is not authentication: it is a clearly labelled demo role stored
 * in this browser so the three role spaces (student / teacher / admin)
 * can be opened and tested without a backend. No real account, no real
 * data and no Supabase call are involved. The AuthProvider only ever
 * reads or honours this session while Demo Mode is enabled; otherwise a
 * stored session is cleared and ignored.
 */
export const DEMO_SESSION_KEY = 'fst-campus-demo-session'

export interface DemoSession {
  role: UserRole
  createdAt: string
}

const DEMO_ROLES: readonly UserRole[] = ['student', 'teacher', 'admin']

function isDemoRole(value: unknown): value is UserRole {
  return (
    typeof value === 'string' &&
    (DEMO_ROLES as readonly string[]).includes(value)
  )
}

export function readDemoSession(): DemoSession | null {
  try {
    const raw = window.localStorage.getItem(DEMO_SESSION_KEY)
    if (!raw) {
      return null
    }
    const parsed: unknown = JSON.parse(raw)
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('role' in parsed) ||
      !isDemoRole(parsed.role)
    ) {
      return null
    }
    return {
      role: parsed.role,
      createdAt:
        'createdAt' in parsed && typeof parsed.createdAt === 'string'
          ? parsed.createdAt
          : new Date().toISOString(),
    }
  } catch {
    return null
  }
}

export function saveDemoSession(role: UserRole): DemoSession {
  const session: DemoSession = { role, createdAt: new Date().toISOString() }
  window.localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session))
  return session
}

export function clearDemoSession(): void {
  window.localStorage.removeItem(DEMO_SESSION_KEY)
}
