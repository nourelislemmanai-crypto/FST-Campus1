import { useDemoCollection } from '../../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../../features/demo/useDemoCopy'
import { useLanguage } from '../../../features/i18n'
import { AnnouncementsShell } from '../../../features/announcements/components/AnnouncementsShell'

/**
 * Teacher announcements (/espace/enseignant/annonces). Read-only,
 * local demo data: campus-wide announcements plus those aimed at
 * teachers. Publishing is a later batch.
 */
export default function TeacherAnnouncementsPage() {
  const { t } = useLanguage()
  const { copy } = useDemoCopy()
  const collection = useDemoCollection('announcements')

  const items = collection.items.filter(
    (item) =>
      (item.audience === 'all' || item.audience === 'teacher') &&
      (item.status ?? 'published') === 'published',
  )

  return (
    <AnnouncementsShell
      title={copy.announcements.teacherTitle}
      description={copy.announcements.teacherDescription}
      backTo="/espace/enseignant"
      backLabel={t.auth.dashboard.teacherTitle}
      items={items}
      loading={collection.loading}
      error={collection.error}
      onRetry={collection.reload}
      showAudienceFilter
    />
  )
}
