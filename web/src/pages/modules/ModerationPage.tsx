import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import { DemoPage } from '../../components/demo/DemoPage'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import {
  DemoFilterSelect,
  DemoToolbar,
} from '../../components/demo/DemoToolbar'
import { adminCopy } from '../../features/demo/adminCopy'
import { useAdminPermissions } from '../../features/demo/permissions'
import { createId, formatDate, formatDateTime } from '../../features/demo/utils'
import { PersonRoleBadge } from '../../components/demo/messagingUi'
import { decideMessageReport } from '../../features/demo/messagingService'
import { lookupDemoProfile } from '../../features/demo/groups'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { notifyLocal } from '../../features/demo/notifications'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { useDemoIdentity } from '../../features/auth/useDemoIdentity'
import type {
  CommunityComment,
  CommunityPost,
  CommunityReport,
  ModerationActionKind,
} from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'
import { isRealModule } from '../../features/connection/cutover'
import { communityCopy } from '../../features/connection/communityCopy'
import { RealModeration } from '../../features/connection/RealCommunity'
import { RealPage } from '../../features/connection/RealPage'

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
  // Lot 3 (L3.5): 'warned' — warn the author/user, traced, no
  // content status change.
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

type DecisionAction = 'kept' | 'hidden' | 'removed' | 'warned'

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
    action: DecisionAction,
    reason: string,
  ) => Promise<boolean>
}) {
  const { language, copy } = useDemoCopy()
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  const isUserTarget = report.targetType === 'user'
  const isMessageTarget = report.targetType === 'message'
  // L4.7: a message report shows ONLY its stored snapshot — this
  // page never loads conversations or messages, so the thread,
  // the other messages and the participant list are unreachable
  // here, admin included.
  const snapshot = isMessageTarget ? report.messageSnapshot : undefined
  const target =
    report.targetType === 'post'
      ? targetPost
      : report.targetType === 'comment'
        ? targetComment
        : undefined
  // D14: seeded ownerless content is read-only for everyone, including
  // the demo admin — only "keep" (dismiss the report) is possible.
  // A 'user' target has no content and no ownerless state.
  const ownerless = isMessageTarget
    ? snapshot === undefined || snapshot.authorId == null
    : target !== undefined && target.authorId == null
  const targetLabel =
    report.targetType === 'post'
      ? targetPost?.title ?? copy.community.deletedComment
      : report.targetType === 'comment'
        ? targetComment?.body ?? copy.community.deletedComment
        : isMessageTarget
          ? (snapshot?.body ?? copy.community.deletedComment)
          : (lookupDemoProfile(report.targetId)?.name ??
            copy.moderation.targetUser)

  const decide = async (action: DecisionAction) => {
    if (busy || done) return
    // L3.5: the decision reason is mandatory for hide / remove /
    // warn (it is what the audit trail and, from L3.7, the local
    // notification to the parties will carry). "Keep" may omit it.
    if (action !== 'kept' && !reason.trim()) {
      setReasonError(copy.moderation.reasonRequired)
      return
    }
    setReasonError('')
    setBusy(true)
    const decided = await onDecide(report, action, reason.trim())
    setBusy(false)
    // A refused decision (e.g. message already deleted by its
    // author) keeps the row open so the admin can still close it
    // with "keep".
    if (decided) setDone(true)
  }

  if (done) return null

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="accent">
          {report.targetType === 'post'
            ? copy.moderation.targetPost
            : report.targetType === 'comment'
              ? copy.moderation.targetComment
              : isMessageTarget
                ? copy.moderation.targetMessage
                : copy.moderation.targetUser}
        </Badge>
        {isMessageTarget && snapshot ? (
          <Badge tone="neutral">
            {snapshot.conversationType === 'group'
              ? copy.messages.groupType
              : copy.messages.privateType}
          </Badge>
        ) : null}
        <Badge tone="blue">
          {copy.community.reportReasons[report.reason]}
        </Badge>
        <span className="ms-auto text-xs text-campus-navy/45">
          {formatDate(report.createdAt.slice(0, 10), language)}
        </span>
      </div>
      <p className="mt-3 whitespace-pre-wrap break-words text-sm font-bold leading-6 text-campus-navy">
        {targetLabel}
      </p>
      {isMessageTarget && snapshot ? (
        <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs leading-5 text-campus-navy/60">
          <span className="font-semibold">{snapshot.authorName}</span>
          <PersonRoleBadge userId={snapshot.authorId} />
          <span>
            · {formatDateTime(snapshot.messageCreatedAt, language)}
          </span>
        </p>
      ) : null}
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
      {isUserTarget ? (
        <p
          role="note"
          className="mt-3 rounded-xl border border-campus-blue/20 bg-campus-blue/5 px-4 py-2.5 text-xs font-semibold leading-5 text-campus-navy/70"
        >
          {copy.moderation.userTargetNote}
        </p>
      ) : null}
      {isMessageTarget ? (
        <p
          role="note"
          className="mt-3 rounded-xl border border-campus-blue/20 bg-campus-blue/5 px-4 py-2.5 text-xs font-semibold leading-5 text-campus-navy/70"
        >
          {copy.moderation.messageSnapshotNote}{' '}
          {copy.moderation.messageRemoveNote}
        </p>
      ) : null}
      <div className="mt-3">
        <FormField
          label={copy.moderation.actionReasonLabel}
          value={reason}
          placeholder={copy.moderation.actionReasonPlaceholder}
          onChange={(event) => {
            setReason(event.target.value)
            setReasonError('')
          }}
        />
        {reasonError ? (
          <p role="alert" className="mt-2 text-sm font-medium text-red-600">
            {reasonError}
          </p>
        ) : null}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" onClick={() => void decide('kept')} disabled={busy}>
          {copy.moderation.keep}
        </Button>
        {!isUserTarget && !isMessageTarget ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => void decide('hidden')}
            disabled={busy || ownerless}
          >
            {copy.moderation.hide}
          </Button>
        ) : null}
        {!isUserTarget ? (
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void decide('removed')}
              disabled={busy || ownerless}
              className="text-red-600 hover:bg-red-50"
            >
              {copy.moderation.remove}
            </Button>
          </>
        ) : null}
        {!isMessageTarget ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => void decide('warned')}
            disabled={busy || ownerless}
          >
            {isUserTarget ? copy.moderation.warnUser : copy.moderation.warn}
          </Button>
        ) : null}
      </div>
    </Card>
  )
}

/**
 * Lot 2 — moderation lite (community requirement 5), completed by
 * Lot 3 (L3.5): post / comment / USER reports, actions keep / hide /
 * remove / warn, mandatory reason for hide/remove/warn, every
 * decision traced in `moderationActions` and shown below as a
 * visible audit trail. Admin demo only (route guarded in App.tsx
 * by RoleRoute admin + the isDemoAdmin check below).
 *
 * Rules that never move:
 * - D14/Q6: seeded ownerless content (authorId null) is read-only
 *   for everyone, admin included — only "keep" is offered on it.
 * - A 'user' target can only be kept or warned: hiding/removing an
 *   account has no meaning in the demo (documented in the UI).
 * - The reporter is never revealed to the author; the audit trail
 *   is admin-only. Lot 4 (L4.7): a reported private message shows
 *   ONLY its stored snapshot (text, author + role, timestamp,
 *   conversation kind) — this page never loads conversations or
 *   messages, so the thread stays unreachable for a non-participant
 *   admin. Message decisions are keep / remove only (soft delete
 *   with a moderation placeholder, traced, no restore), via the
 *   transactional `decideMessageReport` service.
 * Nothing here is real enforcement: the guards are demo JavaScript,
 * the data lives in this browser's localStorage, and the real
 * moderation arrives with the Supabase bascule.
 */
function DemoModerationPage() {
  const { language, copy } = useDemoCopy()
  const { isDemoAdmin, canModerate, sessionProfileId } = useDemoIdentity()
  const admin = adminCopy(language)
  const permissions = useAdminPermissions()
  const canViewAudit =
    permissions.ready && permissions.has('view_audit_logs')
  const [queueSearch, setQueueSearch] = useState('')
  const [queueTarget, setQueueTarget] = useState('all')
  const [queueReason, setQueueReason] = useState('all')
  const [auditSearch, setAuditSearch] = useState('')
  const [auditAction, setAuditAction] = useState('all')
  const reports = useDemoCollection('communityReports')
  const moderation = useDemoCollection('moderationActions')
  const posts = useDemoCollection('communityPosts')
  const comments = useDemoCollection('communityComments')
  const blocks = useDemoCollection('userBlocks')
  const preferences = useDemoCollection('notificationPreferences')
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

  // Lot 8: queue filters/search. Search covers the reported content
  // label, the report detail and the reason — never the reporter
  // (anonymity: reporterId is not searchable here).
  const filteredReports = useMemo(() => {
    const query = queueSearch.trim().toLowerCase()
    return openReports.filter((report) => {
      if (queueTarget !== 'all' && report.targetType !== queueTarget)
        return false
      if (queueReason !== 'all' && report.reason !== queueReason)
        return false
      if (!query) return true
      const targetText =
        report.targetType === 'post'
          ? (posts.items.find((item) => item.id === report.targetId)
              ?.title ?? '')
          : report.targetType === 'comment'
            ? (comments.items.find((item) => item.id === report.targetId)
                ?.body ?? '')
            : report.targetType === 'message'
              ? (report.messageSnapshot?.body ?? '')
              : (lookupDemoProfile(report.targetId)?.name ?? '')
      return [targetText, report.detail ?? '', copy.community.reportReasons[report.reason]]
        .join(' ')
        .toLowerCase()
        .includes(query)
    })
  }, [openReports, queueSearch, queueTarget, queueReason, posts.items, comments.items, copy])

  const filteredAudit = useMemo(() => {
    const query = auditSearch.trim().toLowerCase()
    const labels = language === 'ar' ? ACTION_LABELS_AR : ACTION_LABELS_FR
    return audit.filter((entry) => {
      if (auditAction !== 'all' && entry.action !== auditAction) return false
      if (!query) return true
      const targetText =
        entry.targetType === 'post'
          ? (posts.items.find((item) => item.id === entry.targetId)?.title ?? '')
          : entry.targetType === 'comment'
            ? (comments.items.find((item) => item.id === entry.targetId)?.body ?? '')
            : entry.targetType === 'user'
              ? (lookupDemoProfile(entry.targetId)?.name ?? '')
              : ''
      return [
        labels[entry.action],
        entry.reason,
        ACTOR_LABELS[entry.actorId] ?? entry.actorId,
        targetText,
      ]
        .join(' ')
        .toLowerCase()
        .includes(query)
    })
  }, [audit, auditSearch, auditAction, language, posts.items, comments.items])

  const handleDecide = async (
    report: CommunityReport,
    action: DecisionAction,
    reason: string,
  ): Promise<boolean> => {
    if (!isDemoAdmin || !canModerate || sessionProfileId === null) return false
    // Defence in depth (the row UI already enforces both): a reason
    // is mandatory for hide/remove/warn, and a 'user' target can
    // only be kept or warned.
    if (action !== 'kept' && !reason.trim()) return false
    if (
      report.targetType === 'user' &&
      action !== 'kept' &&
      action !== 'warned'
    )
      return false
    // L4.7: a reported message is decided transactionally by the
    // messaging service (keep / remove only) — never routed to
    // the post/comment/user handling below.
    if (report.targetType === 'message') {
      if (action !== 'kept' && action !== 'removed') return false
      const result = await decideMessageReport(
        sessionProfileId,
        report.id,
        action,
        reason,
        {
          authorTitle: copy.notifications.producer.moderationAuthorTitle,
          authorBody: copy.notifications.producer.moderationAuthorBody,
          decisions: {
            kept: copy.notifications.producer.moderationDecisions.kept,
            removed:
              copy.notifications.producer.moderationDecisions.removed,
          },
          reporterTitle: copy.notifications.producer.moderationReporterTitle,
          reporterBody: copy.notifications.producer.moderationReporterBody,
          fallbackReason:
            language === 'ar'
              ? 'قرار إشراف تجريبي'
              : 'Décision de modération démo',
        },
      )
      if (!result.ok) {
        setNotice(
          result.reason === 'already-deleted'
            ? copy.moderation.messageAlreadyDeleted
            : copy.moderation.messageDecisionRefused,
        )
        return false
      }
      setNotice(copy.moderation.actionDone)
      return true
    }
    const fallbackReason =
      language === 'ar' ? 'قرار إشراف تجريبي' : 'Décision de modération démo'
    const finalReason = reason.trim() || fallbackReason
    await reports.update(report.id, { status: 'reviewed' })
    // Only hide/remove change a content status. 'kept' and 'warned'
    // leave the content untouched ('warned' is a traced warning to
    // the author/user, nothing else). A 'user' target NEVER routes
    // to posts/comments updates.
    if (action === 'hidden' || action === 'removed') {
      const status = action === 'hidden' ? 'hidden_pending' : 'removed'
      if (report.targetType === 'post')
        await posts.update(report.targetId, { status })
      else if (report.targetType === 'comment')
        await comments.update(report.targetId, { status })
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
    // L3.7 local notifications to the parties, written HERE and only
    // here. Author: the decision + its reason (the reason is shown
    // to the author — it is the reason for the decision on THEIR
    // content), with a deep link to the content (or their profile
    // for a 'user' target). The reporter is NEVER named or hinted at
    // in the author's notification. Seeded ownerless content has no
    // authorId, so nobody is notified for it (D14). Reporter: only
    // that their report was reviewed, generic wording, link to
    // Community — nothing about the author or the decision that is
    // not already public. `notifyLocal` drops self-notifications,
    // cross-block notifications (both directions) and disabled
    // preferences. If author and reporter were the same person, only
    // the author notification is sent (no duplicate).
    const authorId =
      report.targetType === 'user'
        ? report.targetId
        : report.targetType === 'post'
          ? posts.items.find((item) => item.id === report.targetId)
              ?.authorId
          : report.targetType === 'comment'
            ? comments.items.find((item) => item.id === report.targetId)
                ?.authorId
            : undefined
    await notifyLocal({
      userId: authorId,
      type: 'moderation',
      title: copy.notifications.producer.moderationAuthorTitle,
      body: copy.notifications.producer.moderationAuthorBody
        .replace(
          '{decision}',
          copy.notifications.producer.moderationDecisions[action],
        )
        .replace('{reason}', finalReason),
      targetType:
        report.targetType === 'user'
          ? 'profile'
          : report.targetType === 'post'
            ? 'post'
            : report.targetType === 'comment'
              ? 'comment'
              : 'community',
      targetId: report.targetId,
      actorId: sessionProfileId,
      blocks: blocks.items,
      // Already-loaded preferences: no extra store read in the
      // decision chain, so the reporter notification (written
      // last) is not delayed further (BUG-L3-02 hardening).
      preferences: preferences.loading || preferences.error ? undefined : preferences.items,
    })
    if (report.reporterId !== authorId) {
      await notifyLocal({
        userId: report.reporterId,
        type: 'moderation',
        title: copy.notifications.producer.moderationReporterTitle,
        body: copy.notifications.producer.moderationReporterBody,
        targetType: 'community',
        actorId: sessionProfileId,
        blocks: blocks.items,
        preferences: preferences.loading || preferences.error ? undefined : preferences.items,
      })
    }
    setNotice(copy.moderation.actionDone)
    return true
  }

  const handleRestore = async (
    targetType: 'post' | 'comment',
    targetId: string,
  ) => {
    if (!isDemoAdmin || !canModerate || sessionProfileId === null) return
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
    reports.loading ||
    moderation.loading ||
    posts.loading ||
    comments.loading ||
    blocks.loading
  const error =
    reports.error ||
    moderation.error ||
    posts.error ||
    comments.error ||
    blocks.error

  if (!isDemoAdmin || !canModerate) {
    return (
      <DemoPage title={copy.moderation.title} description={copy.moderation.description}>
        <DemoEmpty
          title={language === 'ar' ? 'تم رفض الوصول' : 'Accès refusé'}
          description={
            isDemoAdmin
              ? admin.moderationDeniedPermission
              : language === 'ar'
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
            blocks.reload()
          }}
        />
      ) : (
        <>
          <h2 className="text-lg font-bold text-campus-navy">
            {copy.moderation.queueTitle} ·{' '}
            {copy.moderation.openCount.replace('{count}', String(openReports.length))}
          </h2>
          <div className="mt-4">
            <DemoToolbar
              search={queueSearch}
              onSearchChange={setQueueSearch}
              placeholder={admin.queueSearchPlaceholder}
              resultCount={filteredReports.length}
            >
              <DemoFilterSelect
                label={admin.queueFilterTarget}
                value={queueTarget}
                onChange={setQueueTarget}
                options={[
                  { value: 'all', label: `${admin.queueFilterTarget} — ${copy.common.all}` },
                  { value: 'post', label: copy.moderation.targetPost },
                  { value: 'comment', label: copy.moderation.targetComment },
                  { value: 'message', label: copy.moderation.targetMessage },
                  { value: 'user', label: copy.moderation.targetUser },
                ]}
              />
              <DemoFilterSelect
                label={admin.queueFilterReason}
                value={queueReason}
                onChange={setQueueReason}
                options={[
                  { value: 'all', label: `${admin.queueFilterReason} — ${copy.common.all}` },
                  ...Object.entries(copy.community.reportReasons).map(
                    ([value, label]) => ({ value, label }),
                  ),
                ]}
              />
            </DemoToolbar>
          </div>
          {openReports.length === 0 ? (
            <p className="mt-2 text-sm text-campus-navy/55">
              {copy.moderation.queueEmpty}
            </p>
          ) : filteredReports.length === 0 ? (
            <p className="mt-2 text-sm text-campus-navy/55">
              {admin.queueNoMatch}
            </p>
          ) : (
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              {filteredReports.map((report) => (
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
          {!canViewAudit ? (
            <p
              role="note"
              className="mt-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900"
            >
              {admin.auditDenied}
            </p>
          ) : audit.length === 0 ? (
            <p className="mt-2 text-sm text-campus-navy/55">
              {copy.moderation.auditEmpty}
            </p>
          ) : (
            <>
            <div className="mt-4">
              <DemoToolbar
                search={auditSearch}
                onSearchChange={setAuditSearch}
                placeholder={admin.auditSearchModerationPlaceholder}
                resultCount={filteredAudit.length}
              >
                <DemoFilterSelect
                  label={copy.moderation.auditTitle}
                  value={auditAction}
                  onChange={setAuditAction}
                  options={[
                    {
                      value: 'all',
                      label: `${copy.moderation.auditTitle} — ${copy.common.all}`,
                    },
                    ...Object.entries(
                      language === 'ar' ? ACTION_LABELS_AR : ACTION_LABELS_FR,
                    ).map(([value, label]) => ({ value, label })),
                  ]}
                />
              </DemoToolbar>
            </div>
            {filteredAudit.length === 0 ? (
              <p className="mt-2 text-sm text-campus-navy/55">
                {admin.auditEmpty}
              </p>
            ) : (
            <ul className="mt-4 space-y-3">
              {filteredAudit.map((entry) => {
                const postTarget =
                  entry.targetType === 'post'
                    ? posts.items.find((item) => item.id === entry.targetId)
                    : undefined
                const commentTarget =
                  entry.targetType === 'comment'
                    ? comments.items.find((item) => item.id === entry.targetId)
                    : undefined
                const targetLabel =
                  postTarget?.title ??
                  commentTarget?.body ??
                  (entry.targetType === 'user'
                    ? (lookupDemoProfile(entry.targetId)?.name ??
                      copy.moderation.targetUser)
                    : entry.targetType === 'message'
                      ? copy.moderation.targetMessage
                      : entry.targetId)
                const labels =
                  language === 'ar' ? ACTION_LABELS_AR : ACTION_LABELS_FR
                const hiddenOrRemoved =
                  entry.action === 'hidden' || entry.action === 'removed'
                // Lot 3: only posts/comments can be restored — a 'user'
                // report target has no content status to restore.
                // Lot 8: restore is only offered while the content is
                // actually hidden/removed — not again after a restore
                // (no dead/repeat action in the audit trail).
                const currentStatus =
                  postTarget?.status ?? commentTarget?.status ?? 'visible'
                const restorable =
                  hiddenOrRemoved &&
                  currentStatus !== 'visible' &&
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
                          : entry.targetType === 'comment'
                            ? copy.moderation.targetComment
                            : entry.targetType === 'message'
                              ? copy.moderation.targetMessage
                              : copy.moderation.targetUser}
                      </Badge>
                      <span className="text-xs text-campus-navy/45">
                        {formatDateTime(entry.createdAt, language)}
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
        </>
      )}
    </DemoPage>
  )
}

export default function ModerationPage() {
  const { language } = useDemoCopy()
  const copy = communityCopy[language]
  // Lot D cut-over: real mode serves the Supabase moderation queue
  // and audit journal (SQL 14), reporter identity never displayed.
  if (isRealModule('community')) {
    return (
      <RealPage
        title={copy.moderationTitle}
        description={copy.moderationDescription}
        backTo="/modules/community"
        backLabel={copy.backToCommunity}
      >
        <RealModeration />
      </RealPage>
    )
  }
  return <DemoModerationPage />
}
