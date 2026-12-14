import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Container } from '../../components/ui/Container'
import { useLanguage } from '../i18n'
import { consolidationCopy } from './consolidationCopy'
import { supabaseConfigured } from './cutover'
import {
  MISSING_SCHEMA_EVENT,
  recordedMissingSchemaFile,
} from './schemaError'

/**
 * Lot H — honest setup state when a module's SQL file (10–19) has
 * not been executed yet on the real project. The foundations
 * (01–07) work; modules depending on later files show this banner
 * naming the exact file to run instead of a raw backend error,
 * a crash, or demo data.
 */
export function MissingSchemaBanner() {
  const { language } = useLanguage()
  const copy = consolidationCopy[language]
  const { pathname } = useLocation()
  const [record, setRecord] = useState<{
    file: string | null
    pathname: string
  }>({ file: recordedMissingSchemaFile(), pathname })

  useEffect(() => {
    const update = () =>
      setRecord({ file: recordedMissingSchemaFile(), pathname })
    window.addEventListener(MISSING_SCHEMA_EVENT, update)
    return () => window.removeEventListener(MISSING_SCHEMA_EVENT, update)
  }, [pathname])

  // A record from another route is stale: the current page re-detects
  // (and re-records) only if it actually hits a missing table.
  const file = record.pathname === pathname ? record.file : null

  if (!supabaseConfigured || file === null) return null

  return (
    <Container className="pt-4">
      <div
        role="alert"
        className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900"
      >
        <p className="font-bold">{copy.missingSchemaTitle}</p>
        <p className="mt-1">{copy.missingSchemaText}</p>
        {file ? (
          <p className="mt-1 font-semibold">
            {copy.missingSchemaFile.replace('{file}', file)}
          </p>
        ) : null}
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-2 inline-flex rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-900"
        >
          {copy.missingSchemaReload}
        </button>
      </div>
    </Container>
  )
}
