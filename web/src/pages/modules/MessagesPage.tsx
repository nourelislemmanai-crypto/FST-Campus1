import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { DemoToolbar } from '../../components/demo/DemoToolbar'
import { DemoPage } from '../../components/demo/DemoPage'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { cn } from '../../utils/cn'
import { createId, formatDate } from '../../features/demo/utils'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { useDemoIdentity } from '../../features/auth/useDemoIdentity'
import {
  conversationHasBlockedParticipant,
  conversationIncludesName,
  lookupDemoProfile,
} from '../../features/demo/groups'
import type { Conversation } from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'

export default function MessagesPage() {
  const { language, copy } = useDemoCopy()
  const { displayName, sessionProfileId, isLoggedIn, isOwnAuthorId } =
    useDemoIdentity()
  const conversations = useDemoCollection('conversations')
  const messages = useDemoCollection('messages')
  const blocks = useDemoCollection('userBlocks')

  // D6/D15/D17 — messages are signed with the session identity, never
  // with a hardcoded name, and sending requires a session (§6
  // decision 7). Visitors read the demo threads read-only. Seeded
  // messages have authorId null (ownerless): they always render their
  // stored author name, never "Vous".
  const canSend = isLoggedIn && displayName !== null
  // demoTranslations.ts is outside this fix's scope, so these two
  // honest notes are inline FR/AR copy.
  const notDeliveredNote =
    language === 'ar'
      ? 'محادثات تجريبية — لا يتم إرسال أي رسالة أو تسليمها فعليًا إلى أي شخص.'
      : 'Conversations de démonstration — aucun message n’est réellement envoyé ou livré à qui que ce soit.'
  const loginToSendNote =
    language === 'ar'
      ? 'القراءة مفتوحة للجميع، لكن إرسال رسالة يتطلب تسجيل الدخول.'
      : 'La lecture est libre, mais envoyer un message nécessite une session connectée.'
  const loginLabel = language === 'ar' ? 'تسجيل الدخول' : 'Se connecter'

  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [searchParams] = useSearchParams()

  // L3.4 — deep link from a profile (« Message ») :
  // /modules/messages?conversation=<id> preselects that conversation,
  // only when it exists AND the session participates in it
  // (participants are display names; the demo persona name is the
  // reference, never an email). Derived during render; an explicit
  // click (`selectedId`) always wins. Otherwise the previous
  // behaviour is unchanged (first conversation of the list).
  const preselectedId = (() => {
    const wantedId = searchParams.get('conversation')
    if (!wantedId) return null
    const wanted = conversations.items.find((item) => item.id === wantedId)
    const viewerName =
      sessionProfileId !== null
        ? (lookupDemoProfile(sessionProfileId)?.name ?? null)
        : null
    return wanted &&
      viewerName !== null &&
      conversationIncludesName(wanted, viewerName)
      ? wanted.id
      : null
  })()
  const [draft, setDraft] = useState('')
  const [formError, setFormError] = useState('')
  const [saved, setSaved] = useState(false)

  usePageTitle(copy.messages.title)

  const query = search.trim().toLowerCase()
  const filteredConversations = useMemo(
    () =>
      conversations.items.filter((item) => {
        if (!query) return true
        return [item.title, ...item.participants]
          .join(' ')
          .toLowerCase()
          .includes(query)
      }),
    [conversations.items, query],
  )

  const selected: Conversation | null =
    conversations.items.find((item) => item.id === selectedId) ??
    conversations.items.find((item) => item.id === preselectedId) ??
    filteredConversations[0] ??
    null

  const thread = useMemo(
    () =>
      messages.items
        .filter((item) => item.conversationId === selected?.id)
        .sort((left, right) => left.createdAt.localeCompare(right.createdAt)),
    [messages.items, selected?.id],
  )

  const unreadByConversation = useMemo(() => {
    const counts = new Map<string, number>()
    for (const message of messages.items) {
      // Lot 4 : un message que je viens d'envoyer n'est pas « non lu »
      // pour moi (compteur par utilisateur complet à la sous-étape UI).
      if (!message.read && message.authorId !== sessionProfileId) {
        counts.set(
          message.conversationId,
          (counts.get(message.conversationId) ?? 0) + 1,
        )
      }
    }
    return counts
  }, [messages.items, sessionProfileId])

  const lastMessage = (conversationId: string) => {
    const items = messages.items.filter(
      (item) => item.conversationId === conversationId,
    )
    return items[items.length - 1]
  }

  // L3.6: a conversation with a participant I blocked shows an
  // explicit notice and the composer is disabled — the blocked
  // person « can no longer contact me » (demo honesty: the label,
  // not a fake real-time delivery). Past messages stay readable.
  const selectedBlocked =
    selected !== null &&
    conversationHasBlockedParticipant(
      blocks.items,
      sessionProfileId,
      selected.participants,
    )

  const handleSend = async () => {
    if (selectedBlocked) return
    if (!canSend || displayName === null || !selected || !draft.trim()) {
      setFormError(copy.common.required)
      return
    }
    await messages.create({
      id: createId('msg'),
      conversationId: selected.id,
      author: displayName,
      authorId: sessionProfileId,
      body: draft.trim(),
      // Lot 4 (L4.3) : horodatage complet + état initial. L'envoi
      // via le service gardé (participants uniquement) arrive avec
      // la sous-étape UI du Lot 4 ; ici, adaptation minimale.
      createdAt: new Date().toISOString(),
      read: false,
      status: 'delivered',
      replyToId: null,
      editedAt: null,
      deletedAt: null,
    })
    setDraft('')
    setFormError('')
    setSaved(true)
  }

  const markThreadRead = async () => {
    if (!selected) return
    const unread = thread.filter((item) => !item.read)
    await Promise.all(
      unread.map((item) => messages.update(item.id, { read: true })),
    )
    setSaved(true)
  }

  const loading =
    conversations.loading || messages.loading || blocks.loading
  const error = conversations.error || messages.error || blocks.error
  const reload = () => {
    conversations.reload()
    messages.reload()
    blocks.reload()
  }

  const selectedUnread = selected
    ? (unreadByConversation.get(selected.id) ?? 0)
    : 0

  return (
    <DemoPage
      title={copy.messages.title}
      description={copy.messages.description}
    >
      <DemoToolbar
        search={search}
        onSearchChange={setSearch}
        placeholder={copy.messages.searchPlaceholder}
        resultCount={filteredConversations.length}
      />

      <p
        role="note"
        className="mt-4 rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-4 text-sm font-semibold leading-6 text-amber-900"
      >
        {notDeliveredNote}
      </p>

      {saved ? (
        <p
          role="status"
          className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
        >
          {copy.common.saved}
        </p>
      ) : null}

      <div className="mt-6">
        {loading ? (
          <DemoLoading />
        ) : error ? (
          <DemoError onRetry={reload} />
        ) : filteredConversations.length === 0 ? (
          <DemoEmpty
            title={copy.messages.emptyConversations}
            description={copy.common.emptyText}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[340px_1fr]">
            <Card className="min-w-0 p-3">
              <ul className="space-y-1" role="listbox" aria-label={copy.messages.title}>
                {filteredConversations.map((item) => {
                  const unread = unreadByConversation.get(item.id) ?? 0
                  const last = lastMessage(item.id)
                  const active = selected?.id === item.id
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => setSelectedId(item.id)}
                        className={cn(
                          'w-full rounded-xl px-3 py-3 text-start transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue',
                          active
                            ? 'bg-campus-navy text-white'
                            : 'hover:bg-campus-navy/5',
                        )}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="min-w-0 truncate text-sm font-bold">
                            {item.title}
                          </span>
                          {unread > 0 ? (
                            <Badge tone="accent">
                              {copy.messages.unread.replace(
                                '{count}',
                                String(unread),
                              )}
                            </Badge>
                          ) : null}
                        </span>
                        <span
                          className={cn(
                            'mt-1 block truncate text-xs',
                            active ? 'text-white/70' : 'text-campus-navy/50',
                          )}
                        >
                          {last ? last.body : copy.messages.emptyMessages}
                        </span>
                        <span
                          className={cn(
                            'mt-1 block text-[11px]',
                            active ? 'text-white/50' : 'text-campus-navy/40',
                          )}
                        >
                          {item.participants.join(' · ')}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </Card>

            <Card className="flex min-h-[420px] min-w-0 flex-col p-5">
              {!selected ? (
                <DemoEmpty description={copy.messages.selectConversation} />
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-campus-navy/10 pb-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-bold text-campus-navy">
                        {selected.title}
                      </h2>
                      <p className="mt-0.5 text-xs text-campus-navy/50">
                        {copy.messages.participants} :{' '}
                        {selected.participants.join(' · ')}
                      </p>
                    </div>
                    {selectedUnread > 0 ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void markThreadRead()}
                      >
                        {copy.messages.markRead} ({selectedUnread})
                      </Button>
                    ) : null}
                  </div>

                  {thread.length === 0 ? (
                    <div className="flex-1 py-8">
                      <DemoEmpty description={copy.messages.emptyMessages} />
                    </div>
                  ) : (
                    <ul className="flex-1 space-y-3 overflow-y-auto py-4">
                      {thread.map((message) => {
                        const mine = isOwnAuthorId(message.authorId)
                        return (
                          <li
                            key={message.id}
                            className={cn(
                              'flex',
                              mine ? 'justify-end' : 'justify-start',
                            )}
                          >
                            <div
                              className={cn(
                                'max-w-[85%] rounded-2xl px-4 py-2.5 sm:max-w-[70%]',
                                mine
                                  ? 'rounded-br-md bg-campus-navy text-white'
                                  : 'rounded-bl-md bg-campus-surface text-campus-navy',
                              )}
                            >
                              <p className="text-xs font-bold opacity-70">
                                {mine ? copy.messages.you : message.author}
                                {' · '}
                                {formatDate(message.createdAt, language)}
                              </p>
                              <p className="mt-1 text-sm leading-6">
                                {message.body}
                              </p>
                              {!mine && !message.read ? (
                                <p className="mt-1 text-[11px] font-semibold opacity-70">
                                  {copy.notifications.unread}
                                </p>
                              ) : null}
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  )}

                  {selectedBlocked ? (
                    <p
                      role="note"
                      className="mt-2 rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-4 text-sm font-semibold leading-6 text-amber-900"
                    >
                      {copy.blocking.conversationNotice}
                    </p>
                  ) : canSend ? (
                    <form
                      className="mt-2 flex flex-col gap-2 border-t border-campus-navy/10 pt-4 sm:flex-row"
                      onSubmit={(event) => {
                        event.preventDefault()
                        void handleSend()
                      }}
                    >
                      <label htmlFor="message-draft" className="sr-only">
                        {copy.messages.placeholder}
                      </label>
                      <input
                        id="message-draft"
                        type="text"
                        value={draft}
                        maxLength={500}
                        placeholder={copy.messages.placeholder}
                        onChange={(event) => setDraft(event.target.value)}
                        className="w-full flex-1 rounded-xl border border-campus-navy/15 bg-campus-white px-3.5 py-2.5 text-sm text-campus-navy shadow-sm outline-none placeholder:text-campus-navy/35 focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
                      />
                      <Button type="submit">{copy.messages.send}</Button>
                    </form>
                  ) : (
                    <p
                      role="note"
                      className="mt-2 rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-4 text-sm font-semibold leading-6 text-amber-900"
                    >
                      {loginToSendNote}{' '}
                      <Link
                        to="/auth/login"
                        className="underline underline-offset-2 hover:text-amber-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                      >
                        {loginLabel}
                      </Link>
                    </p>
                  )}
                  {formError ? (
                    <p role="alert" className="mt-2 text-sm font-medium text-red-600">
                      {formError}
                    </p>
                  ) : null}
                </>
              )}
            </Card>
          </div>
        )}
      </div>
    </DemoPage>
  )
}
