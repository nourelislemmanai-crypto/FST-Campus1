/**
 * Per-module cutover switch (decision C1 / D-NEW-01).
 *
 * Each module declares explicitly whether it reads the real Supabase
 * backend or the local demo store. There is no silent mixing:
 *
 * - declared `supabase` + Supabase configured  -> real data;
 * - declared `supabase` + explicit Demo Mode    -> demo store, labelled
 *   demo everywhere (presentation profile, no real data involved);
 * - declared `supabase` + not configured, no Demo Mode -> `unavailable`
 *   (honest configuration state, never demo data presented as real);
 * - declared `demo` -> demo store, with an honest "not yet connected"
 *   notice whenever Supabase IS configured (real profile), so local
 *   fictional data is never mistaken for shared real data.
 *
 * Moving a module to the real backend = flipping its entry here after
 * its tables, RLS and tests exist. Nothing else decides the source.
 */

export type ModuleId =
  | 'auth'
  | 'announcements'
  | 'academicStructure'
  | 'notifications'
  | 'assistant'
  | 'community'
  | 'messaging'
  | 'documents'
  | 'resources'
  | 'timetable'
  | 'results'
  | 'exams'
  | 'productivity'
  | 'clubs'
  | 'services'
  | 'lostFound'
  | 'internships'
  | 'campusMap'
  | 'directory'

export type DeclaredSource = 'demo' | 'supabase'
export type EffectiveSource = 'demo' | 'supabase' | 'unavailable'

export const MODULE_CUTOVER: Record<ModuleId, DeclaredSource> = {
  // Cut over in the connection phase (schema + RLS already applied by
  // the user on the real project, SQL 01-06).
  auth: 'supabase',
  announcements: 'supabase',
  academicStructure: 'supabase',
  notifications: 'supabase',
  assistant: 'supabase',
  // Cut over in Lot A (SQL 10+11: academic content, exam archive,
  // timetable, favourites). Requires the user to run SQL 10 then 11.
  documents: 'supabase',
  resources: 'supabase',
  timetable: 'supabase',
  exams: 'supabase',
  // Cut over in Lot B (SQL 12: grade assessments/entries/audit).
  // Requires the user to run SQL 10, 11, then 12.
  results: 'supabase',
  // Cut over in Lot C (SQL 13: privacy settings + public-profile RPCs).
  // Requires the user to run SQL 10, 11, 12, then 13.
  directory: 'supabase',
  // Cut over in Lot D (SQL 14: community groups/posts/comments/
  // reactions/attachments/blocks/reports/moderation).
  // Requires the user to run SQL 10, 11, 12, 13, then 14.
  community: 'supabase',
  // Cut over in Lot E (SQL 15: private/group messaging, participants
  // only, no admin read path, reported-message snapshot moderation).
  // Requires the user to run SQL 10, 11, 12, 13, 14, then 15.
  messaging: 'supabase',
  // Cut over in Lot F (SQL 16: owner-only tasks/notes/flashcards SRS/
  // Pomodoro/calendar reminders/goals; admin gets 0 personal rows).
  // Requires the user to run SQL 10..15, then 16.
  productivity: 'supabase',
  // Cut over in Lot G (SQL 17: clubs/events/memberships, lost & found,
  // internships, student services, campus places). Decision: lostFound,
  // internships and campusMap are their own ModuleIds (not folded into
  // 'services'), so each route resolves its source independently and the
  // hub/search badges stay exact. Requires SQL 10..16, then 17.
  clubs: 'supabase',
  services: 'supabase',
  lostFound: 'supabase',
  internships: 'supabase',
  campusMap: 'supabase',
}

export type ConfigState = 'configured' | 'missing' | 'secret_key'

export interface ModuleSource {
  module: ModuleId
  declared: DeclaredSource
  effective: EffectiveSource
  /** True when real mode is active but this module is still local demo. */
  notYetConnected: boolean
}

export function resolveModuleSource(
  module: ModuleId,
  config: ConfigState,
  demoMode: boolean,
): ModuleSource {
  const declared = MODULE_CUTOVER[module]

  if (config === 'secret_key') {
    return { module, declared, effective: 'unavailable', notYetConnected: false }
  }

  if (declared === 'supabase') {
    if (config === 'configured') {
      return { module, declared, effective: 'supabase', notYetConnected: false }
    }
    // Not configured: demo store only inside the explicit, labelled
    // Demo Mode profile; otherwise honestly unavailable.
    return {
      module,
      declared,
      effective: demoMode ? 'demo' : 'unavailable',
      notYetConnected: false,
    }
  }

  return {
    module,
    declared,
    effective: 'demo',
    notYetConnected: config === 'configured',
  }
}
