import { Link } from 'react-router-dom'
import { buttonStyles } from '../../../components/ui/buttonStyles'
import { useDemoCollection } from '../../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../../features/demo/useDemoCopy'
import { useLanguage } from '../../../features/i18n'
import { AnnouncementsShell } from '../../../features/announcements/components/AnnouncementsShell'

/**
 * Admin announcements (/espace/administration/annonces). Read-only,
 * local demo data: every announcement. Management still happens in
 * the demo module (/modules/announcements); the Supabase-backed
 * publishing flow is a later batch.
 */
export default function AdminAnnouncementsPage() {
  const { t } = useLanguage()
  const { copy } = useDemoCopy()
  const collection = useDemoCollection('announcements')

  return (
    <AnnouncementsShell
      title={copy.announcements.adminTitle}
      description={copy.announcements.adminDescription}
      backTo="/espace/administration"
      backLabel={t.auth.dashboard.adminTitle}
      items={collection.items}
      loading={collection.loading}
      error={collection.error}
      onRetry={collection.reload}
      showAudienceFilter
      actions={
        <Link
          to="/modules/announcements"
          className={buttonStyles({ variant: 'outline' })}
        >
          {copy.announcements.manageInDemo}
        </Link>
      }
    />
  )
}
