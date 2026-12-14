/**
 * Decision logic for Supabase auth state changes.
 *
 * Bug fixed here (reported 2026-12-14: "when I change page from the
 * dashboard, it logs me out"): the provider used to reload the profile
 * on EVERY auth event — including TOKEN_REFRESHED, which fires roughly
 * hourly and on tab refocus — and a single transient profile query
 * error wiped the loaded profile, so RoleRoute saw role=null and
 * redirected the signed-in user to /acces-refuse mid-navigation.
 *
 * Rules:
 * - Only (re)load the profile when the signed-in user actually changes
 *   or when no profile is loaded yet.
 * - TOKEN_REFRESHED / USER_UPDATED for the same user with a profile
 *   already loaded never reload (and therefore never wipe) it.
 * - A transient profile load error never discards an already loaded
 *   profile for the same user.
 */
export type AuthEventName =
  | 'INITIAL_SESSION'
  | 'SIGNED_IN'
  | 'SIGNED_OUT'
  | 'TOKEN_REFRESHED'
  | 'USER_UPDATED'
  | 'PASSWORD_RECOVERY'
  | string

export function shouldLoadProfile(
  event: AuthEventName,
  nextUserId: string | null,
  loadedProfileUserId: string | null,
): boolean {
  if (!nextUserId) {
    return false
  }
  if (loadedProfileUserId === nextUserId) {
    // Same user, profile already in memory: refreshes and user updates
    // must not churn (or risk wiping) it. An explicit SIGNED_IN for the
    // same user also needs no reload.
    return false
  }
  return event !== 'SIGNED_OUT'
}

export function shouldKeepProfileOnLoadError(
  loadedProfileUserId: string | null,
  requestedUserId: string,
): boolean {
  return loadedProfileUserId === requestedUserId
}
