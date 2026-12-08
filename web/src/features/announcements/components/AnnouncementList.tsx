import { useMemo, useState } from 'react'
import { Badge } from '../../../components/ui/Badge'
import { Card } from '../../../components/ui/Card'
import { DemoToolbar, DemoFilterSelect } from '../../../components/demo/DemoToolbar'
import { DemoEmpty, DemoError, DemoLoading } from '../../../components/demo/States'
import { formatDate, pick } from '../../demo/utils'
import { useDemoCopy } from '../../demo/useDemoCopy'
import { adminCopy } from '../../demo/adminCopy'
import type {
  Announcement,
  AnnouncementCategory,
  Audience,
} from '../../demo/types'

type CategoryFilter = AnnouncementCategory | 'all'
type AudienceFilter = Audience | 'all'

interface AnnouncementListProps {
  items: Announcement[]
  loading: boolean
  error: boolean
  onRetry: () => void
  showAudienceFilter: boolean
}

/**
 * Read-only announcements list shared by the public, teacher and admin
 * pages. Search + category/audience filters, loading/empty/error states.
 * No editing here: management lives in the demo module
 * (/modules/announcements) until the Supabase-backed publishing flow
 * is built.
 */
export function AnnouncementList({
  items,
  loading,
  error,
  onRetry,
  showAudienceFilter,
}: AnnouncementListProps) {
  const { language, copy } = useDemoCopy()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<CategoryFilter>('all')
  const [audience, setAudience] = useState<AudienceFilter>('all')

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()

    return items
      .filter((item) => {
        if (category !== 'all' && item.category !== category) return false
        if (audience !== 'all' && item.audience !== audience) return false
        if (!query) return true
        return [item.title.fr, item.title.ar, item.body.fr, item.body.ar, item.author]
          .join(' ')
          .toLowerCase()
          .includes(query)
      })
      .sort((left, right) => {
        if (left.pinned !== right.pinned) return left.pinned ? -1 : 1
        return right.publishedAt.localeCompare(left.publishedAt)
      })
  }, [items, search, category, audience])

  const categoryOptions = [
    { value: 'all', label: `${copy.common.category} — ${copy.common.all}` },
    ...Object.entries(copy.announcements.categories).map(([value, label]) => ({
      value,
      label,
    })),
  ]

  const audienceOptions = [
    { value: 'all', label: `${copy.announcements.fields.audience} — ${copy.common.all}` },
    // `audiences` already contains `all` — filter it out so the key
    // `all` appears only once (QA-CON-01/02: duplicate React key).
    ...Object.entries(copy.announcements.audiences)
      .filter(([value]) => value !== 'all')
      .map(([value, label]) => ({
        value,
        label,
      })),
  ]

  return (
    <div>
      <DemoToolbar
        search={search}
        onSearchChange={setSearch}
        placeholder={copy.announcements.searchPlaceholder}
        resultCount={filtered.length}
      >
        <DemoFilterSelect
          label={copy.announcements.fields.category}
          value={category}
          onChange={(value) => setCategory(value as CategoryFilter)}
          options={categoryOptions}
        />
        {showAudienceFilter ? (
          <DemoFilterSelect
            label={copy.announcements.fields.audience}
            value={audience}
            onChange={(value) => setAudience(value as AudienceFilter)}
            options={audienceOptions}
          />
        ) : null}
      </DemoToolbar>

      <div className="mt-6">
        {loading ? (
          <DemoLoading />
        ) : error ? (
          <DemoError onRetry={onRetry} />
        ) : filtered.length === 0 ? (
          <DemoEmpty
            title={copy.announcements.emptyTitle}
            description={copy.announcements.emptyText}
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {filtered.map((item) => (
              <Card key={item.id} className="flex flex-col p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={item.pinned ? 'accent' : 'blue'}>
                    {copy.announcements.categories[item.category]}
                  </Badge>
                  <Badge tone="neutral">
                    {copy.announcements.audiences[item.audience]}
                  </Badge>
                  {item.pinned ? (
                    <Badge tone="teal">★ {copy.announcements.fields.pinned}</Badge>
                  ) : null}
                  {/* Lot 8: drafts only ever reach the admin list
                      (public/teacher pages filter them out). */}
                  {(item.status ?? 'published') === 'draft' ? (
                    <Badge tone="accent">
                      {adminCopy(language).announcementDraft}
                    </Badge>
                  ) : null}
                  <span className="ms-auto text-xs text-campus-navy/45">
                    {formatDate(item.publishedAt, language)}
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-bold leading-snug tracking-tight text-campus-navy rtl:tracking-normal">
                  {pick(item.title, language)}
                </h2>
                <p className="mt-2 flex-1 text-sm leading-7 text-campus-navy/65">
                  {pick(item.body, language)}
                </p>
                <p className="mt-4 border-t border-campus-navy/10 pt-3 text-xs text-campus-navy/45">
                  {item.author}
                </p>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
