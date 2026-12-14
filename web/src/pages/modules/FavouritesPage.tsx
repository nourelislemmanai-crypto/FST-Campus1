import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { DemoFilterSelect, DemoToolbar } from '../../components/demo/DemoToolbar'
import { DemoPage } from '../../components/demo/DemoPage'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { formatDate, pick } from '../../features/demo/utils'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useFavourites } from '../../features/demo/useFavourites'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import {
  isAuthorBlockedForViewer,
  visiblePostsForUser,
} from '../../features/demo/groups'
import { useDemoIdentity } from '../../features/auth/useDemoIdentity'
import type { Favourite, FavouriteItemType } from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'
import { isRealModule } from '../../features/connection/cutover'
import { RealFavourites } from '../../features/connection/RealAcademic'
import { RealPage } from '../../features/connection/RealPage'
import { academicCopy } from '../../features/connection/academicCopy'

interface ResolvedFavourite {
  favourite: Favourite
  title: string
  detail: string
  path: string
}

function DemoFavouritesPage() {
  const { language, copy } = useDemoCopy()
  const { sessionProfileId } = useDemoIdentity()
  const favourites = useFavourites()
  const exams = useDemoCollection('exams')
  const resources = useDemoCollection('resources')
  const documents = useDemoCollection('documents')
  const clubs = useDemoCollection('clubs')
  const events = useDemoCollection('events')
  const posts = useDemoCollection('communityPosts')
  const groups = useDemoCollection('communityGroups')
  const memberships = useDemoCollection('groupMemberships')
  const blocks = useDemoCollection('userBlocks')

  const [search, setSearch] = useState('')
  const [type, setType] = useState<FavouriteItemType | 'all'>('all')
  const [saved, setSaved] = useState(false)

  usePageTitle(copy.favourites.title)

  const resolved: ResolvedFavourite[] = useMemo(() => {
    const findTitle = (favourite: Favourite): ResolvedFavourite | null => {
      switch (favourite.itemType) {
        case 'exam': {
          const item = exams.items.find((entry) => entry.id === favourite.itemId)
          if (!item) return null
          return {
            favourite,
            title: pick(item.title, language),
            detail: `${item.year} · ${copy.exams.sessions[item.session]}`,
            path: '/modules/exams',
          }
        }
        case 'resource': {
          const item = resources.items.find(
            (entry) => entry.id === favourite.itemId,
          )
          if (!item) return null
          return {
            favourite,
            title: pick(item.title, language),
            detail: copy.resources.types[item.type],
            path: '/modules/resources',
          }
        }
        case 'document': {
          const item = documents.items.find(
            (entry) => entry.id === favourite.itemId,
          )
          if (!item) return null
          return {
            favourite,
            title: pick(item.title, language),
            detail: copy.documents.categories[item.category],
            path: '/modules/documents',
          }
        }
        case 'club': {
          const item = clubs.items.find((entry) => entry.id === favourite.itemId)
          if (!item) return null
          return {
            favourite,
            title: pick(item.name, language),
            detail: copy.clubs.categories[item.category],
            path: '/modules/clubs',
          }
        }
        case 'event': {
          const item = events.items.find(
            (entry) => entry.id === favourite.itemId,
          )
          if (!item) return null
          return {
            favourite,
            title: pick(item.title, language),
            detail: formatDate(item.date, language),
            path: '/modules/clubs',
          }
        }
        case 'post': {
          // Lot 3 (L3.1): a favourited post of a restricted group the
          // user is no longer a member of must not keep showing its
          // title — it resolves as unavailable, like a deleted item.
          const item = visiblePostsForUser(
            posts.items,
            groups.items,
            memberships.items,
            sessionProfileId,
          ).find((entry) => entry.id === favourite.itemId)
          if (!item) return null
          // L3.5/L3.6: a hidden post (or a post by an author I
          // blocked) must not keep showing its title here; a removed
          // post resolves as the moderation placeholder.
          if (item.status === 'hidden_pending') return null
          if (
            isAuthorBlockedForViewer(
              blocks.items,
              sessionProfileId,
              item.authorId,
            )
          )
            return null
          return {
            favourite,
            title:
              item.status === 'removed'
                ? copy.community.removedNote
                : item.title,
            detail: copy.community.groups[item.group] ?? item.group,
            // Deep link to the post detail (L3.7 guard applies):
            // for a removed post this opens the placeholder +
            // surviving comments, never a silent feed landing.
            path: `/modules/community?post=${item.id}`,
          }
        }
        default:
          return null
      }
    }

    return favourites.items
      .map(findTitle)
      .filter((entry): entry is ResolvedFavourite => entry !== null)
      .sort((left, right) =>
        right.favourite.createdAt.localeCompare(left.favourite.createdAt),
      )
  }, [
    favourites.items,
    exams.items,
    resources.items,
    documents.items,
    clubs.items,
    events.items,
    posts.items,
    groups.items,
    memberships.items,
    blocks.items,
    sessionProfileId,
    language,
    copy,
  ])

  const missingCount = favourites.items.length - resolved.length

  const query = search.trim().toLowerCase()
  const filtered = resolved.filter((entry) => {
    if (type !== 'all' && entry.favourite.itemType !== type) return false
    if (!query) return true
    return [entry.title, entry.detail]
      .join(' ')
      .toLowerCase()
      .includes(query)
  })

  const loading =
    favourites.loading ||
    exams.loading ||
    resources.loading ||
    documents.loading ||
    clubs.loading ||
    events.loading ||
    posts.loading ||
    groups.loading ||
    blocks.loading ||
    memberships.loading
  const error =
    favourites.error ||
    exams.error ||
    resources.error ||
    documents.error ||
    clubs.error ||
    events.error ||
    posts.error ||
    groups.error ||
    blocks.error ||
    memberships.error
  const reload = () => {
    favourites.reload()
    exams.reload()
    resources.reload()
    documents.reload()
    clubs.reload()
    events.reload()
    posts.reload()
    groups.reload()
    blocks.reload()
    memberships.reload()
  }

  return (
    <DemoPage
      title={copy.favourites.title}
      description={copy.favourites.description}
    >
      <DemoToolbar
        search={search}
        onSearchChange={setSearch}
        placeholder={copy.favourites.searchPlaceholder}
        resultCount={filtered.length}
      >
        <DemoFilterSelect
          label={copy.common.type}
          value={type}
          onChange={(value) => setType(value as FavouriteItemType | 'all')}
          options={[
            { value: 'all', label: `${copy.common.type} — ${copy.common.all}` },
            ...Object.entries(copy.favourites.types).map(
              ([value, label]) => ({ value, label }),
            ),
          ]}
        />
      </DemoToolbar>

      {saved ? (
        <p
          role="status"
          className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
        >
          {copy.common.saved}
        </p>
      ) : null}

      {missingCount > 0 && !loading ? (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="text-xs text-campus-navy/55">
            {copy.favourites.itemMissing} ({missingCount})
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const resolvedIds = new Set(
                resolved.map((entry) => entry.favourite.id),
              )
              void Promise.all(
                favourites.items
                  .filter((item) => !resolvedIds.has(item.id))
                  .map((item) => favourites.removeByItem(item.itemType, item.itemId)),
              ).then(() => setSaved(true))
            }}
          >
            {copy.favourites.cleanMissing}
          </Button>
        </div>
      ) : null}

      <div className="mt-6">
        {loading ? (
          <DemoLoading />
        ) : error ? (
          <DemoError onRetry={reload} />
        ) : filtered.length === 0 ? (
          <DemoEmpty
            title={copy.favourites.emptyTitle}
            description={copy.favourites.emptyText}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((entry) => (
              <Card key={entry.favourite.id} className="flex flex-col p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="accent">
                    {copy.favourites.types[entry.favourite.itemType]}
                  </Badge>
                  <span className="ms-auto text-xs text-campus-navy/45">
                    {formatDate(entry.favourite.createdAt, language)}
                  </span>
                </div>
                <h2 className="mt-3 text-base font-bold leading-snug text-campus-navy">
                  {entry.title}
                </h2>
                <p className="mt-1 flex-1 text-sm text-campus-navy/55">
                  {entry.detail}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-campus-navy/10 pt-3">
                  <Link
                    to={entry.path}
                    className="inline-flex items-center rounded-lg px-3 py-1.5 text-sm font-semibold text-campus-blue hover:bg-campus-blue/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                  >
                    {copy.favourites.open}
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ms-auto text-red-600 hover:bg-red-50"
                    onClick={() => {
                      void favourites.removeByItem(
                        entry.favourite.itemType,
                        entry.favourite.itemId,
                      )
                      setSaved(true)
                    }}
                  >
                    {copy.favourites.remove}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <p className="mt-4 text-xs text-campus-navy/45">
        {copy.favourites.savedHint}
      </p>
    </DemoPage>
  )
}

export default function FavouritesPage() {
  const { language } = useDemoCopy()
  const copy = academicCopy[language]
  // Lot A cut-over: real mode serves Supabase data, never the demo store.
  if (isRealModule('resources')) {
    return (
      <RealPage title={copy.favourites.title} description={copy.favourites.description}>
        <RealFavourites />
      </RealPage>
    )
  }
  return <DemoFavouritesPage />
}
