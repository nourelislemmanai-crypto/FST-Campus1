import type { CommunityGroup, CommunityPost, GroupMembership } from './types'

/**
 * Lot 3 — aides (helpers) pures pour les groupes Community.
 *
 * Fonctions pures : aucun React, aucun accès direct au store, paramètres
 * explicites. Les agents UI (L3.1 et suivants) appellent ces aides avec
 * les collections lues dans le store démo (`useDemoCollection`).
 *
 * Règles appliquées ici :
 * - D14 (permanente) : le contenu seedé sans propriétaire est en lecture
 *   seule — ces aides ne modifient jamais un post/commentaire seedé.
 * - Q3 (valeurs par défaut de la spec) : 5 groupes de révision max par
 *   utilisateur, 5 posts / 10 min, doublon = même titre + corps dans
 *   l'heure → avertissement.
 * - Q6 : la modération démo s'applique au contenu CRÉÉ par les
 *   utilisateurs, jamais au seedé sans propriétaire.
 */

/** Q3 — nombre maximum de groupes de révision créés par un utilisateur. */
export const MAX_REVISION_GROUPS_PER_USER = 5

/** Q3 — nombre maximum de posts par fenêtre de débit. */
export const POST_RATE_LIMIT_COUNT = 5

/** Q3 — fenêtre de débit, en minutes. */
export const POST_RATE_WINDOW_MINUTES = 10

/** Q3 — fenêtre de détection des doublons, en minutes. */
export const DUPLICATE_WINDOW_MINUTES = 60

/**
 * Vrai si l'utilisateur est membre ACTIF du groupe (un statut `pending`
 * ou `invited` ne donne aucun accès).
 */
export function isGroupMember(
  memberships: GroupMembership[],
  groupId: string,
  userId: string,
): boolean {
  return memberships.some(
    (m) => m.groupId === groupId && m.userId === userId && m.status === 'active',
  )
}

/**
 * Vrai si l'utilisateur est responsable (manager) ACTIF du groupe.
 * Seul un manager approuve/refuse les demandes d'adhésion.
 */
export function isGroupManager(
  memberships: GroupMembership[],
  groupId: string,
  userId: string,
): boolean {
  return memberships.some(
    (m) =>
      m.groupId === groupId &&
      m.userId === userId &&
      m.role === 'manager' &&
      m.status === 'active',
  )
}

/**
 * Vrai si l'utilisateur est membre actif OU invité (invitation en
 * attente d'acceptation). Utile pour afficher « invitation reçue » sans
 * donner accès au contenu du groupe.
 */
export function isGroupMemberOrInvited(
  memberships: GroupMembership[],
  groupId: string,
  userId: string,
): boolean {
  return memberships.some(
    (m) =>
      m.groupId === groupId &&
      m.userId === userId &&
      (m.status === 'active' || m.status === 'invited'),
  )
}

/**
 * Qui peut VOIR un groupe (et donc ses posts) ?
 * - `public` : tout le monde, membre ou non (visiteur compris).
 * - `request` / `invite` : membre ou manager actif uniquement.
 *
 * Choix documenté : l'Admin démo NON membre n'a PAS accès à un groupe
 * restreint par cette garde — l'admin ne passe jamais par l'accès
 * groupe. La modération passe par la file de signalement (L3.5) :
 * un contenu signalé est examiné sans ouvrir le groupe à l'admin.
 */
export function canViewGroup(
  group: CommunityGroup,
  memberships: GroupMembership[],
  userId: string | null | undefined,
): boolean {
  if (group.visibility === 'public') {
    return true
  }
  if (!userId) {
    return false
  }
  return isGroupMember(memberships, group.id, userId)
}

/**
 * Posts visibles pour un utilisateur : un post sans `groupId` est public
 * et visible par tous ; un post de groupe public est visible par tous ;
 * sinon seuls les membres/managers actifs du groupe le voient. Un post
 * rattaché à un groupe inconnu (id absent de `groups`) est masqué :
 * en cas de doute, on ne montre pas (fail-closed).
 */
export function visiblePostsForUser(
  posts: CommunityPost[],
  groups: CommunityGroup[],
  memberships: GroupMembership[],
  userId: string | null | undefined,
): CommunityPost[] {
  const byId = new Map(groups.map((g) => [g.id, g]))
  return posts.filter((post) => {
    if (!post.groupId) {
      return true
    }
    const group = byId.get(post.groupId)
    if (!group) {
      return false
    }
    return canViewGroup(group, memberships, userId)
  })
}

/** Nombre de groupes de révision (`type: 'revision'`) créés par l'utilisateur. */
export function countRevisionGroupsCreatedBy(
  groups: CommunityGroup[],
  userId: string,
): number {
  return groups.filter(
    (g) => g.type === 'revision' && g.createdBy === userId,
  ).length
}

/**
 * Limite de débit Q3 : 5 posts / 10 min par auteur. Compte les posts de
 * l'auteur créés dans les 10 dernières minutes avant `nowIso`.
 * `retryAfterMinutes` = 0 quand c'est autorisé ; sinon le délai (arrondi
 * au supérieur, au moins 1 min) avant que le plus ancien post de la
 * fenêtre n'en sorte.
 */
export function checkPostRateLimit(
  posts: CommunityPost[],
  authorId: string,
  nowIso: string,
): { allowed: boolean; count: number; retryAfterMinutes: number } {
  const now = new Date(nowIso).getTime()
  const windowStart = now - POST_RATE_WINDOW_MINUTES * 60 * 1000
  const recent = posts
    .filter((p) => p.authorId === authorId)
    .map((p) => new Date(p.createdAt).getTime())
    .filter((t) => !Number.isNaN(t) && t > windowStart && t <= now)
    .sort((a, b) => a - b)
  const count = recent.length
  if (count < POST_RATE_LIMIT_COUNT) {
    return { allowed: true, count, retryAfterMinutes: 0 }
  }
  const oldest = recent[0]
  const retryAfterMinutes = Math.max(
    1,
    Math.ceil((oldest + POST_RATE_WINDOW_MINUTES * 60 * 1000 - now) / 60000),
  )
  return { allowed: false, count, retryAfterMinutes }
}

/**
 * Détection de doublon Q3 : même titre + même corps (espaces rognés,
 * insensible à la casse) publiés dans l'heure avant `nowIso`.
 * Retourne le post trouvé (le plus récent) ou `null`. L'UI affiche un
 * avertissement, elle ne bloque pas silencieusement.
 */
export function findDuplicatePost(
  posts: CommunityPost[],
  title: string,
  body: string,
  nowIso: string,
): CommunityPost | null {
  const now = new Date(nowIso).getTime()
  const windowStart = now - DUPLICATE_WINDOW_MINUTES * 60 * 1000
  const normTitle = title.trim().toLowerCase()
  const normBody = body.trim().toLowerCase()
  const matches = posts
    .filter((p) => {
      const t = new Date(p.createdAt).getTime()
      return (
        !Number.isNaN(t) &&
        t > windowStart &&
        t <= now &&
        p.title.trim().toLowerCase() === normTitle &&
        p.body.trim().toLowerCase() === normBody
      )
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  return matches[0] ?? null
}

/** Vrai si le groupe est archivé (`archivedAt` renseigné) : lecture seule (L3.3). */
export function isGroupArchived(group: CommunityGroup): boolean {
  return group.archivedAt != null
}
