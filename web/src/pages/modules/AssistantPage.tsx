import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { DemoPage } from '../../components/demo/DemoPage'
import { ArrowRightIcon, SparklesIcon } from '../../components/ui/icons'
import { cn } from '../../utils/cn'
import { createId } from '../../features/demo/utils'
import { demoModules } from '../../features/demo/modules'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { usePageTitle } from '../../hooks/usePageTitle'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  modulePath?: string
}

const modulePaths: Record<string, string> = {
  announcements: '/modules/announcements',
  structure: '/modules/structure',
  documents: '/modules/documents',
  timetable: '/modules/timetable',
  resources: '/modules/resources',
  results: '/modules/results',
  exams: '/modules/exams',
  lostFound: '/modules/lost-found',
  internships: '/modules/internships',
  clubs: '/modules/clubs',
  map: '/modules/map',
  planner: '/modules/planner',
  notes: '/modules/notes',
  flashcards: '/modules/flashcards',
  calendar: '/modules/calendrier',
  services: '/modules/services',
  community: '/modules/community',
  messages: '/modules/messages',
  notifications: '/modules/notifications',
  favourites: '/modules/favoris',
  general: '/modules',
}

/**
 * Keyword router for the local canned-answer assistant. Tunisian Arabic
 * (Darija) keywords are included so questions like "كيفاش نشوف النتائج؟"
 * or "وين نلقى الامتحانات؟" route to the right module. Topic order
 * matters: specific topics are checked before the generic ones, so a
 * Darija question word alone never overrides a topic keyword.
 * No external AI calls, no keys: answers are canned demo copy only.
 */
const keywords: Record<string, string[]> = {
  announcements: ['annonce', 'إعلان', 'اعلان', 'إعلانات', 'اعلانات', 'communication', 'بلاغ', 'بلاغات'],
  structure: ['structure', 'département', 'departement', 'filière', 'filiere', 'هيكل', 'قسم', 'مستوى', 'مجموعة', 'تخصص', 'تخصصات'],
  documents: ['document', 'وثيقة', 'وثائق', 'formulaire', 'استمارة', 'attestation', 'شهادة'],
  timetable: ['emploi du temps', 'horaire', 'planning', 'جدول', 'توقيت', 'حصة', 'حصص', 'وقتاش', 'جدول الدروس'],
  resources: ['ressource', 'ressources', 'cours', 'td', 'tp', 'مورد', 'موارد', 'درس', 'دروس', 'فيديو'],
  results: ['résultat', 'resultat', 'note', 'notes', 'moyenne', 'نتيجة', 'نتائج', 'نتايج', 'درجة', 'درجات', 'معدل', 'معدلي', 'كيفاش نشوف'],
  exams: ['examen', 'examens', 'امتحان', 'امتحانات', 'sujet', 'موضوع', 'مواضيع', 'كيفاش نلقى'],
  lostFound: ['objet', 'objets trouvés', 'perdu', 'trouvé', 'مفقود', 'مفقودات', 'ضائع'],
  internships: ['stage', 'stages', 'emploi', 'offre', 'تدريب', 'تدريبات', 'وظيفة', 'فرصة'],
  clubs: ['club', 'clubs', 'événement', 'evenement', 'نادي', 'نوادي', 'فعالية', 'فعاليات'],
  map: ['carte', 'plan', 'campus', 'خريطة', 'مخطط', 'حرم', 'مبنى', 'قاعة', 'وين', 'فين'],
  planner: ['planificateur', 'planner', 'tâche', 'tache', 'tâches', 'pomodoro', 'révision', 'revision', 'مخطط', 'مهمة', 'مهام', 'مراجعة'],
  notes: ['note de révision', 'notes de révision', 'ملاحظة', 'ملاحظات', 'ملاحظات المراجعة'],
  flashcards: ['flashcard', 'flashcards', 'carte de révision', 'cartes de révision', 'بطاقة', 'بطاقات'],
  calendar: ['calendrier', 'agenda', 'رزنامة', 'تقويم', 'موعد', 'مواعيد'],
  services: ['service étudiant', 'services étudiants', 'service', 'خدمة', 'خدمات', 'bibliothèque', 'مكتبة', 'orientation', 'توجيه'],
  community: ['communauté', 'communaute', 'forum', 'publication', 'مجتمع', 'منتدى', 'منشور', 'منشورات'],
  messages: ['message', 'messages', 'conversation', 'رسالة', 'رسائل', 'محادثة', 'محادثات'],
  notifications: ['notification', 'notifications', 'alerte', 'إشعار', 'إشعارات', 'تنبيه', 'تنبيهات'],
  favourites: ['favori', 'favoris', 'مفضل', 'مفضلة', 'المفضلة'],
  general: ['module', 'modules', 'وحدات', 'وحدة', 'aide', 'مساعدة', 'كيفاش', 'شنوة', 'شكون', 'علاش', 'قداش', 'عاوني'],
}

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
}

function findTopic(input: string): string {
  const text = normalize(input)

  for (const [topic, words] of Object.entries(keywords)) {
    if (words.some((word) => text.includes(normalize(word)))) {
      return topic
    }
  }

  return ''
}

export default function AssistantPage() {
  const { isRtl, language, copy } = useDemoCopy()
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: copy.assistant.welcome,
    },
  ])
  const [input, setInput] = useState('')
  const [thinking, setThinking] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)
  const timerRef = useRef<number | null>(null)

  usePageTitle(copy.assistant.title)

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' })
  }, [messages, thinking])

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current)
      }
    }
  }, [])

  const send = (raw: string) => {
    const value = raw.trim()
    if (!value || thinking) return

    const userMessage: ChatMessage = {
      id: createId('msg'),
      role: 'user',
      text: value,
    }
    setMessages((current) => [...current, userMessage])
    setInput('')
    setThinking(true)

    timerRef.current = window.setTimeout(() => {
      const topic = findTopic(value)
      const answer = topic
        ? copy.assistant.answers[topic]
        : copy.assistant.fallback
      setMessages((current) => [
        ...current,
        {
          id: createId('msg'),
          role: 'assistant',
          text: answer ?? copy.assistant.fallback,
          modulePath: topic ? modulePaths[topic] : undefined,
        },
      ])
      setThinking(false)
    }, 420)
  }

  const clear = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current)
    }
    setThinking(false)
    setMessages([
      { id: 'welcome', role: 'assistant', text: copy.assistant.welcome },
    ])
  }

  return (
    <DemoPage
      title={copy.assistant.title}
      description={copy.assistant.description}
      actions={<Button variant="outline" onClick={clear}>{copy.assistant.clear}</Button>}
    >
      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card className="flex min-h-[520px] flex-col overflow-hidden">
          <div className="flex items-center gap-2.5 border-b border-campus-navy/10 bg-campus-surface/60 px-5 py-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-campus-navy text-white">
              <SparklesIcon className="size-4" />
            </span>
            <div>
              <p className="text-sm font-bold text-campus-navy">
                {copy.assistant.title}
              </p>
              <p className="text-[11px] text-campus-navy/45">
                {copy.common.demoBadge} · {copy.assistant.send}
              </p>
            </div>
            <Badge tone="neutral" className="ms-auto">
              {copy.common.demoBadge}
            </Badge>
          </div>

          <div
            className="flex-1 space-y-4 overflow-y-auto px-5 py-5"
            aria-live="polite"
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  'flex',
                  message.role === 'user' ? 'justify-end' : 'justify-start',
                )}
              >
                <div
                  className={cn(
                    'max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6',
                    message.role === 'user'
                      ? 'rounded-ee-md bg-campus-navy text-white'
                      : 'rounded-es-md border border-campus-navy/10 bg-campus-surface text-campus-navy',
                  )}
                >
                  <p>{message.text}</p>
                  {message.modulePath ? (
                    <Link
                      to={message.modulePath}
                      className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-campus-blue hover:text-campus-navy"
                    >
                      {copy.common.openModule}
                      <ArrowRightIcon className="size-3.5 rtl:rotate-180" />
                    </Link>
                  ) : null}
                </div>
              </div>
            ))}

            {thinking ? (
              <div className="flex justify-start">
                <div
                  role="status"
                  aria-label={
                    language === 'ar'
                      ? 'بحث محلي محاكى — يجري إعداد الرد'
                      : 'Recherche locale simulée — réponse en cours de préparation'
                  }
                  className="flex items-center gap-2 rounded-2xl rounded-es-md border border-campus-navy/10 bg-campus-surface px-4 py-3"
                >
                  <span aria-hidden="true" className="flex items-center gap-1">
                    {[0, 1, 2].map((dot) => (
                      <span
                        key={dot}
                        className="size-1.5 animate-bounce rounded-full bg-campus-navy/40"
                        style={{ animationDelay: `${dot * 120}ms` }}
                      />
                    ))}
                  </span>
                  <span className="text-sm text-campus-navy/60">
                    {language === 'ar'
                      ? 'بحث محلي محاكى…'
                      : 'Recherche locale simulée…'}
                  </span>
                </div>
              </div>
            ) : null}
            <div ref={endRef} />
          </div>

          <form
            className="flex items-end gap-2 border-t border-campus-navy/10 bg-campus-white p-3"
            onSubmit={(event) => {
              event.preventDefault()
              send(input)
            }}
          >
            <label className="flex-1">
              <span className="sr-only">{copy.assistant.placeholder}</span>
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    send(input)
                  }
                }}
                rows={1}
                placeholder={copy.assistant.placeholder}
                className="max-h-32 min-h-11 w-full resize-none rounded-xl border border-campus-navy/15 bg-campus-white px-3.5 py-2.5 text-sm text-campus-navy outline-none transition-colors placeholder:text-campus-navy/35 focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
              />
            </label>
            <Button type="submit" disabled={!input.trim() || thinking}>
              {copy.assistant.send}
            </Button>
          </form>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-campus-navy/40 rtl:tracking-normal">
              {copy.assistant.suggestionsTitle}
            </p>
            <div className="mt-3 flex flex-col gap-2">
              {copy.assistant.suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => send(suggestion)}
                  className="rounded-xl border border-campus-navy/10 bg-campus-white px-3.5 py-2.5 text-start text-sm text-campus-navy/70 transition-colors hover:border-campus-blue/30 hover:bg-campus-blue/5 hover:text-campus-navy"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </Card>

          <div className="rounded-2xl border border-campus-blue/20 bg-campus-blue/5 p-5 text-sm leading-7 text-campus-navy/70">
            <p className="font-bold text-campus-navy">{copy.common.demoBadge}</p>
            <p className="mt-1">{copy.assistant.disclaimer}</p>
          </div>

          <div className="rounded-2xl border border-campus-navy/10 bg-campus-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-campus-navy/40 rtl:tracking-normal">
              {copy.common.openModule}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {demoModules.map((module) => (
                <Link
                  key={module.id}
                  to={module.path}
                  className="rounded-full bg-campus-surface px-3 py-1 text-xs font-semibold text-campus-navy/60 transition-colors hover:bg-campus-navy hover:text-white"
                >
                  {copy[module.copyKey].title}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      <p className={cn('mt-4 text-xs text-campus-navy/45', isRtl && 'text-end')}>
        {copy.assistant.description}
      </p>
    </DemoPage>
  )
}
