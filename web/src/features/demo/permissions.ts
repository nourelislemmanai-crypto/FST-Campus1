import type { AdminPermissionName } from '../../types/database'
import { createRecord, readDemoDatabaseSync } from './store'
import type { AdminAuditEntry, AdminPermissionSetting } from './types'
import { useDemoCollection } from './useDemoCollection'
import { createId } from './utils'

/**
 * Lot 8 — demo admin permissions, explicit and enforced.
 *
 * The five names mirror the real `admin_permissions` table. In the
 * demo they are switches stored in the local demo database
 * (`adminPermissions` collection, seeded all-enabled), toggled from
 * the admin dashboard, and checked by every surface they govern:
 *
 * - `manage_users`             → demo users card on the admin dashboard
 * - `manage_academic_structure`→ structure/documents/timetable/exams writes
 * - `manage_announcements`     → official announcement writes
 * - `moderate_content`         → moderation queue + pin/unpin
 * - `view_audit_logs`          → audit page + audit sections
 *
 * Honesty: this is demo JavaScript over localStorage, not security.
 * Anyone with access to this browser can reset the demo data; the
 * switches exist so the permission model is visible and testable.
 * Real enforcement arrives with Supabase RLS (later phase).
 */
export const ADMIN_PERMISSION_NAMES: readonly AdminPermissionName[] = [
  'manage_users',
  'manage_academic_structure',
  'manage_announcements',
  'moderate_content',
  'view_audit_logs',
]

/**
 * A missing row means enabled: pre-Lot 8 databases are merged over
 * the seed (which carries all five rows), and a row can only vanish
 * by hand-editing localStorage — the pre-Lot 8 behaviour (everything
 * allowed for the demo admin) is the documented fallback.
 */
export function permissionEnabled(
  settings: readonly AdminPermissionSetting[],
  name: AdminPermissionName,
): boolean {
  const row = settings.find((item) => item.id === name)
  return row ? row.enabled : true
}

/** Synchronous check for identity helpers that cannot await. */
export function hasAdminPermissionSync(name: AdminPermissionName): boolean {
  try {
    return permissionEnabled(readDemoDatabaseSync().adminPermissions, name)
  } catch {
    return true
  }
}

/**
 * Reactive permission state for pages. `ready` is false while the
 * collection loads: gated write controls should stay hidden until
 * ready so a disabled permission never flashes enabled controls.
 */
export function useAdminPermissions() {
  const collection = useDemoCollection('adminPermissions')
  const has = (name: AdminPermissionName) =>
    permissionEnabled(collection.items, name)
  return {
    settings: collection.items,
    loading: collection.loading,
    error: collection.error,
    ready: !collection.loading && !collection.error,
    has,
    update: collection.update,
    reload: collection.reload,
  }
}

/**
 * Append one entry to the administration trace (`adminAudit`).
 * Fire-and-forget from the caller's perspective: the demo action it
 * traces has already been applied; a failed trace write must not
 * roll the action back in this local demo.
 */
export async function logAdminAction(
  entry: Omit<AdminAuditEntry, 'id' | 'at'>,
): Promise<void> {
  try {
    await createRecord('adminAudit', {
      ...entry,
      id: createId('admin-audit'),
      at: new Date().toISOString(),
    })
  } catch {
    // Local demo only — see header.
  }
}
