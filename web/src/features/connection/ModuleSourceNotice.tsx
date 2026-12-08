import { useLanguage } from '../i18n'
import { moduleSource, type ModuleId } from './cutover'
import { connectionCopy } from './copy'

/**
 * Honest source notice for a module:
 * - real profile + module still on the local demo store ->
 *   "not yet connected" warning (fictional local data, not shared);
 * - module declared real but Supabase not configured and no explicit
 *   Demo Mode -> configuration state.
 * Renders nothing in the pure Demo Mode profile (demo badges already
 * label everything) and nothing for real modules in real mode.
 */
export function ModuleSourceNotice({ module }: { module: ModuleId }) {
  const { language } = useLanguage()
  const copy = connectionCopy[language]
  const source = moduleSource(module)

  if (source.notYetConnected) {
    return (
      <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
        {copy.notYetConnected}
      </p>
    )
  }

  if (source.effective === 'unavailable') {
    return (
      <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
        {copy.unavailable}
      </p>
    )
  }

  return null
}
