import { useMemo } from 'react'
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

/**
 * Lot 9 — global search (`/recherche?q=…`). Demo-scoped and
 * privacy-safe: see `features/demo/globalSearch.ts` for the exact
 * indexing contract (no private/personal/hidden content, ever).
 */
export default function GlobalSearchPage() {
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
          communityPosts: posts.items,
          communityGroups: groups.items,
          groupMemberships: memberships.items,
          userBlocks: blocks.items,
          privacySettings: privacy.items,
          clubs: clubs.items,
          events: events.items,
          lostFound: lostFound.items,
          internships: internships.items,
          mapLocations: mapLocations.items,
        },
        copy,
        language,
        { profileId: sessionProfileId, role, isDemoAdmin },
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      query, copy, language, sessionProfileId, role, isDemoAdmin,
      announcements.items, subjects.items, resources.items, documents.items,
      exams.items, posts.items, groups.items, memberships.items, blocks.items,
      privacy.items, clubs.items, events.items, lostFound.items,
      internships.items, mapLocations.items,
    ],
  )

  const trimmed = query.trim()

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
