import { useDemoCollection } from '../../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../../features/demo/useDemoCopy'
import { useLanguage } from '../../../features/i18n'
import { AnnouncementsShell } from '../../../features/announcements/components/AnnouncementsShell'
import { isRealModule } from '../../connection/cutover'
import { connectionCopy } from '../../connection/copy'
import { RealAnnouncements } from '../../connection/RealAnnouncements'
import { RealPage } from '../../connection/RealPage'

/**
 * Teacher announcements (/espace/enseignant/annonces). Read-only,
 * local demo data: campus-wide announcements plus those aimed at
 * teachers. Publishing is a later batch.
 */
function DemoTeacherAnnouncementsPage() {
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

export default function TeacherAnnouncementsPage() {
  const { t } = useLanguage()
  const { language, copy } = useDemoCopy()

  // Cut-over module: real announcements from Supabase (RLS) when
  // configured; the labelled demo list only in explicit Demo Mode.
  if (isRealModule('announcements')) {
    return (
      <RealPage
        title={copy.announcements.teacherTitle}
        description={connectionCopy[language].announcements.teacherDescription}
        backTo="/espace/enseignant"
        backLabel={t.auth.dashboard.teacherTitle}
      >
        <RealAnnouncements variant="teacher" />
      </RealPage>
    )
  }

  return <DemoTeacherAnnouncementsPage />
}
