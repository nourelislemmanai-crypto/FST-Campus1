/**
 * Lot 2 (L2.6): "seen posts" set for the sidebar "new discussions"
 * badge. The community page writes the ids it displayed; the sidebar
 * counts posts outside that set. Kept in its own module so both the
 * page and the layout can import it without breaking fast refresh.
 */
export const SEEN_POSTS_KEY = 'fst-campus-demo-community-seen-v1'

export function loadSeenPostIds(): ReadonlySet<string> {
  try {
    const raw = localStorage.getItem(SEEN_POSTS_KEY)
    if (!raw) return new Set()
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed)
      ? new Set(
          parsed.filter(
            (entry): entry is string => typeof entry === 'string',
          ),
        )
      : new Set()
  } catch {
    return new Set()
  }
}
