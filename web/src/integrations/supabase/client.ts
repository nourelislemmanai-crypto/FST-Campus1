import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../../types/database'
import {
  supabaseConfigError,
  supabasePublishableKey,
  supabaseUrl,
} from './env.ts'

function createSupabaseClient(): SupabaseClient<Database> {
  if (supabaseConfigError) {
    return new Proxy({} as SupabaseClient<Database>, {
      get() {
        throw new Error(
          'Supabase is not configured with a browser-safe publishable key. See web/.env.example.',
        )
      },
    })
  }

  return createClient<Database>(supabaseUrl, supabasePublishableKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  })
}

export const supabase = createSupabaseClient()
