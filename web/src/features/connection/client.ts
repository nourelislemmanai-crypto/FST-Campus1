import type { SupabaseClient } from '@supabase/supabase-js'
import { supabase } from '../../integrations/supabase/client.ts'
import { supabaseConfigError } from '../../integrations/supabase/env.ts'
import type { Database } from '../../types/database'

/**
 * Shared plumbing for the real-connection services.
 *
 * Every service guards on `supabaseConfigError` before touching the
 * client (unconfigured, the client is a Proxy that throws), and
 * accepts an injected client so unit tests run against a mock —
 * no real credentials are ever needed here.
 */

export type DbClient = Pick<
  SupabaseClient<Database>,
  'from' | 'rpc' | 'functions' | 'storage' | 'channel' | 'removeChannel'
>

export interface ServiceResult<T> {
  data: T | null
  /** Machine error code: 'not_configured' or the backend message. */
  error: string | null
}

export function resolveClient(injected?: DbClient): DbClient | null {
  if (injected) return injected
  if (supabaseConfigError) return null
  return supabase
}

export function notConfigured<T>(): ServiceResult<T> {
  return { data: null, error: 'not_configured' }
}

export function backendError<T>(message: string): ServiceResult<T> {
  return { data: null, error: message }
}

export function ok<T>(data: T): ServiceResult<T> {
  return { data, error: null }
}
