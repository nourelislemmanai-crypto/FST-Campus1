import type {
  CommunityGroup,
  CommunityPost,
  Conversation,
  GroupMembership,
  PrivacySettings,
  PrivacyVisibility,
  UserBlock,
} from './types'
import type { CommunityGroupType } from './types'
import { DEMO_USERS } from '../auth/demoUsers'
import type { UserRole } from '../../types/database'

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

/**
 * Types de groupe issus de la structure académique démo : ils sont
 * étiquetés « Démo » (suffixe du nom à la création, badge partout).
 * Les groupes `revision` créés librement par les étudiants n'en font
 * pas partie : ils ne dérivent d'aucune structure officielle.
 */
export const ACADEMIC_GROUP_TYPES: readonly CommunityGroupType[] = [
  'class',
  'specialty',
  'level',
  'subject',
  'teacher_official',
  'exam_revision',
]

export function isAcademicGroupType(type: CommunityGroupType): boolean {
  return ACADEMIC_GROUP_TYPES.includes(type)
}

/**
 * Types de groupe créables par session (L3.2, décision documentée) :
 * - Admin démo : tous les types (les groupes académiques ne sont
 *   créables que par lui, à partir de la structure démo).
 * - Enseignant démo : `teacher_official` et `exam_revision` (matière
 *   démo obligatoire).
 * - Étudiant démo : `revision` uniquement (limite Q3 : 5 par
 *   utilisateur, voir `countRevisionGroupsCreatedBy`).
 * - Visiteur : aucun.
 */
export function creatableGroupTypes(
  role: UserRole | null | undefined,
  isDemoAdmin: boolean,
): CommunityGroupType[] {
  if (isDemoAdmin) {
    return [
      'class',
      'specialty',
      'level',
      'subject',
      'revision',
      'exam_revision',
      'teacher_official',
    ]
  }
  if (role === 'teacher') {
    return ['teacher_official', 'exam_revision']
  }
  if (role === 'student') {
    return ['revision']
  }
  return []
}

/** Groupes visibles par l'utilisateur (garde `canViewGroup`). */
export function visibleGroupsForUser(
  groups: CommunityGroup[],
  memberships: GroupMembership[],
  userId: string | null | undefined,
): CommunityGroup[] {
  return groups.filter((group) => canViewGroup(group, memberships, userId))
}

/**
 * Groupes « à moi » : tout groupe où l'utilisateur a une adhésion,
 * quel que soit son statut (actif, demande en attente, invité).
 */
export function myGroupsForUser(
  groups: CommunityGroup[],
  memberships: GroupMembership[],
  userId: string | null | undefined,
): CommunityGroup[] {
  if (!userId) {
    return []
  }
  const mine = new Set(
    memberships
      .filter((m) => m.userId === userId)
      .map((m) => m.groupId),
  )
  return groups.filter((group) => mine.has(group.id))
}

/** Nombre de membres ACTIFS d'un groupe. */
export function groupMemberCount(
  memberships: GroupMembership[],
  groupId: string,
): number {
  return memberships.filter(
    (m) => m.groupId === groupId && m.status === 'active',
  ).length
}

/** Adhésions actives d'un groupe (membres + responsables). */
export function groupActiveMemberships(
  memberships: GroupMembership[],
  groupId: string,
): GroupMembership[] {
  return memberships.filter(
    (m) => m.groupId === groupId && m.status === 'active',
  )
}

/** Demandes d'adhésion en attente d'un groupe. */
export function groupPendingRequests(
  memberships: GroupMembership[],
  groupId: string,
): GroupMembership[] {
  return memberships.filter(
    (m) => m.groupId === groupId && m.status === 'pending',
  )
}

/**
 * Vrai si l'utilisateur est le SEUL responsable actif du groupe :
 * il ne peut ni le quitter ni se retirer tant qu'aucun autre
 * responsable n'existe. Depuis L3.4, un responsable peut promouvoir
 * un membre actif en responsable (onglet Membres de la page groupe),
 * ce qui lève ce blocage ; la rétrogradation du dernier responsable
 * reste interdite.
 */
export function isSoleManager(
  memberships: GroupMembership[],
  groupId: string,
  userId: string,
): boolean {
  const managers = memberships.filter(
    (m) =>
      m.groupId === groupId &&
      m.role === 'manager' &&
      m.status === 'active',
  )
  return managers.length === 1 && managers[0].userId === userId
}

/**
 * Activité récente d'un groupe : nombre de posts et date du plus
 * récent (null si aucun post). Les posts masqués par la modération
 * (`status` autre que `visible`) ne comptent pas.
 */
export function groupPostStats(
  posts: CommunityPost[],
  groupId: string,
): { count: number; latestAt: string | null } {
  const inGroup = posts.filter(
    (post) =>
      post.groupId === groupId &&
      (post.status === undefined || post.status === 'visible'),
  )
  if (inGroup.length === 0) {
    return { count: 0, latestAt: null }
  }
  const latestAt = inGroup
    .map((post) => post.createdAt)
    .sort((a, b) => b.localeCompare(a))[0]
  return { count: inGroup.length, latestAt }
}

export interface DemoMemberProfile {
  name: string
  role: UserRole
}

/**
 * Nom + rôle d'affichage d'un membre, depuis les personas démo.
 * Limite connue (F3) : les personas étudiants A/B/C partagent l'id
 * `demo-student`, donc le nom résolu est toujours « Étudiante Démo ».
 * Un id inconnu (aucun persona démo) retourne `null` : l'appelant
 * affiche alors un libellé générique, jamais l'id brut.
 */
export function lookupDemoProfile(userId: string): DemoMemberProfile | null {
  const profile = Object.values(DEMO_USERS).find((p) => p.id === userId)
  if (!profile) {
    return null
  }
  return { name: profile.full_name, role: profile.role }
}

/**
 * Découvrabilité d'un groupe (L3.4) — règle DISTINCTE de
 * `canViewGroup`, qui gouverne l'accès aux POSTS :
 * - `public` / `request` : le groupe est découvrable par tout le
 *   monde (nom, type, nombre de membres, bouton rejoindre/demander),
 *   sinon le flux de demande d'adhésion serait inatteignable.
 *   Les posts d'un groupe `request` restent réservés aux membres
 *   actifs (`canViewGroup`) : aucun titre ne fuite.
 * - `invite` : découvrable par ses seuls membres actifs (un invité
 *   en attente voit l'invitation dans « Mes groupes », pas le nom
 *   du groupe sur sa page tant qu'il n'a pas accepté).
 */
export function isGroupDiscoverable(
  group: CommunityGroup,
  memberships: GroupMembership[],
  userId: string | null | undefined,
): boolean {
  if (group.visibility === 'public' || group.visibility === 'request') {
    return true
  }
  if (!userId) {
    return false
  }
  return isGroupMember(memberships, group.id, userId)
}

/** Vrai si les deux utilisateurs partagent au moins un groupe actif commun. */
export function shareActiveGroup(
  memberships: GroupMembership[],
  userIdA: string,
  userIdB: string,
): boolean {
  const groupsOfA = new Set(
    memberships
      .filter((m) => m.userId === userIdA && m.status === 'active')
      .map((m) => m.groupId),
  )
  return memberships.some(
    (m) =>
      m.userId === userIdB &&
      m.status === 'active' &&
      groupsOfA.has(m.groupId),
  )
}

export interface ResolvedPrivacy {
  profileVisibility: PrivacyVisibility
  whoCanMessage: PrivacyVisibility
}

/**
 * Réglages de confidentialité d'un utilisateur (L3.4). Une ligne
 * `privacySettings` manquante vaut les défauts ouverts
 * (`everyone` / `everyone`), comme les lignes seedées des personas.
 */
export function privacyForUser(
  settings: PrivacySettings[],
  userId: string,
): ResolvedPrivacy {
  const row = settings.find((item) => item.userId === userId)
  return {
    profileVisibility: row?.profileVisibility ?? 'everyone',
    whoCanMessage: row?.whoCanMessage ?? 'everyone',
  }
}

function visibilityAllows(
  visibility: PrivacyVisibility,
  memberships: GroupMembership[],
  viewerId: string | null | undefined,
  targetId: string,
): boolean {
  if (viewerId != null && viewerId === targetId) {
    return true
  }
  if (visibility === 'everyone') {
    return true
  }
  if (visibility === 'nobody' || !viewerId) {
    return false
  }
  return shareActiveGroup(memberships, viewerId, targetId)
}

/**
 * Le visiteur peut-il voir le profil de la cible (L3.4) ?
 * `everyone` : oui (visiteur non connecté compris) ; `groups` :
 * seulement avec un groupe actif commun ; `nobody` : non.
 * Soi-même : toujours oui.
 */
export function canViewProfile(
  settings: PrivacySettings[],
  memberships: GroupMembership[],
  viewerId: string | null | undefined,
  targetId: string,
): boolean {
  return visibilityAllows(
    privacyForUser(settings, targetId).profileVisibility,
    memberships,
    viewerId,
    targetId,
  )
}

/**
 * Le visiteur peut-il contacter la cible (L3.4, `whoCanMessage`) ?
 * Mêmes règles que `canViewProfile`, sauf : jamais soi-même,
 * jamais un visiteur non connecté.
 *
 * L3.6 — point d'extension unique du blocage pour le contact : si
 * `blocks` est fourni, un blocage dans un sens ou dans l'autre
 * interdit le contact (j'ai bloqué la cible → je ne peux plus lui
 * écrire ; la cible m'a bloqué → elle ne peut plus être contactée
 * par moi, « il ne peut plus me contacter »). Les appelants qui
 * doivent distinguer « vous avez bloqué cette personne » (refus
 * explicite) du refus générique testent `isBlockedBy` d'abord.
 */
export function canMessageUser(
  settings: PrivacySettings[],
  memberships: GroupMembership[],
  viewerId: string | null | undefined,
  targetId: string,
  blocks: UserBlock[] = [],
): boolean {
  if (!viewerId || viewerId === targetId) {
    return false
  }
  if (
    isBlockedBy(blocks, viewerId, targetId) ||
    isBlockedBy(blocks, targetId, viewerId)
  ) {
    return false
  }
  return visibilityAllows(
    privacyForUser(settings, targetId).whoCanMessage,
    memberships,
    viewerId,
    targetId,
  )
}

/**
 * L3.6 — Blocage (démo). Le bloqueur ne voit plus les posts ni les
 * commentaires de la personne bloquée et ne peut plus la contacter
 * ni l'inviter. Le contenu seedé sans propriétaire (`authorId`
 * null, D14) n'est JAMAIS masqué par un blocage : il n'a pas
 * d'auteur à bloquer. L'unicité (blockerId, blockedId) est
 * appliquée par le handler qui crée la ligne (le store démo n'a
 * pas de contrainte base de données).
 */

/** Ids des personnes bloquées par `blockerId`. */
export function blockedIdsForUser(
  blocks: UserBlock[],
  blockerId: string | null | undefined,
): ReadonlySet<string> {
  if (!blockerId) {
    return new Set()
  }
  return new Set(
    blocks.filter((row) => row.blockerId === blockerId).map((row) => row.blockedId),
  )
}

/** Vrai si `blockerId` a bloqué `blockedId`. */
export function isBlockedBy(
  blocks: UserBlock[],
  blockerId: string | null | undefined,
  blockedId: string | null | undefined,
): boolean {
  if (!blockerId || !blockedId) {
    return false
  }
  return blocks.some(
    (row) => row.blockerId === blockerId && row.blockedId === blockedId,
  )
}

/**
 * Vrai si le contenu d'`authorId` doit être invisible pour le
 * visiteur parce qu'il a bloqué cet auteur. `authorId` null/absent
 * (contenu seedé sans propriétaire, D14) → toujours faux : un
 * blocage ne masque jamais le seedé. Visiteur non connecté → faux.
 */
export function isAuthorBlockedForViewer(
  blocks: UserBlock[],
  viewerId: string | null | undefined,
  authorId: string | null | undefined,
): boolean {
  if (!viewerId || !authorId) {
    return false
  }
  return isBlockedBy(blocks, viewerId, authorId)
}

/**
 * Vrai si la conversation compte un participant (par nom affiché,
 * convention du seed messagerie) que le visiteur a bloqué. Le nom
 * est résolu depuis les personas démo (`lookupDemoProfile`) ;
 * comparaison insensible à la casse, comme
 * `conversationIncludesName`. Un participant seedé sans persona
 * (« Étudiant démo ») ne peut pas être bloqué : aucun id stable.
 */
export function conversationHasBlockedParticipant(
  blocks: UserBlock[],
  viewerId: string | null | undefined,
  participants: string[],
): boolean {
  if (!viewerId) {
    return false
  }
  const blockedNames = new Set<string>()
  for (const blockedId of blockedIdsForUser(blocks, viewerId)) {
    const profile = lookupDemoProfile(blockedId)
    if (profile) {
      blockedNames.add(normalizeParticipantName(profile.name))
    }
  }
  if (blockedNames.size === 0) {
    return false
  }
  return participants.some((participant) =>
    blockedNames.has(normalizeParticipantName(participant)),
  )
}

export interface DirectoryPerson {
  id: string
  name: string
  role: UserRole
}

/**
 * Annuaire de démonstration (L3.4, Q2) : les 3 personas démo,
 * SANS email — l'email n'est jamais affiché, même en démo, donc il
 * ne sort même pas de cette aide. Les noms seedés (« Étudiant
 * démo »…) n'y figurent pas : ils n'ont ni id de profil stable, ni
 * rôle, ni ligne de confidentialité ; les lister inventerait une
 * identité. Aucun département : le profil démo n'en porte pas.
 */
export function demoDirectoryPeople(): DirectoryPerson[] {
  return Object.values(DEMO_USERS).map((profile) => ({
    id: profile.id,
    name: profile.full_name,
    role: profile.role,
  }))
}

function normalizeParticipantName(name: string): string {
  return name.trim().toLowerCase()
}

/**
 * Conversation PRIVÉE existante entre deux personnes (L3.4, gardé
 * pour compatibilité) : les participants sont des noms affichés
 * (convention du seed), comparés sans tenir compte de la casse — le
 * persona s'appelle « Étudiante Démo », le seed écrit « Étudiante
 * démo ». Depuis le Lot 4, un fil de GROUPE contenant les deux noms
 * n'est plus retourné comme fil privé ; le nouveau code doit
 * utiliser `findPrivateConversation` (par ids, `messaging.ts`).
 */
export function findConversationBetween(
  conversations: Conversation[],
  viewerName: string,
  targetName: string,
): Conversation | null {
  const viewer = normalizeParticipantName(viewerName)
  const target = normalizeParticipantName(targetName)
  if (viewer === target) {
    return null
  }
  return (
    conversations.find((conversation) => {
      if (conversation.type === 'group') return false
      const names = conversation.participants.map(normalizeParticipantName)
      return names.includes(viewer) && names.includes(target)
    }) ?? null
  )
}

/** Vrai si la personne (par nom affiché) participe à la conversation. */
export function conversationIncludesName(
  conversation: Conversation,
  name: string,
): boolean {
  const wanted = normalizeParticipantName(name)
  return conversation.participants.some(
    (participant) => normalizeParticipantName(participant) === wanted,
  )
}
