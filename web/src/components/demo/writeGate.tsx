import { adminCopy } from '../../features/demo/adminCopy'
import { useDemoCopy } from '../../features/demo/useDemoCopy'

/** Lot 8 — honest read-only note shown when the write gate refuses. */
export function WriteGateNote({
  kind,
  canWrite,
  permissionOff,
}: {
  kind: 'admin' | 'teacherOrAdmin'
  canWrite: boolean
  permissionOff: boolean
}) {
  const { language } = useDemoCopy()
  const admin = adminCopy(language)
  if (canWrite) return null
  return (
    <p
      role="note"
      className="mb-5 rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-4 text-sm font-semibold leading-6 text-amber-900"
    >
      {permissionOff
        ? admin.permissionOffNote
        : kind === 'admin'
          ? admin.readOnlyOfficialNote
          : admin.readOnlyTeacherNote}
    </p>
  )
}
