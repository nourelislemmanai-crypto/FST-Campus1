import type {
  AdminPermissionName,
  Profile,
  UserRole,
} from '../../types/database'

/**
 * Mock user/profile data for Demo Mode, used ONLY while `demoModeEnabled`
 * is true (see `./demoMode`).
 *
 * These are clearly fictional personas, not real accounts: the ids are
 * `demo-*`, the emails use the `@demo.fstsbz-campus` domain (not a real
 * domain), and the names say "Démo". No Supabase user is fabricated —
 * `user` stays `null` in Demo Mode; only the profile is mocked, and it
 * is labelled "Démo" everywhere it appears (banner, account page,
 * login). Nothing here is ever sent to a server: demo data lives in
 * this browser's `localStorage` only.
 *
 * Mock profile names are French-only (same known limitation as the
 * other demo personas in `features/demo/seed.ts`).
 */
const DEMO_CREATED_AT = '2026-12-06T00:00:00.000Z'

function demoProfile(
  role: UserRole,
  fullName: string,
  email: string,
): Profile {
  return {
    id: `demo-${role}`,
    role,
    full_name: fullName,
    email,
    phone: null,
    preferred_language: 'fr',
    avatar_url: null,
    is_active: true,
    created_at: DEMO_CREATED_AT,
    updated_at: DEMO_CREATED_AT,
  }
}

export const DEMO_USERS: Record<UserRole, Profile> = {
  student: demoProfile(
    'student',
    'Étudiante Démo',
    'demo.etudiant@demo.fstsbz-campus',
  ),
  teacher: demoProfile(
    'teacher',
    'Enseignant Démo',
    'demo.enseignant@demo.fstsbz-campus',
  ),
  admin: demoProfile(
    'admin',
    'Administrateur Démo',
    'demo.admin@demo.fstsbz-campus',
  ),
}

/**
 * Demo student personas (F3 / QA-D10-10): one mock profile per seeded
 * student record (`student-demo-a` / `-b` / `-c`, see
 * `features/demo/seed.ts`), so the demo login can connect as a second
 * student and QA-D10-10 can verify publish → visibility for student C.
 *
 * The profile `id` stays `demo-student` for all three personas on
 * purpose: it is the author id written on content a demo student
 * creates (`useDemoIdentity`), and D6/D14/D17 rely on that single
 * stable id. Only the display name/email and the linked student record
 * (resolved in `ResultsPage` from the session's `studentId`) differ
 * per persona. Persona A keeps exactly the historical
 * `DEMO_USERS.student` profile, so the default login is unchanged.
 */
export const DEMO_STUDENT_PERSONAS: Record<string, Profile> = {
  'student-demo-a': DEMO_USERS.student,
  'student-demo-b': demoProfile(
    'student',
    'Étudiante Démo B',
    'demo.etudiant-b@demo.fstsbz-campus',
  ),
  'student-demo-c': demoProfile(
    'student',
    'Étudiant Démo C',
    'demo.etudiant-c@demo.fstsbz-campus',
  ),
}

/**
 * Permissions shown on the demo admin account page. Demo data only:
 * there is no real `admin_permissions` row behind them.
 */
export const DEMO_ADMIN_PERMISSIONS: readonly AdminPermissionName[] = [
  'manage_users',
  'manage_academic_structure',
  'manage_announcements',
  'moderate_content',
  'view_audit_logs',
]
