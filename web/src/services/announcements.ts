import { supabase } from '../integrations/supabase'
import { supabaseConfigError } from '../integrations/supabase/env'
import type { LocalizedText } from '../features/demo/types'
import type {
  AcademicAnnouncement,
  AnnouncementAudience,
  UserRole,
} from '../types/database'

/**
 * Read-only service for published academic announcements.
 *
 * Guarded on `supabaseConfigError`: when Supabase is not configured the
 * client is a Proxy that throws on any property access, so this module
 * never touches it and reports `notConfigured: true` instead. The demo
 * pages keep using the local demo collection in that case.
 *
 * No create/update/delete in this batch — publishing is a later step.
 */

export interface PublishedAnnouncement {
  id: string
  title: LocalizedText
  body: LocalizedText
  audience: AnnouncementAudience
  departmentId: string | null
  levelId: string | null
  publishedAt: string | null
}

export interface AnnouncementsResult {
  items: PublishedAnnouncement[]
  /** True when Supabase is not configured; `items` is then empty. */
  notConfigured: boolean
  /** True when the configured backend answered with an error. */
  error: boolean
}

export interface AnnouncementsForRoleFilter {
  departmentId?: string | null
  levelId?: string | null
}

const notConfiguredResult: AnnouncementsResult = {
  items: [],
  notConfigured: true,
  error: false,
}

/** Row shape returned by the select() in runQuery. */
type AnnouncementRow = Pick<
  AcademicAnnouncement,
  | 'id'
  | 'title_fr'
  | 'title_ar'
  | 'body_fr'
  | 'body_ar'
  | 'audience'
  | 'department_id'
  | 'level_id'
  | 'published_at'
>

function mapRow(row: AnnouncementRow): PublishedAnnouncement {
  return {
    id: row.id,
    title: { fr: row.title_fr, ar: row.title_ar },
    body: { fr: row.body_fr, ar: row.body_ar },
    audience: row.audience,
    departmentId: row.department_id,
    levelId: row.level_id,
    publishedAt: row.published_at,
  }
}

async function runQuery(
  role: UserRole | null,
  filter: AnnouncementsForRoleFilter,
): Promise<AnnouncementsResult> {
  if (supabaseConfigError) {
    return notConfiguredResult
  }

  let query = supabase
    .from('academic_announcements')
    .select(
      'id,title_fr,title_ar,body_fr,body_ar,audience,department_id,level_id,is_published,published_at',
    )
    .eq('is_published', true)
    .order('published_at', { ascending: false })

  if (role) {
    // Mirrors the RLS visibility rule: an announcement is visible to a
    // role when it targets everyone or that role specifically.
    query = query.in('audience', ['all', role])
  }

  if (filter.departmentId) {
    // Campus-wide (null department) or the viewer's department.
    query = query.or(
      `department_id.is.null,department_id.eq.${filter.departmentId}`,
    )
  }

  if (filter.levelId) {
    // All levels (null level) or the viewer's level.
    query = query.or(`level_id.is.null,level_id.eq.${filter.levelId}`)
  }

  const { data, error } = await query

  if (error) {
    return { items: [], notConfigured: false, error: true }
  }

  return {
    items: (data ?? []).map(mapRow),
    notConfigured: false,
    error: false,
  }
}

/** All published announcements, for the public page. */
export function listPublishedAnnouncements(): Promise<AnnouncementsResult> {
  return runQuery(null, {})
}

/**
 * Published announcements visible to a role, optionally scoped to the
 * viewer's department and level (same scoping as the RLS policy).
 */
export function listAnnouncementsForRole(
  role: UserRole,
  filter: AnnouncementsForRoleFilter = {},
): Promise<AnnouncementsResult> {
  return runQuery(role, filter)
}
