import { useEffect, useState } from 'react'
import { useAuth } from './useAuth'
import { hasAdminPermissionSync } from '../demo/permissions'
import { subscribeCollection } from '../demo/store'

/**
 * ONE shared demo-identity helper (Phase 0, §5.1 Vague 0).
 *
 * D6 / D10 / D14 / D15 / D16 / D17 all need the same notion of "the
 * current demo user": the display name to sign new content with, the
 * stable profile id to compare ownership against (`authorId`), whether
 * a session exists at all, and whether the session is the demo admin.
 * Every page resolves identity through this hook — no page keeps its
 * own hardcoded author name or its own session check.
 *
 * Demo Mode: `profile.id` is `demo-student` / `demo-teacher` /
 * `demo-admin` (see `./demoUsers`). A real session carries the real
 * Supabase profile id instead. Either way the id is stable per
 * account, so `authorId` written by one session can be compared by
 * another. Seeded content has no `authorId` (null): it is ownerless
 * showcase content — it never renders as "Vous" and nobody owns it.
 */
export function useDemoIdentity() {
  const { session, user, profile, role, demoSession } = useAuth()

  /** Name shown as the author of content this session creates. */
  const displayName = profile?.full_name ?? user?.email ?? null
  /** Stable id of the current profile, or null without a session. */
  const sessionProfileId = profile?.id ?? null
  const isLoggedIn = Boolean(session || demoSession)
  /** Demo admin persona only — the D16 announcements gate. */
  const isDemoAdmin = demoSession !== null && role === 'admin'
  /**
   * Admin moderation (`moderate_content`). Lot 8: in Demo Mode the
   * permission is the actual switch stored in the demo database
   * (toggled from the admin dashboard, seeded enabled) — turning it
   * off really suspends moderation here and in the queue. For a real
   * session the frontend holds no admin_permissions row, so the
   * admin role stands in — the real enforcement point is RLS in the
   * Supabase bascule (later phase), not this demo UI.
   */
  const [, setPermissionsTick] = useState(0)
  useEffect(
    () =>
      subscribeCollection('adminPermissions', () =>
        setPermissionsTick((tick) => tick + 1),
      ),
    [],
  )
  const canModerate =
    role === 'admin' &&
    (demoSession ? hasAdminPermissionSync('moderate_content') : true)
  /**
   * True only for content actually created by the current session:
   * the stored `authorId` must be present and equal the session
   * profile id. Ownerless (seeded) content is never "mine".
   */
  const isOwnAuthorId = (authorId?: string | null): boolean =>
    authorId != null &&
    sessionProfileId !== null &&
    authorId === sessionProfileId

  return {
    displayName,
    sessionProfileId,
    isLoggedIn,
    isDemoAdmin,
    canModerate,
    isOwnAuthorId,
    role,
    demoSession,
  }
}
