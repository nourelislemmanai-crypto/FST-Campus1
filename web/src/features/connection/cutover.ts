import { supabaseConfigError } from '../../integrations/supabase/env'
import { demoModeEnabled } from '../auth/demoMode'
import {
  resolveModuleSource,
  type ConfigState,
  type ModuleId,
  type ModuleSource,
} from './cutoverCore'

export type { ModuleId, ModuleSource } from './cutoverCore'
export { MODULE_CUTOVER } from './cutoverCore'

const configState: ConfigState =
  supabaseConfigError === null
    ? 'configured'
    : supabaseConfigError === 'secret_key'
      ? 'secret_key'
      : 'missing'

/** True when a browser-safe Supabase configuration is present. */
export const supabaseConfigured = configState === 'configured'

/** Effective data source of a module in the current build/profile. */
export function moduleSource(module: ModuleId): ModuleSource {
  return resolveModuleSource(module, configState, demoModeEnabled)
}

/** Convenience: is this module reading the real backend right now? */
export function isRealModule(module: ModuleId): boolean {
  return moduleSource(module).effective === 'supabase'
}
