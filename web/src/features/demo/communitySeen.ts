/**
 * Lot 2 (L2.6): "seen posts" set for the sidebar "new discussions"
 * badge. The community page writes the ids it displayed; the sidebar
 * counts posts outside that set. Kept in its own module so both the
 * page and the layout can import it without breaking fast refresh.
 *
 * Lot 3 (L3.1): the badge must only count posts the user is allowed
 * to see — a post inside a restricted group the user is not a member
 * of must never inflate the badge (and must never leak its existence
 * through a count). `countUnseenVisiblePosts` applies the same
 * `visiblePostsForUser` guard the feed uses.
 */
import type {
  CommunityGroup,
  CommunityPost,
  GroupMembership,
  UserBlock,
} from './types'
import { isAuthorBlockedForViewer, visiblePostsForUser } from './groups'

export const SEEN_POSTS_KEY = 'fst-campus-demo-community-seen-v1'

/**
 * Number of posts the user can see that are not in their seen set.
 * `seen` is the set loaded by `loadSeenPostIds()`. The public API of
 * this module is unchanged: this is an added pure helper, used by the
 * sidebar layout.
 */
export function countUnseenVisiblePosts(
  posts: CommunityPost[],
  groups: CommunityGroup[],
  memberships: GroupMembership[],
  userId: string | null | undefined,
  seen: ReadonlySet<string>,
  blocks: UserBlock[] = [],
): number {
  // Lot 9: hidden/removed posts and posts by a blocked author are
  // invisible in the feed, so they must not inflate the badge either
  // (known Lot 3 minor issue: count only, no title ever leaked).
  return visiblePostsForUser(posts, groups, memberships, userId).filter(
    (post) =>
      !seen.has(post.id) &&
      (post.status === undefined || post.status === 'visible') &&
      !isAuthorBlockedForViewer(blocks, userId, post.authorId),
  ).length
}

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
