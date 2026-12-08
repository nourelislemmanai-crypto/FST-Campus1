import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { useAuth } from '../auth'
import { useDemoCopy } from '../demo/useDemoCopy'
import { createId } from '../demo/utils'
import {
  askAssistant,
  ASSISTANT_MAX_QUESTION_CHARS,
  type AssistantAnswer,
  type AssistantHistoryMessage,
} from './assistantService'
import { connectionCopy } from './copy'

interface ChatEntry {
  id: string
  role: 'user' | 'assistant'
  text: string
  answer?: AssistantAnswer
}

/**
 * Real assistant (cut-over module): calls the `assistant` Edge
 * Function with the user's JWT. Sources, refusals and degraded mode
 * are displayed exactly as the server returns them; a transport
 * failure shows the honest unavailable state, never an invented
 * answer. Status until the user's real test:
 * « intégration préparée — test API réel en attente ».
 */
export function RealAssistant() {
  const { session } = useAuth()
  const { language, copy: demoCopy } = useDemoCopy()
  const copy = connectionCopy[language]
  const [entries, setEntries] = useState<ChatEntry[]>([])
  const [question, setQuestion] = useState('')
  const [sending, setSending] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  if (!session) {
    return (
      <Card className="p-6 text-center">
        <p className="text-sm leading-7 text-campus-navy/70">
          {copy.assistant.loginRequired}
        </p>
        <Link
          to="/auth/login"
          className="mt-4 inline-flex rounded-xl bg-campus-navy px-4 py-2.5 text-sm font-semibold text-white"
        >
          {demoCopy.messages.login}
        </Link>
      </Card>
    )
  }

  const modeLabel = (answer: AssistantAnswer) =>
    answer.mode === 'rag'
      ? copy.assistant.modeRag
      : answer.mode === 'general'
        ? copy.assistant.modeGeneral
        : answer.mode === 'refused'
          ? copy.assistant.modeRefused
          : copy.assistant.modeDegraded

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const trimmed = question.trim()
    if (!trimmed || sending) return

    const history: AssistantHistoryMessage[] = entries.map((entry) => ({
      role: entry.role,
      content: entry.text,
    }))
    setEntries((current) => [
      ...current,
      { id: createId('msg'), role: 'user', text: trimmed },
    ])
    setQuestion('')
    setSending(true)
    setUnavailable(false)

    const result = await askAssistant(trimmed, history, language)
    setSending(false)

    if (result.error || !result.data) {
      setUnavailable(true)
      inputRef.current?.focus()
      return
    }

    const answer = result.data
    setEntries((current) => [
      ...current,
      { id: createId('msg'), role: 'assistant', text: answer.answer, answer },
    ])
    inputRef.current?.focus()
  }

  return (
    <div>
      <p className="mb-5 rounded-xl border border-campus-blue/20 bg-campus-blue/5 px-4 py-3 text-sm leading-6 text-campus-navy">
        <strong>{copy.assistant.status}.</strong> {copy.assistant.description}
      </p>

      <div role="log" aria-live="polite" className="space-y-3">
        {entries.map((entry) => (
          <Card
            key={entry.id}
            className={`p-5 ${entry.role === 'user' ? 'ms-auto max-w-2xl' : 'me-auto max-w-2xl'}`}
          >
            {entry.answer ? (
              <div className="mb-2 flex flex-wrap gap-2">
                <Badge tone={entry.answer.mode === 'rag' ? 'teal' : 'neutral'}>
                  {modeLabel(entry.answer)}
                </Badge>
              </div>
            ) : null}
            <p className="whitespace-pre-line text-sm leading-7 text-campus-navy/85">
              {entry.text}
            </p>
            {entry.answer && entry.answer.sources.length > 0 ? (
              <div className="mt-3 border-t border-campus-navy/10 pt-3">
                <p className="text-xs font-bold uppercase tracking-wide text-campus-navy/45">
                  {copy.assistant.sources}
                </p>
                <ul className="mt-1.5 space-y-1 text-sm text-campus-navy/65">
                  {entry.answer.sources.map((source, index) => (
                    <li key={`${source.title}-${index}`}>
                      {source.label ? `[${source.label}] ` : ''}
                      {source.title}
                      {source.reference ? ` — ${source.reference}` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </Card>
        ))}
      </div>

      {unavailable ? (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
          {copy.assistant.unavailable}
        </p>
      ) : null}

      <form onSubmit={(event) => void submit(event)} className="mt-5">
        <label htmlFor="real-assistant-question" className="sr-only">
          {copy.assistant.placeholder}
        </label>
        <textarea
          id="real-assistant-question"
          ref={inputRef}
          value={question}
          maxLength={ASSISTANT_MAX_QUESTION_CHARS}
          rows={3}
          placeholder={copy.assistant.placeholder}
          onChange={(event) => setQuestion(event.target.value)}
          className="w-full rounded-xl border border-campus-navy/15 bg-campus-white px-3.5 py-2.5 text-sm leading-6 text-campus-navy shadow-sm outline-none transition-colors placeholder:text-campus-navy/35 focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
        />
        <div className="mt-2 flex items-center gap-3">
          <Button type="submit" disabled={sending || question.trim() === ''}>
            {sending ? copy.assistant.sending : copy.assistant.send}
          </Button>
          {entries.length > 0 ? (
            <Button
              variant="outline"
              onClick={() => {
                setEntries([])
                setUnavailable(false)
              }}
            >
              {copy.assistant.clear}
            </Button>
          ) : null}
          <span className="ms-auto text-xs text-campus-navy/45">
            {question.length} / {ASSISTANT_MAX_QUESTION_CHARS}{' '}
            {copy.assistant.charLimit}
          </span>
        </div>
      </form>
    </div>
  )
}
