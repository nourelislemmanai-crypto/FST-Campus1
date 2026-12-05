import { useDemoCollection } from '../../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../../features/demo/useDemoCopy'
import { useLanguage } from '../../../features/i18n'
import { AnnouncementsShell } from '../../../features/announcements/components/AnnouncementsShell'

/**
 * Public announcements (/annonces). Read-only, local demo data:
 * only campus-wide announcements (audience "all") are shown here.
 */
export default function PublicAnnouncementsPage() {
  const { t } = useLanguage()
  const { copy } = useDemoCopy()
  const collection = useDemoCollection('announcements')

  const items = collection.items.filter((item) => item.audience === 'all')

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
    />
  )
}
