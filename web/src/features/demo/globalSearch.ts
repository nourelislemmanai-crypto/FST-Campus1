import type { Language } from '../i18n/translations'
import type { DemoTranslation } from '../i18n/demoTranslations'
import type { UserRole } from '../../types/database'
import {
  canViewProfile,
  demoDirectoryPeople,
  isAuthorBlockedForViewer,
  visibleGroupsForUser,
  visiblePostsForUser,
} from './groups'
import { demoModules } from './modules'
import type {
  Announcement,
  CampusEvent,
  Club,
  CommunityGroup,
  CommunityPost,
  DocumentItem,
  ExamPaper,
  GroupMembership,
  Internship,
  LostFoundItem,
  MapLocation,
  PrivacySettings,
  ResourceItem,
  Subject,
  UserBlock,
} from './types'
import { pick } from './utils'

/**
 * Lot 9 — global search over the demo workspace.
 *
 * Privacy contract (fail-closed): only content the current session
 * may already open is indexed. Private messages, personal notes /
 * flashcards / tasks, grades/results, notifications, favourites,
 * announcement drafts, audience-restricted announcements, hidden or
 * removed moderation content, blocked authors, restricted groups
 * (and their posts) and privacy-closed profiles are NEVER indexed,
 * so a query can never leak their titles. Module entries themselves
 * are public (they are listed on /modules); opening one still goes
 * through that module's own guards.
 */
export interface GlobalSearchResult {
  id: string
  category: string
  title: string
  detail: string
  path: string
}

export interface GlobalSearchData {
  announcements: Announcement[]
  subjects: Subject[]
  resources: ResourceItem[]
  documents: DocumentItem[]
  exams: ExamPaper[]
  communityPosts: CommunityPost[]
  communityGroups: CommunityGroup[]
  groupMemberships: GroupMembership[]
  userBlocks: UserBlock[]
  privacySettings: PrivacySettings[]
  clubs: Club[]
  events: CampusEvent[]
  lostFound: LostFoundItem[]
  internships: Internship[]
  mapLocations: MapLocation[]
}

export function normalizeSearchText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export function globalSearch(
  query: string,
  data: GlobalSearchData,
  copy: DemoTranslation,
  language: Language,
  viewer: { profileId: string | null; role: UserRole | null; isDemoAdmin: boolean },
): GlobalSearchResult[] {
  const q = normalizeSearchText(query)
  if (q.length < 2) return []
  const matches = (...fields: (string | undefined | null)[]) =>
    fields.some(
      (field) => field != null && normalizeSearchText(field).includes(q),
    )
  const both = (text: { fr: string; ar: string }) => [text.fr, text.ar]
  const results: GlobalSearchResult[] = []
  const push = (
    category: string,
    id: string,
    title: string,
    detail: string,
    path: string,
  ) => results.push({ id: `${category}-${id}`, category, title, detail, path })

  for (const module of demoModules) {
    const moduleCopy = copy[module.copyKey]
    if (matches(moduleCopy.title, moduleCopy.description)) {
      push(copy.nav, module.id, moduleCopy.title, moduleCopy.description, module.path)
    }
  }
  // Surfaces that live outside the 21-module registry.
  const extraModules = [
    { id: 'courses', path: '/cours', title: copy.courses.title, description: copy.courses.description },
    { id: 'directory', path: '/modules/annuaire', title: copy.directory.title, description: copy.directory.description },
  ]
  for (const module of extraModules) {
    if (matches(module.title, module.description)) {
      push(copy.nav, module.id, module.title, module.description, module.path)
    }
  }

  for (const item of data.announcements) {
    // Drafts are admin-only; audience-restricted announcements only
    // reach their audience (same rule as AnnouncementsPage).
    if (item.status === 'draft' && !viewer.isDemoAdmin) continue
    if (
      !viewer.isDemoAdmin &&
      item.audience !== 'all' &&
      item.audience !== viewer.role
    ) {
      continue
    }
    if (matches(...both(item.title), ...both(item.body))) {
      push(
        copy.announcements.title,
        item.id,
        pick(item.title, language),
        pick(item.body, language),
        '/modules/announcements',
      )
    }
  }

  for (const subject of data.subjects) {
    if (matches(subject.code, ...both(subject.name))) {
      push(
        copy.globalSearch.subject,
        subject.id,
        pick(subject.name, language),
        subject.code,
        `/cours/${subject.id}`,
      )
    }
  }

  for (const item of data.resources) {
    if (matches(...both(item.title), ...both(item.description))) {
      push(
        copy.resources.title,
        item.id,
        pick(item.title, language),
        pick(item.description, language),
        '/modules/resources',
      )
    }
  }

  for (const item of data.documents) {
    if (matches(...both(item.title), ...both(item.description))) {
      push(
        copy.documents.title,
        item.id,
        pick(item.title, language),
        pick(item.description, language),
        '/modules/documents',
      )
    }
  }

  for (const item of data.exams) {
    if (matches(...both(item.title))) {
      push(
        copy.exams.title,
        item.id,
        pick(item.title, language),
        String(item.year),
        '/modules/exams',
      )
    }
  }

  const visiblePosts = visiblePostsForUser(
    data.communityPosts,
    data.communityGroups,
    data.groupMemberships,
    viewer.profileId,
  ).filter(
    (post) =>
      (post.status === undefined || post.status === 'visible') &&
      !isAuthorBlockedForViewer(data.userBlocks, viewer.profileId, post.authorId),
  )
  for (const post of visiblePosts) {
    // Anonymous posts are indexed by content only, never by author.
    if (
      matches(post.title, post.body, post.anonymous ? null : post.author)
    ) {
      push(
        copy.community.title,
        post.id,
        post.title,
        post.anonymous ? copy.community.anonymousLabel : post.author,
        `/modules/community?post=${post.id}`,
      )
    }
  }

  for (const group of visibleGroupsForUser(
    data.communityGroups,
    data.groupMemberships,
    viewer.profileId,
  )) {
    if (matches(group.name)) {
      push(
        copy.globalSearch.group,
        group.id,
        group.name,
        copy.groups.types[group.type] ?? group.type,
        `/modules/community/groupes/${group.id}`,
      )
    }
  }

  for (const person of demoDirectoryPeople()) {
    if (
      !canViewProfile(
        data.privacySettings,
        data.groupMemberships,
        viewer.profileId,
        person.id,
      )
    ) {
      continue
    }
    if (matches(person.name)) {
      push(
        copy.directory.title,
        person.id,
        person.name,
        copy.community.roles[person.role],
        `/profils/${person.id}`,
      )
    }
  }

  for (const club of data.clubs) {
    if (matches(...both(club.name), ...both(club.description))) {
      push(
        copy.clubs.title,
        club.id,
        pick(club.name, language),
        pick(club.description, language),
        '/modules/clubs',
      )
    }
  }
  for (const event of data.events) {
    if (matches(...both(event.title), ...both(event.description), event.location)) {
      push(
        copy.globalSearch.event,
        event.id,
        pick(event.title, language),
        event.location,
        '/modules/clubs',
      )
    }
  }
  for (const item of data.lostFound) {
    // Contact details are never indexed or shown in results.
    if (matches(...both(item.title), ...both(item.description), item.location)) {
      push(
        copy.lostFound.title,
        item.id,
        pick(item.title, language),
        item.location,
        '/modules/lost-found',
      )
    }
  }
  for (const item of data.internships) {
    if (
      matches(...both(item.title), ...both(item.description), item.company, item.location)
    ) {
      push(
        copy.internships.title,
        item.id,
        pick(item.title, language),
        item.company,
        '/modules/internships',
      )
    }
  }
  for (const item of data.mapLocations) {
    if (matches(...both(item.name), ...both(item.description), item.building)) {
      push(
        copy.map.title,
        item.id,
        pick(item.name, language),
        item.building,
        '/modules/map',
      )
    }
  }

  return results.slice(0, 60)
}
