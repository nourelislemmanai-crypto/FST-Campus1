import type {
  AdminPermissionName,
  CampusContentStatus,
  CampusPlace,
  CampusPlaceCategory,
  Club,
  ClubCategory,
  ClubEvent,
  ClubEventAudience,
  ClubEventRegistration,
  ClubEventStatus,
  ClubEventSummary,
  ClubMembership,
  ClubMembershipRole,
  ClubMembershipStatus,
  ClubSummary,
  Internship,
  InternshipStatus,
  LostFoundCategory,
  LostFoundClaim,
  LostFoundContactPreference,
  LostFoundItem,
  LostFoundStatus,
  LostFoundType,
  ModerationActionKind,
  ReportCategory,
  ReportTargetType,
  StudentService,
  StudentServiceCategory,
  UserRole,
} from '../../types/database'
import {
  backendError,
  notConfigured,
  ok,
  resolveClient,
  type DbClient,
  type ServiceResult,
} from './client.ts'

/**
 * Real campus-life services (Lot G, SQL 17): clubs + memberships +
 * events + registrations, lost & found, internships, student services
 * and campus places.
 *
 * Content starts EMPTY: nothing here seeds or invents official data.
 * Clubs/internships/services/places are entered by an admin holding
 * `manage_services` (draft -> published, with source/date); club
 * managers manage their own club and its events/members; lost & found
 * items are reported by members and claimed without ever exposing an
 * email or phone number publicly (the claimer identity is only
 * revealed by the get_lost_found_claim RPC to the reporter/admin).
 * Every list defaults to published/open content only; drafts are only
 * fetched when the caller explicitly asks (manager/admin views), and
 * RLS remains the real enforcement.
 */

export const CLUB_LOGOS_BUCKET = 'club-logos'
export const LOST_FOUND_PHOTOS_BUCKET = 'lost-found-photos'
export const CAMPUS_LIFE_SIGNED_URL_TTL_SECONDS = 900
export const MAX_CAMPUS_IMAGE_BYTES = 5242880
export const CAMPUS_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const

/* ------------------------------------------------------------------ */
/* Permission gates (UI mirror of RLS — SQL 17)                        */
/* ------------------------------------------------------------------ */

export function canManageServices(
  role: UserRole | null,
  permissions: readonly AdminPermissionName[],
): boolean {
  return role === 'admin' && permissions.includes('manage_services')
}

export function canModerateCampusLife(
  role: UserRole | null,
  permissions: readonly AdminPermissionName[],
): boolean {
  return role === 'admin' && permissions.includes('moderate_content')
}

export function isClubManagerSummary(
  summary: ClubSummary | null | undefined,
): boolean {
  return summary?.my_role === 'manager' && summary?.my_status === 'active'
}

export function isClubMemberSummary(
  summary: ClubSummary | null | undefined,
): boolean {
  return summary?.my_status === 'active'
}

/** Pure claim/resolve logic mirroring the SQL RPCs. */
export function canClaimLostItem(
  item: Pick<LostFoundItem, 'status' | 'reporter_id'>,
  userId: string | null,
): boolean {
  return Boolean(userId) && item.status === 'open' && item.reporter_id !== userId
}

export function canResolveLostItem(
  item: Pick<LostFoundItem, 'status' | 'reporter_id'>,
  userId: string | null,
  manageServices: boolean,
): boolean {
  return (
    (item.status === 'open' || item.status === 'claimed') &&
    (manageServices || (Boolean(userId) && item.reporter_id === userId))
  )
}

export function isInternshipOpen(
  internship: Pick<Internship, 'status' | 'application_deadline'>,
  todayIso: string,
): boolean {
  if (internship.status !== 'published') return false
  if (!internship.application_deadline) return true
  return internship.application_deadline >= todayIso
}

/* ------------------------------------------------------------------ */
/* Inputs, validation, payload builders                                */
/* ------------------------------------------------------------------ */

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const URL_RE = /^https?:\/\//

function clean(value: string | null | undefined): string | null {
  const trimmed = (value ?? '').trim()
  return trimmed ? trimmed : null
}

function bilingualError(fr: string, ar: string): string | null {
  if (fr.trim().length < 2 || ar.trim().length < 2) return 'required_bilingual'
  return null
}

function contactError(email?: string | null, url?: string | null): string | null {
  const cleanEmail = clean(email)
  if (cleanEmail && !EMAIL_RE.test(cleanEmail)) return 'invalid_email'
  const cleanUrl = clean(url)
  if (cleanUrl && !URL_RE.test(cleanUrl)) return 'invalid_url'
  return null
}

function sourceError(
  sourceUrl?: string | null,
  sourceDate?: string | null,
  todayIso?: string,
): string | null {
  const url = clean(sourceUrl)
  if (url && !URL_RE.test(url)) return 'invalid_url'
  const date = clean(sourceDate)
  if (date && todayIso && date > todayIso) return 'source_date_future'
  return null
}

export interface ClubInput {
  nameFr: string
  nameAr: string
  descriptionFr: string
  descriptionAr: string
  category: ClubCategory
  contactEmail?: string | null
  contactPhone?: string | null
  contactUrl?: string | null
  meetingInfoFr?: string | null
  meetingInfoAr?: string | null
  sourceUrl?: string | null
  sourceDate?: string | null
  status: CampusContentStatus
}

export function validateClubInput(
  input: ClubInput,
  todayIso?: string,
): string | null {
  return (
    bilingualError(input.nameFr, input.nameAr) ??
    bilingualError(input.descriptionFr, input.descriptionAr) ??
    contactError(input.contactEmail, input.contactUrl) ??
    sourceError(input.sourceUrl, input.sourceDate, todayIso)
  )
}

export function buildClubPayload(input: ClubInput, userId?: string) {
  return {
    name_fr: input.nameFr.trim(),
    name_ar: input.nameAr.trim(),
    description_fr: input.descriptionFr.trim(),
    description_ar: input.descriptionAr.trim(),
    category: input.category,
    contact_email: clean(input.contactEmail),
    contact_phone: clean(input.contactPhone),
    contact_url: clean(input.contactUrl),
    meeting_info_fr: clean(input.meetingInfoFr),
    meeting_info_ar: clean(input.meetingInfoAr),
    source_url: clean(input.sourceUrl),
    source_date: clean(input.sourceDate),
    status: input.status,
    ...(userId ? { created_by: userId } : {}),
  }
}

export interface ClubEventInput {
  clubId: string
  titleFr: string
  titleAr: string
  descriptionFr: string
  descriptionAr: string
  locationFr?: string | null
  locationAr?: string | null
  startsAt: string
  endsAt?: string | null
  audience: ClubEventAudience
  capacity?: number | null
  status: ClubEventStatus
}

export function validateClubEventInput(input: ClubEventInput): string | null {
  const bilingual =
    bilingualError(input.titleFr, input.titleAr) ??
    bilingualError(input.descriptionFr, input.descriptionAr)
  if (bilingual) return bilingual
  if (!input.clubId) return 'club_required'
  if (!input.startsAt || Number.isNaN(Date.parse(input.startsAt))) {
    return 'invalid_start'
  }
  if (input.endsAt) {
    if (Number.isNaN(Date.parse(input.endsAt))) return 'invalid_end'
    if (Date.parse(input.endsAt) < Date.parse(input.startsAt)) {
      return 'end_before_start'
    }
  }
  if (
    input.capacity !== null &&
    input.capacity !== undefined &&
    (!Number.isInteger(input.capacity) ||
      input.capacity < 1 ||
      input.capacity > 100000)
  ) {
    return 'invalid_capacity'
  }
  return null
}

export function buildClubEventPayload(input: ClubEventInput, userId?: string) {
  return {
    club_id: input.clubId,
    title_fr: input.titleFr.trim(),
    title_ar: input.titleAr.trim(),
    description_fr: input.descriptionFr.trim(),
    description_ar: input.descriptionAr.trim(),
    location_fr: clean(input.locationFr),
    location_ar: clean(input.locationAr),
    starts_at: input.startsAt,
    ends_at: clean(input.endsAt),
    audience: input.audience,
    capacity: input.capacity ?? null,
    status: input.status,
    ...(userId ? { created_by: userId } : {}),
  }
}

export interface LostFoundInput {
  itemType: LostFoundType
  titleFr: string
  titleAr?: string | null
  descriptionFr: string
  descriptionAr?: string | null
  category: LostFoundCategory
  locationFr?: string | null
  locationAr?: string | null
  occurredAt?: string | null
  contactPreference: LostFoundContactPreference
}

export function validateLostFoundInput(input: LostFoundInput): string | null {
  if (input.titleFr.trim().length < 2) return 'required'
  if (input.descriptionFr.trim().length < 2) return 'required'
  if (input.occurredAt && Number.isNaN(Date.parse(input.occurredAt))) {
    return 'invalid_occurred_at'
  }
  return null
}

export function buildLostFoundPayload(
  input: LostFoundInput,
  userId: string,
  itemId?: string,
) {
  return {
    ...(itemId ? { id: itemId } : {}),
    item_type: input.itemType,
    title_fr: input.titleFr.trim(),
    title_ar: clean(input.titleAr),
    description_fr: input.descriptionFr.trim(),
    description_ar: clean(input.descriptionAr),
    category: input.category,
    location_fr: clean(input.locationFr),
    location_ar: clean(input.locationAr),
    occurred_at: clean(input.occurredAt),
    contact_preference: input.contactPreference,
    reporter_id: userId,
  }
}

export interface InternshipInput {
  titleFr: string
  titleAr: string
  organizationFr: string
  organizationAr?: string | null
  descriptionFr: string
  descriptionAr: string
  locationFr?: string | null
  locationAr?: string | null
  startsOn?: string | null
  endsOn?: string | null
  applicationDeadline?: string | null
  departmentId?: string | null
  levelId?: string | null
  applicationUrl?: string | null
  contactEmail?: string | null
  sourceUrl?: string | null
  sourceDate?: string | null
  status: InternshipStatus
}

export function validateInternshipInput(
  input: InternshipInput,
  todayIso?: string,
): string | null {
  const bilingual =
    bilingualError(input.titleFr, input.titleAr) ??
    bilingualError(input.descriptionFr, input.descriptionAr)
  if (bilingual) return bilingual
  if (input.organizationFr.trim().length < 2) return 'required'
  if (
    input.startsOn &&
    input.endsOn &&
    input.endsOn < input.startsOn
  ) {
    return 'end_before_start'
  }
  return (
    contactError(input.contactEmail, input.applicationUrl) ??
    sourceError(input.sourceUrl, input.sourceDate, todayIso)
  )
}

export function buildInternshipPayload(
  input: InternshipInput,
  userId?: string,
) {
  return {
    title_fr: input.titleFr.trim(),
    title_ar: input.titleAr.trim(),
    organization_fr: input.organizationFr.trim(),
    organization_ar: clean(input.organizationAr),
    description_fr: input.descriptionFr.trim(),
    description_ar: input.descriptionAr.trim(),
    location_fr: clean(input.locationFr),
    location_ar: clean(input.locationAr),
    starts_on: clean(input.startsOn),
    ends_on: clean(input.endsOn),
    application_deadline: clean(input.applicationDeadline),
    department_id: clean(input.departmentId),
    level_id: clean(input.levelId),
    application_url: clean(input.applicationUrl),
    contact_email: clean(input.contactEmail),
    source_url: clean(input.sourceUrl),
    source_date: clean(input.sourceDate),
    status: input.status,
    ...(userId ? { created_by: userId } : {}),
  }
}

export interface StudentServiceInput {
  nameFr: string
  nameAr: string
  descriptionFr: string
  descriptionAr: string
  category: StudentServiceCategory
  locationFr?: string | null
  locationAr?: string | null
  openingHoursFr?: string | null
  openingHoursAr?: string | null
  contactEmail?: string | null
  contactPhone?: string | null
  contactUrl?: string | null
  sourceUrl?: string | null
  sourceDate?: string | null
  status: CampusContentStatus
}

export function validateStudentServiceInput(
  input: StudentServiceInput,
  todayIso?: string,
): string | null {
  return (
    bilingualError(input.nameFr, input.nameAr) ??
    bilingualError(input.descriptionFr, input.descriptionAr) ??
    contactError(input.contactEmail, input.contactUrl) ??
    sourceError(input.sourceUrl, input.sourceDate, todayIso)
  )
}

export function buildStudentServicePayload(
  input: StudentServiceInput,
  userId?: string,
) {
  return {
    name_fr: input.nameFr.trim(),
    name_ar: input.nameAr.trim(),
    description_fr: input.descriptionFr.trim(),
    description_ar: input.descriptionAr.trim(),
    category: input.category,
    location_fr: clean(input.locationFr),
    location_ar: clean(input.locationAr),
    opening_hours_fr: clean(input.openingHoursFr),
    opening_hours_ar: clean(input.openingHoursAr),
    contact_email: clean(input.contactEmail),
    contact_phone: clean(input.contactPhone),
    contact_url: clean(input.contactUrl),
    source_url: clean(input.sourceUrl),
    source_date: clean(input.sourceDate),
    status: input.status,
    ...(userId ? { created_by: userId } : {}),
  }
}

export interface CampusPlaceInput {
  nameFr: string
  nameAr: string
  descriptionFr?: string | null
  descriptionAr?: string | null
  category: CampusPlaceCategory
  buildingFr?: string | null
  buildingAr?: string | null
  floor?: string | null
  room?: string | null
  latitude?: number | null
  longitude?: number | null
  accessibilityFr?: string | null
  accessibilityAr?: string | null
  sourceUrl?: string | null
  sourceDate?: string | null
  status: CampusContentStatus
}

export function validateCampusPlaceInput(
  input: CampusPlaceInput,
  todayIso?: string,
): string | null {
  const bilingual = bilingualError(input.nameFr, input.nameAr)
  if (bilingual) return bilingual
  const hasLat = input.latitude !== null && input.latitude !== undefined
  const hasLng = input.longitude !== null && input.longitude !== undefined
  if (hasLat !== hasLng) return 'coordinates_pair'
  if (hasLat && (input.latitude! < -90 || input.latitude! > 90)) {
    return 'invalid_latitude'
  }
  if (hasLng && (input.longitude! < -180 || input.longitude! > 180)) {
    return 'invalid_longitude'
  }
  return sourceError(input.sourceUrl, input.sourceDate, todayIso)
}

export function buildCampusPlacePayload(
  input: CampusPlaceInput,
  userId?: string,
) {
  return {
    name_fr: input.nameFr.trim(),
    name_ar: input.nameAr.trim(),
    description_fr: clean(input.descriptionFr),
    description_ar: clean(input.descriptionAr),
    category: input.category,
    building_fr: clean(input.buildingFr),
    building_ar: clean(input.buildingAr),
    floor: clean(input.floor),
    room: clean(input.room),
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
    accessibility_fr: clean(input.accessibilityFr),
    accessibility_ar: clean(input.accessibilityAr),
    source_url: clean(input.sourceUrl),
    source_date: clean(input.sourceDate),
    status: input.status,
    ...(userId ? { created_by: userId } : {}),
  }
}

/* ------------------------------------------------------------------ */
/* Search helpers (client-side over published rows, FR + AR)           */
/* ------------------------------------------------------------------ */

export function matchesCampusQuery(
  query: string,
  fields: readonly (string | null | undefined)[],
): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return fields
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .includes(needle)
}

export type CampusLifeSearchKind =
  | 'club'
  | 'club_event'
  | 'lost_found'
  | 'internship'
  | 'service'
  | 'place'

export interface CampusLifeSearchResult {
  kind: CampusLifeSearchKind
  id: string
  titleFr: string
  titleAr: string
  detailFr: string
  detailAr: string
  path: string
}

export interface CampusLifeSearchData {
  clubs: Club[]
  events: ClubEvent[]
  lostFound: LostFoundItem[]
  internships: Internship[]
  services: StudentService[]
  places: CampusPlace[]
}

/**
 * Map already-fetched rows to global-search results. Defense in depth:
 * only published clubs/events/internships/services/places and
 * open/claimed lost & found items are ever mapped, whatever the caller
 * fetched — drafts and resolved/removed items cannot leak into search.
 */
export function mapCampusLifeSearchResults(
  data: CampusLifeSearchData,
  query: string,
  limitPerKind = 10,
): CampusLifeSearchResult[] {
  const results: CampusLifeSearchResult[] = []
  const push = (result: CampusLifeSearchResult, fields: (string | null)[]) => {
    if (
      results.filter((entry) => entry.kind === result.kind).length <
        limitPerKind &&
      matchesCampusQuery(query, fields)
    ) {
      results.push(result)
    }
  }

  for (const club of data.clubs) {
    if (club.status !== 'published') continue
    push(
      {
        kind: 'club',
        id: club.id,
        titleFr: club.name_fr,
        titleAr: club.name_ar,
        detailFr: club.description_fr,
        detailAr: club.description_ar,
        path: `/modules/clubs?club=${club.id}`,
      },
      [club.name_fr, club.name_ar, club.description_fr, club.description_ar],
    )
  }
  for (const event of data.events) {
    if (event.status !== 'published') continue
    push(
      {
        kind: 'club_event',
        id: event.id,
        titleFr: event.title_fr,
        titleAr: event.title_ar,
        detailFr: event.description_fr,
        detailAr: event.description_ar,
        path: `/modules/clubs?event=${event.id}`,
      },
      [event.title_fr, event.title_ar, event.description_fr, event.description_ar],
    )
  }
  for (const item of data.lostFound) {
    if (item.status !== 'open' && item.status !== 'claimed') continue
    push(
      {
        kind: 'lost_found',
        id: item.id,
        titleFr: item.title_fr,
        titleAr: item.title_ar ?? item.title_fr,
        detailFr: item.description_fr,
        detailAr: item.description_ar ?? item.description_fr,
        path: `/modules/lost-found?item=${item.id}`,
      },
      [item.title_fr, item.title_ar, item.description_fr, item.description_ar],
    )
  }
  for (const internship of data.internships) {
    if (internship.status !== 'published') continue
    push(
      {
        kind: 'internship',
        id: internship.id,
        titleFr: internship.title_fr,
        titleAr: internship.title_ar,
        detailFr: internship.organization_fr,
        detailAr: internship.organization_ar ?? internship.organization_fr,
        path: `/modules/internships?internship=${internship.id}`,
      },
      [
        internship.title_fr,
        internship.title_ar,
        internship.organization_fr,
        internship.organization_ar,
        internship.description_fr,
        internship.description_ar,
      ],
    )
  }
  for (const service of data.services) {
    if (service.status !== 'published') continue
    push(
      {
        kind: 'service',
        id: service.id,
        titleFr: service.name_fr,
        titleAr: service.name_ar,
        detailFr: service.description_fr,
        detailAr: service.description_ar,
        path: `/modules/services?service=${service.id}`,
      },
      [service.name_fr, service.name_ar, service.description_fr, service.description_ar],
    )
  }
  for (const place of data.places) {
    if (place.status !== 'published') continue
    push(
      {
        kind: 'place',
        id: place.id,
        titleFr: place.name_fr,
        titleAr: place.name_ar,
        detailFr: place.description_fr ?? place.building_fr ?? '',
        detailAr: place.description_ar ?? place.building_ar ?? '',
        path: `/modules/map?place=${place.id}`,
      },
      [
        place.name_fr,
        place.name_ar,
        place.description_fr,
        place.description_ar,
        place.building_fr,
        place.building_ar,
        place.room,
      ],
    )
  }
  return results
}

/** Upcoming published events, soonest first (dashboard widget). */
export function upcomingClubEvents(
  events: readonly ClubEvent[],
  nowIso: string,
  limit = 3,
): ClubEvent[] {
  return events
    .filter((event) => event.status === 'published' && event.starts_at >= nowIso)
    .slice()
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
    .slice(0, limit)
}

/* ------------------------------------------------------------------ */
/* Storage paths / files                                               */
/* ------------------------------------------------------------------ */

export function safeCampusFileName(fileName: string): string {
  const cleaned = fileName
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return cleaned || 'image'
}

export function clubLogoPath(clubId: string, fileName: string): string {
  return `${clubId}/${safeCampusFileName(fileName)}`
}

export function lostFoundPhotoPath(
  userId: string,
  itemId: string,
  fileName: string,
): string {
  return `${userId}/${itemId}/${safeCampusFileName(fileName)}`
}

export function validateCampusImageFile(file: {
  size: number
  type: string
}): string | null {
  if (
    !(CAMPUS_IMAGE_MIME_TYPES as readonly string[]).includes(file.type)
  ) {
    return 'invalid_image_type'
  }
  if (file.size <= 0 || file.size > MAX_CAMPUS_IMAGE_BYTES) {
    return 'invalid_image_size'
  }
  return null
}

/* ------------------------------------------------------------------ */
/* Generic CRUD plumbing                                               */
/* ------------------------------------------------------------------ */

type CampusTable =
  | 'clubs'
  | 'club_events'
  | 'lost_found_items'
  | 'internships'
  | 'student_services'
  | 'campus_places'

const LOST_FOUND_COLUMNS =
  'id, item_type, title_fr, title_ar, description_fr, description_ar, ' +
  'category, location_fr, location_ar, occurred_at, photo_path, ' +
  'reporter_id, status, contact_preference, claimed_at, resolved_at, ' +
  'created_at, updated_at'

async function insertRow<T>(
  table: CampusTable,
  payload: Record<string, unknown>,
  client?: DbClient,
): Promise<ServiceResult<T>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from(table)
    .insert(payload as never)
    .select(table === 'lost_found_items' ? LOST_FOUND_COLUMNS : '*')
    .single()
  if (error) return backendError(error.message)
  return ok(data as T)
}

async function updateRow<T>(
  table: CampusTable,
  id: string,
  payload: Record<string, unknown>,
  client?: DbClient,
): Promise<ServiceResult<T>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from(table)
    .update(payload as never)
    .eq('id', id)
    .select(table === 'lost_found_items' ? LOST_FOUND_COLUMNS : '*')
    .single()
  if (error) return backendError(error.message)
  return ok(data as T)
}

async function deleteRow(
  table: CampusTable,
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db.from(table).delete().eq('id', id)
  if (error) return backendError(error.message)
  return ok(true)
}

/* ------------------------------------------------------------------ */
/* Clubs                                                               */
/* ------------------------------------------------------------------ */

export interface ListClubsOptions {
  search?: string
  category?: ClubCategory | 'all'
  /** Manager/admin views only; default published-only. */
  includeDrafts?: boolean
  limit?: number
}

export async function listClubs(
  options: ListClubsOptions = {},
  client?: DbClient,
): Promise<ServiceResult<Club[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  let query = db.from('clubs').select('*')
  if (!options.includeDrafts) query = query.eq('status', 'published')
  if (options.category && options.category !== 'all') {
    query = query.eq('category', options.category)
  }
  const { data, error } = await query
    .order('name_fr')
    .limit(options.limit ?? 200)
  if (error) return backendError(error.message)
  const rows = (data ?? []) as Club[]
  return ok(
    rows.filter((club) =>
      matchesCampusQuery(options.search ?? '', [
        club.name_fr,
        club.name_ar,
        club.description_fr,
        club.description_ar,
      ]),
    ),
  )
}

export function createClub(
  input: ClubInput,
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<Club>> {
  const invalid = validateClubInput(input)
  if (invalid) return Promise.resolve(backendError(invalid))
  return insertRow('clubs', buildClubPayload(input, userId), client)
}

export function updateClub(
  id: string,
  input: ClubInput,
  client?: DbClient,
): Promise<ServiceResult<Club>> {
  const invalid = validateClubInput(input)
  if (invalid) return Promise.resolve(backendError(invalid))
  return updateRow('clubs', id, buildClubPayload(input), client)
}

export function setClubStatus(
  id: string,
  status: CampusContentStatus,
  client?: DbClient,
): Promise<ServiceResult<Club>> {
  return updateRow('clubs', id, { status }, client)
}

export function deleteClub(
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  return deleteRow('clubs', id, client)
}

export async function listClubSummaries(
  client?: DbClient,
): Promise<ServiceResult<Map<string, ClubSummary>>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc('club_summaries')
  if (error) return backendError(error.message)
  return ok(
    new Map((data ?? []).map((row) => [row.club_id, row as ClubSummary])),
  )
}

/* ------------------------------------------------------------------ */
/* Club memberships                                                    */
/* ------------------------------------------------------------------ */

export async function listMyMemberships(
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<ClubMembership[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('club_memberships')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) return backendError(error.message)
  return ok((data ?? []) as ClubMembership[])
}

/** Manager/admin view of one club's memberships (RLS-gated). */
export async function listClubMembers(
  clubId: string,
  client?: DbClient,
): Promise<ServiceResult<ClubMembership[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('club_memberships')
    .select('*')
    .eq('club_id', clubId)
    .order('created_at')
  if (error) return backendError(error.message)
  return ok((data ?? []) as ClubMembership[])
}

export async function requestJoinClub(
  clubId: string,
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<ClubMembership>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('club_memberships')
    .insert({ club_id: clubId, user_id: userId, role: 'member', status: 'pending' })
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data as ClubMembership)
}

/** Re-apply after a rejection (rejected -> pending, trigger-checked). */
export async function reapplyToClub(
  membershipId: string,
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<ClubMembership>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('club_memberships')
    .update({ status: 'pending' })
    .eq('id', membershipId)
    .eq('user_id', userId)
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data as ClubMembership)
}

export async function inviteClubMember(
  clubId: string,
  userId: string,
  role: ClubMembershipRole = 'member',
  client?: DbClient,
): Promise<ServiceResult<ClubMembership>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('club_memberships')
    .insert({ club_id: clubId, user_id: userId, role, status: 'invited' })
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data as ClubMembership)
}

async function updateMembership(
  membershipId: string,
  payload: { role?: ClubMembershipRole; status?: ClubMembershipStatus },
  client?: DbClient,
): Promise<ServiceResult<ClubMembership>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('club_memberships')
    .update(payload)
    .eq('id', membershipId)
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data as ClubMembership)
}

/** Manager/admin decision on a pending request. */
export function decideMembership(
  membershipId: string,
  decision: 'active' | 'rejected',
  client?: DbClient,
): Promise<ServiceResult<ClubMembership>> {
  return updateMembership(membershipId, { status: decision }, client)
}

/** Invited member answers their own invitation. */
export function answerClubInvitation(
  membershipId: string,
  accept: boolean,
  client?: DbClient,
): Promise<ServiceResult<ClubMembership>> {
  return updateMembership(
    membershipId,
    { status: accept ? 'active' : 'rejected' },
    client,
  )
}

export function setMembershipRole(
  membershipId: string,
  role: ClubMembershipRole,
  client?: DbClient,
): Promise<ServiceResult<ClubMembership>> {
  return updateMembership(membershipId, { role }, client)
}

export function setMembershipBanned(
  membershipId: string,
  banned: boolean,
  client?: DbClient,
): Promise<ServiceResult<ClubMembership>> {
  return updateMembership(
    membershipId,
    { status: banned ? 'banned' : 'active' },
    client,
  )
}

export async function leaveClub(
  membershipId: string,
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('club_memberships')
    .delete()
    .eq('id', membershipId)
    .eq('user_id', userId)
  if (error) return backendError(error.message)
  return ok(true)
}

export async function removeClubMember(
  membershipId: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('club_memberships')
    .delete()
    .eq('id', membershipId)
  if (error) return backendError(error.message)
  return ok(true)
}

/* ------------------------------------------------------------------ */
/* Club events + registrations                                         */
/* ------------------------------------------------------------------ */

export interface ListClubEventsOptions {
  clubId?: string
  search?: string
  includeDrafts?: boolean
  upcomingOnly?: boolean
  nowIso?: string
  limit?: number
}

export async function listClubEvents(
  options: ListClubEventsOptions = {},
  client?: DbClient,
): Promise<ServiceResult<ClubEvent[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  let query = db.from('club_events').select('*')
  if (!options.includeDrafts) query = query.eq('status', 'published')
  if (options.clubId) query = query.eq('club_id', options.clubId)
  if (options.upcomingOnly) {
    query = query.gte('starts_at', options.nowIso ?? new Date().toISOString())
  }
  const { data, error } = await query
    .order('starts_at')
    .limit(options.limit ?? 200)
  if (error) return backendError(error.message)
  const rows = (data ?? []) as ClubEvent[]
  return ok(
    rows.filter((event) =>
      matchesCampusQuery(options.search ?? '', [
        event.title_fr,
        event.title_ar,
        event.description_fr,
        event.description_ar,
        event.location_fr,
        event.location_ar,
      ]),
    ),
  )
}

export function createClubEvent(
  input: ClubEventInput,
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<ClubEvent>> {
  const invalid = validateClubEventInput(input)
  if (invalid) return Promise.resolve(backendError(invalid))
  return insertRow('club_events', buildClubEventPayload(input, userId), client)
}

export function updateClubEvent(
  id: string,
  input: ClubEventInput,
  client?: DbClient,
): Promise<ServiceResult<ClubEvent>> {
  const invalid = validateClubEventInput(input)
  if (invalid) return Promise.resolve(backendError(invalid))
  const payload = buildClubEventPayload(input)
  // club_id is immutable server-side; never send it on update.
  const { club_id: _clubId, ...rest } = payload
  return updateRow('club_events', id, rest, client)
}

export function setClubEventStatus(
  id: string,
  status: ClubEventStatus,
  client?: DbClient,
): Promise<ServiceResult<ClubEvent>> {
  return updateRow('club_events', id, { status }, client)
}

export function deleteClubEvent(
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  return deleteRow('club_events', id, client)
}

export async function listClubEventSummaries(
  client?: DbClient,
): Promise<ServiceResult<Map<string, ClubEventSummary>>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc('club_event_summaries')
  if (error) return backendError(error.message)
  return ok(
    new Map(
      (data ?? []).map((row) => [row.event_id, row as ClubEventSummary]),
    ),
  )
}

export async function registerForClubEvent(
  eventId: string,
  client?: DbClient,
): Promise<ServiceResult<ClubEventRegistration>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc('register_for_club_event', {
    p_event_id: eventId,
  })
  if (error) return backendError(error.message)
  return ok(data as ClubEventRegistration)
}

export async function cancelClubEventRegistration(
  eventId: string,
  client?: DbClient,
): Promise<ServiceResult<ClubEventRegistration>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc('cancel_club_event_registration', {
    p_event_id: eventId,
  })
  if (error) return backendError(error.message)
  return ok(data as ClubEventRegistration)
}

export async function listMyEventRegistrations(
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<ClubEventRegistration[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('club_event_registrations')
    .select('*')
    .eq('user_id', userId)
    .order('registered_at', { ascending: false })
  if (error) return backendError(error.message)
  return ok((data ?? []) as ClubEventRegistration[])
}

/* ------------------------------------------------------------------ */
/* Lost & found                                                        */
/* ------------------------------------------------------------------ */

export interface ListLostFoundOptions {
  search?: string
  itemType?: LostFoundType | 'all'
  category?: LostFoundCategory | 'all'
  /** Default: open + claimed (public board). */
  statuses?: LostFoundStatus[]
  reporterId?: string
  limit?: number
}

export async function listLostFoundItems(
  options: ListLostFoundOptions = {},
  client?: DbClient,
): Promise<ServiceResult<LostFoundItem[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  let query = db.from('lost_found_items').select(LOST_FOUND_COLUMNS)
  const statuses = options.statuses ?? ['open', 'claimed']
  query = query.in('status', statuses)
  if (options.itemType && options.itemType !== 'all') {
    query = query.eq('item_type', options.itemType)
  }
  if (options.category && options.category !== 'all') {
    query = query.eq('category', options.category)
  }
  if (options.reporterId) query = query.eq('reporter_id', options.reporterId)
  const { data, error } = await query
    .order('created_at', { ascending: false })
    .limit(options.limit ?? 200)
  if (error) return backendError(error.message)
  const rows = (data ?? []) as unknown as LostFoundItem[]
  return ok(
    rows.filter((item) =>
      matchesCampusQuery(options.search ?? '', [
        item.title_fr,
        item.title_ar,
        item.description_fr,
        item.description_ar,
        item.location_fr,
        item.location_ar,
      ]),
    ),
  )
}

export function createLostFoundItem(
  input: LostFoundInput,
  userId: string,
  itemId?: string,
  client?: DbClient,
): Promise<ServiceResult<LostFoundItem>> {
  const invalid = validateLostFoundInput(input)
  if (invalid) return Promise.resolve(backendError(invalid))
  return insertRow(
    'lost_found_items',
    buildLostFoundPayload(input, userId, itemId),
    client,
  )
}

export function updateLostFoundItem(
  id: string,
  input: LostFoundInput,
  client?: DbClient,
): Promise<ServiceResult<LostFoundItem>> {
  const invalid = validateLostFoundInput(input)
  if (invalid) return Promise.resolve(backendError(invalid))
  const payload = buildLostFoundPayload(input, '')
  const { reporter_id: _reporter, ...rest } = payload
  return updateRow('lost_found_items', id, rest, client)
}

export function deleteLostFoundItem(
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  return deleteRow('lost_found_items', id, client)
}

async function lostFoundRpc(
  fn:
    | 'claim_lost_found_item'
    | 'withdraw_lost_found_claim'
    | 'resolve_lost_found_item',
  itemId: string,
  client?: DbClient,
): Promise<ServiceResult<string>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc(fn, { p_item_id: itemId })
  if (error) return backendError(error.message)
  return ok(data as string)
}

export function claimLostFoundItem(
  itemId: string,
  client?: DbClient,
): Promise<ServiceResult<string>> {
  return lostFoundRpc('claim_lost_found_item', itemId, client)
}

export function withdrawLostFoundClaim(
  itemId: string,
  client?: DbClient,
): Promise<ServiceResult<string>> {
  return lostFoundRpc('withdraw_lost_found_claim', itemId, client)
}

export function resolveLostFoundItem(
  itemId: string,
  client?: DbClient,
): Promise<ServiceResult<string>> {
  return lostFoundRpc('resolve_lost_found_item', itemId, client)
}

/** Claimer identity — reporter/admin/claimer only (RPC-gated). */
export async function getLostFoundClaim(
  itemId: string,
  client?: DbClient,
): Promise<ServiceResult<LostFoundClaim | null>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc('get_lost_found_claim', {
    p_item_id: itemId,
  })
  if (error) return backendError(error.message)
  const rows = (data ?? []) as LostFoundClaim[]
  return ok(rows[0] ?? null)
}

/* ------------------------------------------------------------------ */
/* Internships                                                         */
/* ------------------------------------------------------------------ */

export interface ListInternshipsOptions {
  search?: string
  departmentId?: string | 'all'
  levelId?: string | 'all'
  includeDrafts?: boolean
  /** Hide published offers whose deadline has passed. */
  openOnly?: boolean
  todayIso?: string
  limit?: number
}

export async function listInternships(
  options: ListInternshipsOptions = {},
  client?: DbClient,
): Promise<ServiceResult<Internship[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  let query = db.from('internships').select('*')
  if (!options.includeDrafts) query = query.eq('status', 'published')
  if (options.departmentId && options.departmentId !== 'all') {
    query = query.eq('department_id', options.departmentId)
  }
  if (options.levelId && options.levelId !== 'all') {
    query = query.eq('level_id', options.levelId)
  }
  const { data, error } = await query
    .order('application_deadline', { ascending: true, nullsFirst: false })
    .limit(options.limit ?? 200)
  if (error) return backendError(error.message)
  const today = options.todayIso ?? new Date().toISOString().slice(0, 10)
  const rows = (data ?? []) as Internship[]
  return ok(
    rows.filter(
      (internship) =>
        (!options.openOnly || isInternshipOpen(internship, today)) &&
        matchesCampusQuery(options.search ?? '', [
          internship.title_fr,
          internship.title_ar,
          internship.organization_fr,
          internship.organization_ar,
          internship.description_fr,
          internship.description_ar,
          internship.location_fr,
          internship.location_ar,
        ]),
    ),
  )
}

export function createInternship(
  input: InternshipInput,
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<Internship>> {
  const invalid = validateInternshipInput(input)
  if (invalid) return Promise.resolve(backendError(invalid))
  return insertRow('internships', buildInternshipPayload(input, userId), client)
}

export function updateInternship(
  id: string,
  input: InternshipInput,
  client?: DbClient,
): Promise<ServiceResult<Internship>> {
  const invalid = validateInternshipInput(input)
  if (invalid) return Promise.resolve(backendError(invalid))
  return updateRow('internships', id, buildInternshipPayload(input), client)
}

export function setInternshipStatus(
  id: string,
  status: InternshipStatus,
  client?: DbClient,
): Promise<ServiceResult<Internship>> {
  return updateRow('internships', id, { status }, client)
}

export function deleteInternship(
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  return deleteRow('internships', id, client)
}

/* ------------------------------------------------------------------ */
/* Student services                                                    */
/* ------------------------------------------------------------------ */

export interface ListStudentServicesOptions {
  search?: string
  category?: StudentServiceCategory | 'all'
  includeDrafts?: boolean
  limit?: number
}

export async function listStudentServices(
  options: ListStudentServicesOptions = {},
  client?: DbClient,
): Promise<ServiceResult<StudentService[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  let query = db.from('student_services').select('*')
  if (!options.includeDrafts) query = query.eq('status', 'published')
  if (options.category && options.category !== 'all') {
    query = query.eq('category', options.category)
  }
  const { data, error } = await query
    .order('name_fr')
    .limit(options.limit ?? 200)
  if (error) return backendError(error.message)
  const rows = (data ?? []) as StudentService[]
  return ok(
    rows.filter((service) =>
      matchesCampusQuery(options.search ?? '', [
        service.name_fr,
        service.name_ar,
        service.description_fr,
        service.description_ar,
        service.location_fr,
        service.location_ar,
      ]),
    ),
  )
}

export function createStudentService(
  input: StudentServiceInput,
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<StudentService>> {
  const invalid = validateStudentServiceInput(input)
  if (invalid) return Promise.resolve(backendError(invalid))
  return insertRow(
    'student_services',
    buildStudentServicePayload(input, userId),
    client,
  )
}

export function updateStudentService(
  id: string,
  input: StudentServiceInput,
  client?: DbClient,
): Promise<ServiceResult<StudentService>> {
  const invalid = validateStudentServiceInput(input)
  if (invalid) return Promise.resolve(backendError(invalid))
  return updateRow(
    'student_services',
    id,
    buildStudentServicePayload(input),
    client,
  )
}

export function setStudentServiceStatus(
  id: string,
  status: CampusContentStatus,
  client?: DbClient,
): Promise<ServiceResult<StudentService>> {
  return updateRow('student_services', id, { status }, client)
}

export function deleteStudentService(
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  return deleteRow('student_services', id, client)
}

/* ------------------------------------------------------------------ */
/* Campus places                                                       */
/* ------------------------------------------------------------------ */

export interface ListCampusPlacesOptions {
  search?: string
  category?: CampusPlaceCategory | 'all'
  includeDrafts?: boolean
  limit?: number
}

export async function listCampusPlaces(
  options: ListCampusPlacesOptions = {},
  client?: DbClient,
): Promise<ServiceResult<CampusPlace[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  let query = db.from('campus_places').select('*')
  if (!options.includeDrafts) query = query.eq('status', 'published')
  if (options.category && options.category !== 'all') {
    query = query.eq('category', options.category)
  }
  const { data, error } = await query
    .order('name_fr')
    .limit(options.limit ?? 300)
  if (error) return backendError(error.message)
  const rows = (data ?? []) as CampusPlace[]
  return ok(
    rows.filter((place) =>
      matchesCampusQuery(options.search ?? '', [
        place.name_fr,
        place.name_ar,
        place.description_fr,
        place.description_ar,
        place.building_fr,
        place.building_ar,
        place.floor,
        place.room,
      ]),
    ),
  )
}

export function createCampusPlace(
  input: CampusPlaceInput,
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<CampusPlace>> {
  const invalid = validateCampusPlaceInput(input)
  if (invalid) return Promise.resolve(backendError(invalid))
  return insertRow('campus_places', buildCampusPlacePayload(input, userId), client)
}

export function updateCampusPlace(
  id: string,
  input: CampusPlaceInput,
  client?: DbClient,
): Promise<ServiceResult<CampusPlace>> {
  const invalid = validateCampusPlaceInput(input)
  if (invalid) return Promise.resolve(backendError(invalid))
  return updateRow('campus_places', id, buildCampusPlacePayload(input), client)
}

export function setCampusPlaceStatus(
  id: string,
  status: CampusContentStatus,
  client?: DbClient,
): Promise<ServiceResult<CampusPlace>> {
  return updateRow('campus_places', id, { status }, client)
}

export function deleteCampusPlace(
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  return deleteRow('campus_places', id, client)
}

/* ------------------------------------------------------------------ */
/* Moderation (reports, Lot D table extended by SQL 17)                */
/* ------------------------------------------------------------------ */

export type CampusLifeReportTarget = Extract<
  ReportTargetType,
  'club' | 'club_event' | 'lost_found_item'
>

export async function reportCampusLife(
  targetType: CampusLifeReportTarget,
  targetId: string,
  category: ReportCategory,
  reason: string,
  client?: DbClient,
): Promise<ServiceResult<string>> {
  if (reason.trim().length < 3) return backendError('reason_required')
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc('report_campus_life', {
    p_target_type: targetType,
    p_target_id: targetId,
    p_category: category,
    p_reason: reason.trim(),
  })
  if (error) return backendError(error.message)
  return ok(data as string)
}

export async function moderateCampusLife(
  targetType: CampusLifeReportTarget,
  targetId: string,
  action: Extract<ModerationActionKind, 'kept' | 'removed' | 'restored'>,
  reason = '',
  client?: DbClient,
): Promise<ServiceResult<string>> {
  if (action !== 'kept' && reason.trim().length < 3) {
    return backendError('reason_required')
  }
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc('moderate_campus_life', {
    p_target_type: targetType,
    p_target_id: targetId,
    p_action: action,
    p_reason: reason.trim(),
  })
  if (error) return backendError(error.message)
  return ok(data as string)
}

/* ------------------------------------------------------------------ */
/* Storage: club logos + lost & found photos (private, signed URLs)    */
/* ------------------------------------------------------------------ */

async function uploadCampusImage(
  bucket: string,
  path: string,
  file: File,
  client?: DbClient,
): Promise<ServiceResult<string>> {
  const invalid = validateCampusImageFile(file)
  if (invalid) return backendError(invalid)
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db.storage
    .from(bucket)
    .upload(path, file, { upsert: true, contentType: file.type })
  if (error) return backendError(error.message)
  return ok(path)
}

export function uploadClubLogo(
  clubId: string,
  file: File,
  client?: DbClient,
): Promise<ServiceResult<string>> {
  return uploadCampusImage(
    CLUB_LOGOS_BUCKET,
    clubLogoPath(clubId, file.name),
    file,
    client,
  )
}

export function uploadLostFoundPhoto(
  userId: string,
  itemId: string,
  file: File,
  client?: DbClient,
): Promise<ServiceResult<string>> {
  return uploadCampusImage(
    LOST_FOUND_PHOTOS_BUCKET,
    lostFoundPhotoPath(userId, itemId, file.name),
    file,
    client,
  )
}

async function signedCampusImageUrl(
  bucket: string,
  path: string,
  client?: DbClient,
): Promise<ServiceResult<string>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.storage
    .from(bucket)
    .createSignedUrl(path, CAMPUS_LIFE_SIGNED_URL_TTL_SECONDS)
  if (error) return backendError(error.message)
  return ok(data.signedUrl)
}

export function signedClubLogoUrl(
  path: string,
  client?: DbClient,
): Promise<ServiceResult<string>> {
  return signedCampusImageUrl(CLUB_LOGOS_BUCKET, path, client)
}

export function signedLostFoundPhotoUrl(
  path: string,
  client?: DbClient,
): Promise<ServiceResult<string>> {
  return signedCampusImageUrl(LOST_FOUND_PHOTOS_BUCKET, path, client)
}

export async function removeCampusImage(
  bucket: typeof CLUB_LOGOS_BUCKET | typeof LOST_FOUND_PHOTOS_BUCKET,
  path: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db.storage.from(bucket).remove([path])
  if (error) return backendError(error.message)
  return ok(true)
}

/** Persist a club logo path after upload (manager/admin, RLS-gated). */
export function setClubLogoPath(
  clubId: string,
  logoPath: string | null,
  client?: DbClient,
): Promise<ServiceResult<Club>> {
  return updateRow('clubs', clubId, { logo_path: logoPath }, client)
}

/** Persist a lost & found photo path after upload (reporter/admin). */
export function setLostFoundPhotoPath(
  itemId: string,
  photoPath: string | null,
  client?: DbClient,
): Promise<ServiceResult<LostFoundItem>> {
  return updateRow('lost_found_items', itemId, { photo_path: photoPath }, client)
}

/* ------------------------------------------------------------------ */
/* Global search + dashboard aggregates                                */
/* ------------------------------------------------------------------ */

export async function searchCampusLife(
  query: string,
  client?: DbClient,
): Promise<ServiceResult<CampusLifeSearchResult[]>> {
  if (query.trim().length < 2) return ok([])
  const [clubs, events, lostFound, internships, services, places] =
    await Promise.all([
      listClubs({ limit: 100 }, client),
      listClubEvents({ limit: 100 }, client),
      listLostFoundItems({ limit: 100 }, client),
      listInternships({ limit: 100 }, client),
      listStudentServices({ limit: 100 }, client),
      listCampusPlaces({ limit: 100 }, client),
    ])
  const failure =
    clubs.error ??
    events.error ??
    lostFound.error ??
    internships.error ??
    services.error ??
    places.error
  if (failure) return backendError(failure)
  return ok(
    mapCampusLifeSearchResults(
      {
        clubs: clubs.data ?? [],
        events: events.data ?? [],
        lostFound: lostFound.data ?? [],
        internships: internships.data ?? [],
        services: services.data ?? [],
        places: places.data ?? [],
      },
      query,
    ),
  )
}

export interface MyCampusLifeSummary {
  myClubs: Club[]
  upcomingEvents: ClubEvent[]
  pendingMemberships: ClubMembership[]
}

/** Dashboard widget data: my active clubs + upcoming published events. */
export async function getMyCampusLifeSummary(
  userId: string,
  nowIso: string,
  client?: DbClient,
): Promise<ServiceResult<MyCampusLifeSummary>> {
  const [memberships, clubs, events] = await Promise.all([
    listMyMemberships(userId, client),
    listClubs({ limit: 100 }, client),
    listClubEvents({ upcomingOnly: true, nowIso, limit: 50 }, client),
  ])
  const failure = memberships.error ?? clubs.error ?? events.error
  if (failure) return backendError(failure)
  const mine = memberships.data ?? []
  const activeClubIds = new Set(
    mine.filter((m) => m.status === 'active').map((m) => m.club_id),
  )
  return ok({
    myClubs: (clubs.data ?? []).filter((club) => activeClubIds.has(club.id)),
    upcomingEvents: upcomingClubEvents(events.data ?? [], nowIso, 3),
    pendingMemberships: mine.filter(
      (m) => m.status === 'pending' || m.status === 'invited',
    ),
  })
}
