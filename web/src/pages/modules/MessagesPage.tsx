import { useMemo, useState } from 'react'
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
import type { Conversation } from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'

const DEMO_AUTHOR = 'Étudiant démo'

export default function MessagesPage() {
  const { language, copy } = useDemoCopy()
  const conversations = useDemoCollection('conversations')
  const messages = useDemoCollection('messages')

  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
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
      if (!message.read) {
        counts.set(
          message.conversationId,
          (counts.get(message.conversationId) ?? 0) + 1,
        )
      }
    }
    return counts
  }, [messages.items])

  const lastMessage = (conversationId: string) => {
    const items = messages.items.filter(
      (item) => item.conversationId === conversationId,
    )
    return items[items.length - 1]
  }

  const handleSend = async () => {
    if (!selected || !draft.trim()) {
      setFormError(copy.common.required)
      return
    }
    await messages.create({
      id: createId('msg'),
      conversationId: selected.id,
      author: DEMO_AUTHOR,
      body: draft.trim(),
      createdAt: new Date().toISOString().slice(0, 10),
      read: true,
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

  const loading = conversations.loading || messages.loading
  const error = conversations.error || messages.error
  const reload = () => {
    conversations.reload()
    messages.reload()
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
                        const mine = message.author === DEMO_AUTHOR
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
