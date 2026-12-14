import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Card } from '../../components/ui/Card'
import { DemoPage } from '../../components/demo/DemoPage'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { useDemoIdentity } from '../../features/auth/useDemoIdentity'
import { globalSearch } from '../../features/demo/globalSearch'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { usePageTitle } from '../../hooks/usePageTitle'
import { isRealModule } from '../../features/connection/cutover'
import { connectionCopy } from '../../features/connection/copy'
import { communityCopy } from '../../features/connection/communityCopy'
import {
  authorDisplay,
  listCommunityGroups,
  resolveAuthorProfiles,
  searchCommunityPosts,
} from '../../features/connection/communityService'
import type { PublicProfile } from '../../features/connection/directoryService'
import type {
  CommunityGroupListRow,
  CommunityPostSearchRow,
} from '../../types/database'
import { campusLifeCopy } from '../../features/connection/campusLifeCopy'
import {
  searchCampusLife,
  type CampusLifeSearchResult,
} from '../../features/connection/campusLifeService'
import { RealPage } from '../../features/connection/RealPage'
import { listRealAnnouncements } from '../../features/connection/announcementsService'
import {
  listDocuments,
  listExamPapers,
  listResources,
  listSubjects,
} from '../../features/connection/academicService'
import { searchDirectory } from '../../features/connection/directoryService'
import {
  mapAcademicSearch,
  mapDirectorySearch,
  type RealSearchItem,
} from '../../features/connection/consolidation'
import { consolidationCopy } from '../../features/connection/consolidationCopy'

/**
 * Lot 9 — global search (`/recherche?q=…`). Demo-scoped and
 * privacy-safe: see `features/demo/globalSearch.ts` for the exact
 * indexing contract (no private/personal/hidden content, ever).
 */
function DemoGlobalSearchPage() {
  const { language, copy } = useDemoCopy()
  const { sessionProfileId, role, isDemoAdmin } = useDemoIdentity()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''

  usePageTitle(copy.globalSearch.title)

  const announcements = useDemoCollection('announcements')
  const subjects = useDemoCollection('subjects')
  const resources = useDemoCollection('resources')
  const documents = useDemoCollection('documents')
  const exams = useDemoCollection('exams')
  const posts = useDemoCollection('communityPosts')
  const groups = useDemoCollection('communityGroups')
  const memberships = useDemoCollection('groupMemberships')
  const blocks = useDemoCollection('userBlocks')
  const privacy = useDemoCollection('privacySettings')
  const clubs = useDemoCollection('clubs')
  const events = useDemoCollection('events')
  const lostFound = useDemoCollection('lostFound')
  const internships = useDemoCollection('internships')
  const mapLocations = useDemoCollection('mapLocations')

  const collections = [
    announcements, subjects, resources, documents, exams, posts, groups,
    memberships, blocks, privacy, clubs, events, lostFound, internships,
    mapLocations,
  ]
  const loading = collections.some((collection) => collection.loading)
  const error = collections.some((collection) => collection.error)
  const reload = () => collections.forEach((collection) => collection.reload())

  const realCommunity = isRealModule('community')
  // Lot G: in real mode campus-life results come from Supabase
  // (published/open only); the demo collections are excluded below.
  const realCampusLife =
    isRealModule('clubs') &&
    isRealModule('services') &&
    isRealModule('lostFound') &&
    isRealModule('internships') &&
    isRealModule('campusMap')

  const results = useMemo(
    () =>
      globalSearch(
        query,
        {
          announcements: announcements.items,
          subjects: subjects.items,
          resources: resources.items,
          documents: documents.items,
          exams: exams.items,
          communityPosts: realCommunity ? [] : posts.items,
          communityGroups: realCommunity ? [] : groups.items,
          groupMemberships: memberships.items,
          userBlocks: blocks.items,
          privacySettings: privacy.items,
          clubs: realCampusLife ? [] : clubs.items,
          events: realCampusLife ? [] : events.items,
          lostFound: realCampusLife ? [] : lostFound.items,
          internships: realCampusLife ? [] : internships.items,
          mapLocations: realCampusLife ? [] : mapLocations.items,
        },
        copy,
        language,
        { profileId: sessionProfileId, role, isDemoAdmin },
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      query, copy, language, sessionProfileId, role, isDemoAdmin,
      realCommunity,
      realCampusLife,
      announcements.items, subjects.items, resources.items, documents.items,
      exams.items, posts.items, groups.items, memberships.items, blocks.items,
      privacy.items, clubs.items, events.items, lostFound.items,
      internships.items, mapLocations.items,
    ],
  )

  const trimmed = query.trim()

  // Lot D cut-over: in real mode Community results come from the
  // RLS-gated search RPCs (private / teacher-only / blocked /
  // moderated content never leaks), and the demo community
  // collections are excluded from the demo index below.
  const realCopy = communityCopy[language]
  const [realPosts, setRealPosts] = useState<CommunityPostSearchRow[]>([])
  const [realGroups, setRealGroups] = useState<CommunityGroupListRow[]>([])
  const [realProfiles, setRealProfiles] = useState<
    Map<string, PublicProfile>
  >(new Map())
  useEffect(() => {
    if (!realCommunity || trimmed.length < 2) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      void (async () => {
        const [postsResult, groupsResult] = await Promise.all([
          searchCommunityPosts({ query: trimmed, limit: 10 }),
          listCommunityGroups({ query: trimmed, limit: 10 }),
        ])
        if (cancelled) return
        const nextPosts = (postsResult.data?.posts ?? []).filter(
          (post) => post.status === 'visible' && !post.deleted_at,
        )
        setRealPosts(nextPosts)
        setRealGroups(groupsResult.data?.groups ?? [])
        const resolved = await resolveAuthorProfiles(nextPosts)
        if (!cancelled && resolved.data) setRealProfiles(resolved.data)
      })()
    }, 250)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [realCommunity, trimmed])

  const campusCopy = campusLifeCopy[language]
  const [realCampusResults, setRealCampusResults] = useState<
    CampusLifeSearchResult[]
  >([])
  useEffect(() => {
    if (!realCampusLife || trimmed.length < 2) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      void (async () => {
        const result = await searchCampusLife(trimmed)
        if (!cancelled) setRealCampusResults(result.data ?? [])
      })()
    }, 250)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [realCampusLife, trimmed])

  return (
    <DemoPage
      title={copy.globalSearch.title}
      description={copy.globalSearch.description}
    >
      <div className="max-w-2xl">
        <label
          htmlFor="global-search"
          className="block text-sm font-semibold text-campus-navy"
        >
          {copy.common.search}
        </label>
        <input
          id="global-search"
          type="search"
          value={query}
          autoFocus
          placeholder={copy.globalSearch.placeholder}
          onChange={(event) => {
            const value = event.target.value
            setSearchParams(value ? { q: value } : {}, { replace: true })
          }}
          className="mt-2 w-full rounded-xl border border-campus-navy/15 bg-campus-white px-3.5 py-2.5 text-sm text-campus-navy shadow-sm outline-none placeholder:text-campus-navy/35 focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
        />
        <p className="mt-2 text-xs leading-5 text-campus-navy/55">
          {copy.globalSearch.privacyNote}
        </p>
      </div>

      {realCommunity && trimmed.length >= 2 &&
      (realPosts.length > 0 || realGroups.length > 0) ? (
        <div className="mt-6">
          <h2 className="text-base font-bold text-campus-navy">
            {realCopy.title}
          </h2>
          <ul className="mt-3 grid gap-4 md:grid-cols-2">
            {realPosts.map((post) => {
              const display = authorDisplay(post, realProfiles, null)
              return (
                <li key={post.id}>
                  <Link
                    to={`/modules/community?post=${post.id}`}
                    className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                  >
                    <Card className="h-full p-5 transition-colors hover:border-campus-blue/40">
                      <Badge tone="teal">{realCopy.title}</Badge>
                      <h3 className="mt-3 text-base font-bold leading-snug text-campus-navy">
                        {post.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-sm leading-6 text-campus-navy/60">
                        {display.kind === 'anonymous'
                          ? realCopy.anonymousMember
                          : (display.name ?? realCopy.hiddenMember)}
                        {' · '}
                        {post.body}
                      </p>
                    </Card>
                  </Link>
                </li>
              )
            })}
            {realGroups.map((group) => (
              <li key={group.id}>
                <Link
                  to={`/modules/community/groupes/${group.id}`}
                  className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                >
                  <Card className="h-full p-5 transition-colors hover:border-campus-blue/40">
                    <Badge tone="blue">
                      {realCopy.groupTypes[group.type]}
                    </Badge>
                    <h3 className="mt-3 text-base font-bold leading-snug text-campus-navy">
                      {group.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-sm leading-6 text-campus-navy/60">
                      {group.description ?? ''}
                    </p>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {realCampusLife && trimmed.length >= 2 && realCampusResults.length > 0 ? (
        <div className="mt-6">
          <h2 className="text-base font-bold text-campus-navy">
            {campusCopy.clubsTitle} · {campusCopy.servicesTitle}
          </h2>
          <ul className="mt-3 grid gap-4 md:grid-cols-2">
            {realCampusResults.map((result) => (
              <li key={`${result.kind}-${result.id}`}>
                <Link
                  to={result.path}
                  className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                >
                  <Card className="h-full p-5 transition-colors hover:border-campus-blue/40">
                    <Badge tone="teal">{campusCopy.searchKinds[result.kind]}</Badge>
                    <h3 className="mt-3 text-base font-bold leading-snug text-campus-navy">
                      {language === 'ar' ? result.titleAr : result.titleFr}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-sm leading-6 text-campus-navy/60">
                      {language === 'ar' ? result.detailAr : result.detailFr}
                    </p>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-6">
        {loading ? (
          <DemoLoading />
        ) : error ? (
          <DemoError onRetry={reload} />
        ) : trimmed.length < 2 ? (
          <DemoEmpty
            title={copy.globalSearch.title}
            description={copy.globalSearch.hint}
          />
        ) : results.length === 0 ? (
          <DemoEmpty
            title={copy.globalSearch.emptyTitle}
            description={copy.globalSearch.emptyText}
          />
        ) : (
          <>
            <p role="status" className="text-sm font-semibold text-campus-navy/60">
              {copy.common.results.replace('{count}', String(results.length))}
            </p>
            <ul className="mt-4 grid gap-4 md:grid-cols-2">
              {results.map((result) => (
                <li key={result.id}>
                  <Link
                    to={result.path}
                    className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                  >
                    <Card className="h-full p-5 transition-colors hover:border-campus-blue/40">
                      <Badge tone="blue">{result.category}</Badge>
                      <h2 className="mt-3 text-base font-bold leading-snug text-campus-navy">
                        {result.title}
                      </h2>
                      <p className="mt-1 line-clamp-2 text-sm leading-6 text-campus-navy/60">
                        {result.detail}
                      </p>
                    </Card>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </DemoPage>
  )
}

/**
 * Lot H — real-mode global search. Categories: published
 * announcements/subjects/resources/documents/exams, directory
 * (privacy RPC), Community (RLS search RPCs) and campus life
 * (published/open). Never indexed: private messages, personal
 * productivity, grades, drafts/withdrawn, unauthorized corrections,
 * hidden profiles, blocks, reports. No demo collection is read.
 */
function RealGlobalSearch() {
  const { language, copy } = useDemoCopy()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const trimmed = query.trim()
  const lotH = consolidationCopy[language]
  const [items, setItems] = useState<RealSearchItem[]>([])
  const [communityItems, setCommunityItems] = useState<
    { id: string; title: string; detail: string; path: string; badge: string }[]
  >([])
  const [campusItems, setCampusItems] = useState<CampusLifeSearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (trimmed.length < 2) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      void (async () => {
        setLoading(true); setError(false)
        const [ann, subj, res, docs, exams, dir, postsR, groupsR, campusR] =
          await Promise.all([
            listRealAnnouncements(), listSubjects(), listResources(),
            listDocuments(), listExamPapers(),
            searchDirectory({ query: trimmed, limit: 10 }),
            searchCommunityPosts({ query: trimmed, limit: 10 }),
            listCommunityGroups({ query: trimmed, limit: 10 }),
            searchCampusLife(trimmed),
          ])
        if (cancelled) return
        const academic = mapAcademicSearch(
          {
            announcements: ann.data ?? [], subjects: subj.data ?? [],
            resources: res.data ?? [], documents: docs.data ?? [],
            exams: exams.data ?? [],
          },
          trimmed,
        )
        setItems([...academic, ...mapDirectorySearch(dir.data?.profiles ?? [])])
        const posts = (postsR.data?.posts ?? []).filter(
          (post) => post.status === 'visible' && !post.deleted_at,
        )
        const profiles = await resolveAuthorProfiles(posts)
        if (cancelled) return
        const realCopy = communityCopy[language]
        setCommunityItems([
          ...posts.map((post) => {
            const display = authorDisplay(post, profiles.data ?? new Map(), null)
            return {
              id: `post:${post.id}`, title: post.title,
              detail: `${display.kind === 'anonymous' ? realCopy.anonymousMember : (display.name ?? realCopy.hiddenMember)} · ${post.body}`,
              path: `/modules/community?post=${post.id}`, badge: realCopy.title,
            }
          }),
          ...(groupsR.data?.groups ?? []).map((group) => ({
            id: `group:${group.id}`, title: group.name,
            detail: group.description ?? '',
            path: `/modules/community/groupes/${group.id}`,
            badge: realCopy.groupTypes[group.type],
          })),
        ])
        setCampusItems(campusR.data ?? [])
        setError(Boolean(ann.error || subj.error || res.error || docs.error || exams.error || dir.error || postsR.error || groupsR.error || campusR.error))
        setLoading(false)
      })()
    }, 250)
    return () => { cancelled = true; window.clearTimeout(timer) }
  }, [trimmed, language, reloadKey])

  const campusCopy = campusLifeCopy[language]
  const total = trimmed.length < 2 ? 0 : items.length + communityItems.length + campusItems.length
  return (
    <div>
      <div className="max-w-2xl">
        <label htmlFor="global-search" className="block text-sm font-semibold text-campus-navy">
          {copy.common.search}
        </label>
        <input
          id="global-search" type="search" value={query} autoFocus
          placeholder={copy.globalSearch.placeholder}
          onChange={(event) => {
            const value = event.target.value
            setSearchParams(value ? { q: value } : {}, { replace: true })
          }}
          className="mt-2 w-full rounded-xl border border-campus-navy/15 bg-campus-white px-3.5 py-2.5 text-sm text-campus-navy shadow-sm outline-none placeholder:text-campus-navy/35 focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
        />
        <p className="mt-2 text-xs leading-5 text-campus-navy/55">{lotH.searchRealNote}</p>
      </div>
      <div className="mt-6">
        {loading ? <DemoLoading variant="real" /> : error ? (
          <DemoError variant="real" onRetry={() => setReloadKey((key) => key + 1)} />
        ) : trimmed.length < 2 ? (
          <DemoEmpty title={copy.globalSearch.title} description={copy.globalSearch.hint} />
        ) : total === 0 ? (
          <DemoEmpty title={copy.globalSearch.emptyTitle} description={copy.globalSearch.emptyText} />
        ) : (
          <>
            <p role="status" className="text-sm font-semibold text-campus-navy/60">
              {copy.common.results.replace('{count}', String(total))}
            </p>
            <ul className="mt-4 grid gap-4 md:grid-cols-2">
              {items.map((item) => (
                <li key={item.id}>
                  <Link to={item.path} className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue">
                    <Card className="h-full p-5 transition-colors hover:border-campus-blue/40">
                      <Badge tone="blue">{lotH.searchKinds[item.kind]}</Badge>
                      <h2 className="mt-3 text-base font-bold leading-snug text-campus-navy">
                        {language === 'ar' ? item.titleAr : item.titleFr}
                      </h2>
                      <p className="mt-1 line-clamp-2 text-sm leading-6 text-campus-navy/60">
                        {language === 'ar' ? item.detailAr : item.detailFr}
                      </p>
                    </Card>
                  </Link>
                </li>
              ))}
              {communityItems.map((item) => (
                <li key={item.id}>
                  <Link to={item.path} className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue">
                    <Card className="h-full p-5 transition-colors hover:border-campus-blue/40">
                      <Badge tone="teal">{item.badge}</Badge>
                      <h2 className="mt-3 text-base font-bold leading-snug text-campus-navy">{item.title}</h2>
                      <p className="mt-1 line-clamp-2 text-sm leading-6 text-campus-navy/60">{item.detail}</p>
                    </Card>
                  </Link>
                </li>
              ))}
              {campusItems.map((result) => (
                <li key={`${result.kind}-${result.id}`}>
                  <Link to={result.path} className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue">
                    <Card className="h-full p-5 transition-colors hover:border-campus-blue/40">
                      <Badge tone="teal">{campusCopy.searchKinds[result.kind]}</Badge>
                      <h2 className="mt-3 text-base font-bold leading-snug text-campus-navy">
                        {language === 'ar' ? result.titleAr : result.titleFr}
                      </h2>
                      <p className="mt-1 line-clamp-2 text-sm leading-6 text-campus-navy/60">
                        {language === 'ar' ? result.detailAr : result.detailFr}
                      </p>
                    </Card>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}

export default function GlobalSearchPage() {
  const { language, copy } = useDemoCopy()
  usePageTitle(copy.globalSearch.title)
  if (isRealModule('auth')) {
    return (
      <RealPage title={copy.globalSearch.title} description={connectionCopy[language].searchDescription}>
        <RealGlobalSearch />
      </RealPage>
    )
  }
  return <DemoGlobalSearchPage />
}
