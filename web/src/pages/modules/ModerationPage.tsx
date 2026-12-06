import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import { DemoPage } from '../../components/demo/DemoPage'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { createId, formatDate } from '../../features/demo/utils'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { useDemoIdentity } from '../../features/auth/useDemoIdentity'
import type {
  CommunityComment,
  CommunityPost,
  CommunityReport,
  ModerationActionKind,
} from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'

const ACTOR_LABELS: Record<string, string> = {
  'demo-admin': 'Administrateur Démo',
  'demo-teacher': 'Enseignant Démo',
  'demo-student': 'Étudiante Démo',
}

const ACTION_TONES: Record<ModerationActionKind, 'teal' | 'accent' | 'navy' | 'blue' | 'neutral'> = {
  kept: 'teal',
  hidden: 'accent',
  removed: 'accent',
  restored: 'blue',
  pinned: 'navy',
  unpinned: 'neutral',
  // Lot 3 (L3.5): 'warned' added to ModerationActionKind — tone only,
  // the warn action itself is implemented by the L3.5 UI agent.
  warned: 'accent',
}

const ACTION_LABELS_FR: Record<ModerationActionKind, string> = {
  kept: 'Conservé',
  hidden: 'Masqué',
  removed: 'Supprimé',
  restored: 'Restauré',
  pinned: 'Épinglé',
  unpinned: 'Désépinglé',
  warned: 'Averti',
}

const ACTION_LABELS_AR: Record<ModerationActionKind, string> = {
  kept: 'تم الإبقاء',
  hidden: 'تم الإخفاء',
  removed: 'تم الحذف',
  restored: 'تمت الاستعادة',
  pinned: 'تم التثبيت',
  unpinned: 'تم إلغاء التثبيت',
  warned: 'تم التنبيه',
}

function ReportRow({
  report,
  targetPost,
  targetComment,
  onDecide,
}: {
  report: CommunityReport
  targetPost: CommunityPost | undefined
  targetComment: CommunityComment | undefined
  onDecide: (
    report: CommunityReport,
    action: 'kept' | 'hidden' | 'removed',
    reason: string,
  ) => Promise<void>
}) {
  const { language, copy } = useDemoCopy()
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  const target = report.targetType === 'post' ? targetPost : targetComment
  // D14: seeded ownerless content is read-only for everyone, including
  // the demo admin — only "keep" (dismiss the report) is possible.
  const ownerless = target !== undefined && target.authorId == null
  const targetLabel =
    report.targetType === 'post'
      ? targetPost?.title ?? copy.community.deletedComment
      : targetComment?.body ?? copy.community.deletedComment

  const decide = async (action: 'kept' | 'hidden' | 'removed') => {
    if (busy || done) return
    setBusy(true)
    await onDecide(report, action, reason.trim())
    setBusy(false)
    setDone(true)
  }

  if (done) return null

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="accent">
          {report.targetType === 'post'
            ? copy.moderation.targetPost
            : copy.moderation.targetComment}
        </Badge>
        <Badge tone="blue">
          {copy.community.reportReasons[report.reason]}
        </Badge>
        <span className="ms-auto text-xs text-campus-navy/45">
          {formatDate(report.createdAt.slice(0, 10), language)}
        </span>
      </div>
      <p className="mt-3 text-sm font-bold leading-6 text-campus-navy">
        {targetLabel}
      </p>
      {report.detail ? (
        <p className="mt-1 text-sm leading-6 text-campus-navy/70">
          {report.detail}
        </p>
      ) : null}
      <p className="mt-2 text-xs text-campus-navy/45">
        {copy.moderation.reporterHidden}
      </p>
      {ownerless ? (
        <p
          role="note"
          className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold leading-5 text-amber-900"
        >
          {copy.moderation.ownerlessNote}
        </p>
      ) : null}
      <div className="mt-3">
        <FormField
          label={copy.moderation.actionReasonLabel}
          value={reason}
          placeholder={copy.moderation.actionReasonPlaceholder}
          onChange={(event) => setReason(event.target.value)}
        />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" onClick={() => void decide('kept')} disabled={busy}>
          {copy.moderation.keep}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => void decide('hidden')}
          disabled={busy || ownerless}
        >
          {copy.moderation.hide}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => void decide('removed')}
          disabled={busy || ownerless}
          className="text-red-600 hover:bg-red-50"
        >
          {copy.moderation.remove}
        </Button>
      </div>
    </Card>
  )
}

/**
 * Lot 2 — moderation lite (community requirement 5). Admin demo only.
 * The queue lists open reports; every decision is written to the
 * `moderationActions` collection and shown below as a visible audit
 * trail. Nothing here is real enforcement: the guards are demo
 * JavaScript, the data lives in this browser's localStorage, and the
 * real moderation arrives with the Supabase bascule.
 */
export default function ModerationPage() {
  const { language, copy } = useDemoCopy()
  const { isDemoAdmin, sessionProfileId } = useDemoIdentity()
  const reports = useDemoCollection('communityReports')
  const moderation = useDemoCollection('moderationActions')
  const posts = useDemoCollection('communityPosts')
  const comments = useDemoCollection('communityComments')
  const [notice, setNotice] = useState('')

  usePageTitle(copy.moderation.title)

  const openReports = useMemo(
    () =>
      reports.items
        .filter((row) => row.status === 'open')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [reports.items],
  )

  const audit = useMemo(
    () =>
      [...moderation.items].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
      ),
    [moderation.items],
  )

  const handleDecide = async (
    report: CommunityReport,
    action: 'kept' | 'hidden' | 'removed',
    reason: string,
  ) => {
    if (!isDemoAdmin || sessionProfileId === null) return
    const fallbackReason =
      language === 'ar' ? 'قرار إشراف تجريبي' : 'Décision de modération démo'
    const finalReason = reason || fallbackReason
    await reports.update(report.id, { status: 'reviewed' })
    if (action !== 'kept') {
      const status = action === 'hidden' ? 'hidden_pending' : 'removed'
      if (report.targetType === 'post')
        await posts.update(report.targetId, { status })
      else await comments.update(report.targetId, { status })
    }
    await moderation.create({
      id: createId('mod'),
      targetType: report.targetType,
      targetId: report.targetId,
      action,
      actorId: sessionProfileId,
      reason: finalReason,
      createdAt: new Date().toISOString(),
    })
    setNotice(copy.moderation.actionDone)
  }

  const handleRestore = async (
    targetType: 'post' | 'comment',
    targetId: string,
  ) => {
    if (!isDemoAdmin || sessionProfileId === null) return
    if (targetType === 'post') await posts.update(targetId, { status: 'visible' })
    else await comments.update(targetId, { status: 'visible' })
    await moderation.create({
      id: createId('mod'),
      targetType,
      targetId,
      action: 'restored',
      actorId: sessionProfileId,
      reason: language === 'ar' ? 'استعادة بعد المراجعة' : 'Restauration après examen',
      createdAt: new Date().toISOString(),
    })
    setNotice(copy.moderation.actionDone)
  }

  const loading =
    reports.loading || moderation.loading || posts.loading || comments.loading
  const error =
    reports.error || moderation.error || posts.error || comments.error

  if (!isDemoAdmin) {
    return (
      <DemoPage title={copy.moderation.title} description={copy.moderation.description}>
        <DemoEmpty
          title={language === 'ar' ? 'تم رفض الوصول' : 'Accès refusé'}
          description={
            language === 'ar'
              ? 'هذه الصفحة مخصصة لمسؤول العرض التجريبي.'
              : 'Cette page est réservée à l’administrateur démo.'
          }
        />
      </DemoPage>
    )
  }

  return (
    <DemoPage title={copy.moderation.title} description={copy.moderation.description}>
      <p className="mb-5">
        <Link
          to="/modules/community"
          className="text-sm font-semibold text-campus-blue hover:underline"
        >
          ← {copy.community.title}
        </Link>
      </p>
      {notice ? (
        <p
          role="status"
          className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
        >
          {notice}
        </p>
      ) : null}
      {loading ? (
        <DemoLoading />
      ) : error ? (
        <DemoError
          onRetry={() => {
            reports.reload()
            moderation.reload()
            posts.reload()
            comments.reload()
          }}
        />
      ) : (
        <>
          <h2 className="text-lg font-bold text-campus-navy">
            {copy.moderation.queueTitle} ·{' '}
            {copy.moderation.openCount.replace('{count}', String(openReports.length))}
          </h2>
          {openReports.length === 0 ? (
            <p className="mt-2 text-sm text-campus-navy/55">
              {copy.moderation.queueEmpty}
            </p>
          ) : (
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              {openReports.map((report) => (
                <ReportRow
                  key={report.id}
                  report={report}
                  targetPost={posts.items.find((item) => item.id === report.targetId)}
                  targetComment={comments.items.find(
                    (item) => item.id === report.targetId,
                  )}
                  onDecide={handleDecide}
                />
              ))}
            </div>
          )}

          <h2 className="mt-10 text-lg font-bold text-campus-navy">
            {copy.moderation.auditTitle}
          </h2>
          {audit.length === 0 ? (
            <p className="mt-2 text-sm text-campus-navy/55">
              {copy.moderation.auditEmpty}
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {audit.map((entry) => {
                const postTarget =
                  entry.targetType === 'post'
                    ? posts.items.find((item) => item.id === entry.targetId)
                    : undefined
                const commentTarget =
                  entry.targetType === 'comment'
                    ? comments.items.find((item) => item.id === entry.targetId)
                    : undefined
                const targetLabel =
                  postTarget?.title ?? commentTarget?.body ?? entry.targetId
                const labels =
                  language === 'ar' ? ACTION_LABELS_AR : ACTION_LABELS_FR
                const hiddenOrRemoved =
                  entry.action === 'hidden' || entry.action === 'removed'
                // Lot 3: only posts/comments can be restored — a 'user'
                // report target has no content status to restore.
                const restorable =
                  hiddenOrRemoved &&
                  (entry.targetType === 'post' || entry.targetType === 'comment')
                return (
                  <li
                    key={entry.id}
                    className="rounded-2xl border border-campus-navy/10 bg-campus-white p-4"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={ACTION_TONES[entry.action]}>
                        {labels[entry.action]}
                      </Badge>
                      <Badge tone="neutral">
                        {entry.targetType === 'post'
                          ? copy.moderation.targetPost
                          : copy.moderation.targetComment}
                      </Badge>
                      <span className="text-xs text-campus-navy/45">
                        {formatDate(entry.createdAt.slice(0, 10), language)}
                      </span>
                      {restorable ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="ms-auto"
                          onClick={() =>
                            entry.targetType === 'post' ||
                            entry.targetType === 'comment'
                              ? void handleRestore(
                                  entry.targetType,
                                  entry.targetId,
                                )
                              : undefined
                          }
                        >
                          {copy.moderation.restore}
                        </Button>
                      ) : null}
                    </div>
                    <p className="mt-2 truncate text-sm font-bold text-campus-navy">
                      {targetLabel}
                    </p>
                    <p className="mt-1 text-sm leading-6 text-campus-navy/70">
                      {entry.reason} ·{' '}
                      {copy.moderation.byActor.replace(
                        '{actor}',
                        ACTOR_LABELS[entry.actorId] ?? entry.actorId,
                      )}
                    </p>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
    </DemoPage>
  )
}
