import { useDemoCollection } from '../../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../../features/demo/useDemoCopy'
import { OFFICIAL_URLS } from '../../../features/demo/officialLinks'
import { useLanguage } from '../../../features/i18n'
import { AnnouncementsShell } from '../../../features/announcements/components/AnnouncementsShell'
import {
  OfficialLink,
  OfficialSectionHeading,
} from '../../../components/demo/OfficialLinks'
import { Card } from '../../../components/ui/Card'
import { isRealModule } from '../../connection/cutover'
import { connectionCopy } from '../../connection/copy'
import { RealAnnouncements } from '../../connection/RealAnnouncements'
import { RealPage } from '../../connection/RealPage'

/**
 * Public announcements (/annonces). Read-only, local demo data:
 * only campus-wide announcements (audience "all") are shown here.
 * The "Sources officielles" section below links to the real official
 * news pages — no old news items are imported, and the demo
 * announcements stay labelled demo.
 */
function DemoPublicAnnouncementsPage() {
  const { t } = useLanguage()

  const { copy } = useDemoCopy()
  const collection = useDemoCollection('announcements')

  const items = collection.items.filter(
    (item) =>
      item.audience === 'all' && (item.status ?? 'published') === 'published',
  )

  return (
    <AnnouncementsShell
      title={copy.announcements.publicTitle}
      description={copy.announcements.publicDescription}
      backTo="/"
      backLabel={t.nav.home}
      items={items}
      loading={collection.loading}
      error={collection.error}
      onRetry={collection.reload}
      showAudienceFilter={false}
      officialSources={
        <section aria-labelledby="official-sources-heading">
          <OfficialSectionHeading
            id="official-sources-heading"
            title={copy.announcements.officialSourcesTitle}
            note={copy.announcements.officialSourcesNote}
          />
          <Card className="mt-4 p-5">
            <ul className="space-y-2.5">
              <OfficialLink
                url={OFFICIAL_URLS.news}
                label={copy.official.links.news}
                source={copy.official.sourceUnivK}
              />
              <OfficialLink
                url={OFFICIAL_URLS.events}
                label={copy.official.links.events}
                source={copy.official.sourceUnivK}
              />
              <OfficialLink
                url={OFFICIAL_URLS.officialSite}
                label={copy.official.links.officialSite}
                source={copy.official.sourceOfficialSite}
              />
            </ul>
          </Card>
        </section>
      }
    />
  )
}

export default function PublicAnnouncementsPage() {
  const { t } = useLanguage()
  const { language, copy } = useDemoCopy()

  // Cut-over module: real announcements from Supabase (RLS) when
  // configured; the labelled demo list only in explicit Demo Mode.
  if (isRealModule('announcements')) {
    return (
      <RealPage
        title={copy.announcements.publicTitle}
        description={connectionCopy[language].announcements.publicDescription}
        backTo="/"
        backLabel={t.nav.home}
      >
        <RealAnnouncements variant="public" />
      </RealPage>
    )
  }

  return <DemoPublicAnnouncementsPage />
}
