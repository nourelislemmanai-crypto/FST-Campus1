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
  /**
   * Demo student persona (F3 / QA-D10-10): which seeded student record
   * a demo student session is linked to (`student-demo-a` /
   * `student-demo-b` / `student-demo-c`, see `features/demo/seed.ts`).
   * Only meaningful for `role === 'student'`; absent means the default
   * persona `student-demo-a`. This is a login-time identity choice, not
   * an in-page switcher: once logged in, a student sees only their own
   * linked record and can never pick another student's grades.
   */
  studentId?: string
}

const DEMO_ROLES: readonly UserRole[] = ['student', 'teacher', 'admin']

/** Seeded student records a demo student session may be linked to. */
export const DEMO_STUDENT_IDS: readonly string[] = [
  'student-demo-a',
  'student-demo-b',
  'student-demo-c',
]

export const DEFAULT_DEMO_STUDENT_ID = 'student-demo-a'

function isDemoStudentId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    (DEMO_STUDENT_IDS as readonly string[]).includes(value)
  )
}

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
    // A stored persona from an older session (or a hand-edited value)
    // that is not a known seeded student id is dropped, never honoured.
    const studentId =
      'studentId' in parsed && isDemoStudentId(parsed.studentId)
        ? parsed.studentId
        : undefined
    return {
      role: parsed.role,
      createdAt:
        'createdAt' in parsed && typeof parsed.createdAt === 'string'
          ? parsed.createdAt
          : new Date().toISOString(),
      ...(studentId ? { studentId } : {}),
    }
  } catch {
    return null
  }
}

export function saveDemoSession(role: UserRole, studentId?: string): DemoSession {
  // The persona only applies to a student session, and only when it is
  // one of the seeded student ids; anything else falls back to the
  // default persona (no `studentId` stored).
  const session: DemoSession = {
    role,
    createdAt: new Date().toISOString(),
    ...(role === 'student' && studentId && isDemoStudentId(studentId)
      ? { studentId }
      : {}),
  }
  window.localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session))
  return session
}

export function clearDemoSession(): void {
  window.localStorage.removeItem(DEMO_SESSION_KEY)
}
