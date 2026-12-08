import { useDemoIdentity } from './useDemoIdentity'
import { useAdminPermissions } from '../demo/permissions'

/**
 * Lot 8 — write gate for clearly official/pedagogical demo content.
 *
 * - `admin`: structure, documents, timetable, exams — demo admin
 *   session AND the `manage_academic_structure` switch.
 * - `teacherOrAdmin`: resources — teacher session, or demo admin
 *   with the same switch (teachers are not governed by an admin
 *   permission).
 *
 * Reading stays open to everyone (demo exploration); only writes
 * are gated. While permissions load, `canWrite` is false so write
 * controls never flash enabled. Demo JavaScript only — not security.
 */
export function useOfficialWriteGate(kind: 'admin' | 'teacherOrAdmin') {
  const { isDemoAdmin, role, sessionProfileId, displayName } =
    useDemoIdentity()
  const permissions = useAdminPermissions()
  const permissionOn =
    permissions.ready && permissions.has('manage_academic_structure')
  const canWrite =
    kind === 'admin'
      ? isDemoAdmin && permissionOn
      : role === 'teacher' || (isDemoAdmin && permissionOn)
  const permissionOff = isDemoAdmin && permissions.ready && !permissionOn
  return { canWrite, permissionOff, sessionProfileId, displayName, role }
}
