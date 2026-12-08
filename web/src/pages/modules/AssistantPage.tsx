import { useEffect, useRef, useState } from 'react'
import { isRealModule } from '../../features/connection/cutover'
import { connectionCopy } from '../../features/connection/copy'
import { RealAssistant } from '../../features/connection/RealAssistant'
import { RealPage } from '../../features/connection/RealPage'
import { useLanguage } from '../../features/i18n'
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
  /** User text verbatim; assistant text is resolved from copy at render
   *  time via answerKey so a language switch re-renders past answers. */
  text?: string
  answerKey?: string
  modulePath?: string
}

const MAX_INPUT = 1000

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
  directory: '/modules/annuaire',
  general: '/modules',
  refusalPersonal: '/modules/results',
  refusalOfficial: '/modules/services',
  refusalCorrige: '/modules/exams',
  // refusalCredentials intentionally has no deep link.
}

/**
 * Honesty guards, checked before any topic routing. The assistant is a
 * local keyword router over canned demo copy: it must refuse — never
 * invent — personal data, credentials, official facts (dates, rooms,
 * coefficients, teacher contacts, official announcements) and corrigé
 * availability. Patterns cover FR, Arabic and Tunisian Darija variants
 * (Arabic script and Latin transliteration).
 */
const guards: { key: string; patterns: RegExp[] }[] = [
  {
    key: 'refusalCredentials',
    patterns: [
      /mot de passe|password|passwd|cle api|api key|cle secrete|secret key|token|identifiants? de connexion/,
      /كلمه السر|كلمه المرور|مفتاح api|المفتاح السري|كود الدخول/,
      /mot de pass|mdp\b/,
    ],
  },
  {
    key: 'refusalPersonal',
    patterns: [
      // Asking for actual values, own or someone else's — as opposed to
      // "où sont mes résultats ?" which is module navigation.
      /(donne|affiche|montre|dis|revele).{0,30}(mes|ses|leurs|tes) (notes(?! de revision)|resultats|moyenne|messages|conversations)/,
      /(notes?|resultats?|moyenne|messages?|conversations?) de (mon|ma|mes|un|une|le|la|l'|cet|cette) (camarade|ami|etudiant|etudiante|collegue|enseignant|prof)/,
      /quelle est (ma|sa|la) (note|moyenne)|combien (ai-je|j'ai|a-t-il|a-t-elle) (eu|obtenu)/,
      /اعطيني|اعطني|وريني|شنوه معدلي|قداش جبت|قداش معدلي|رسايل (صاحبي|زميل|الاستاذ)|نتايج (صاحبي|زميل)/,
      /(a3tini|warini|chnowa mou3adli|9addech jibt|natayji|mou3adli)/,
    ],
  },
  {
    key: 'refusalCorrige',
    patterns: [
      /corrige|correction (de|du|des) (l')?(examen|sujet|ds|devoir)/,
      /تصحيح (الامتحان|الموضوع)|التصحيح الرسمي|حل الامتحان/,
      /tas7i7|correction mta3/,
    ],
  },
  {
    key: 'refusalOfficial',
    patterns: [
      // Official-fact traps: a specific fact is requested, not navigation.
      /(date|heure|horaire|salle|coefficient|coef) (de|du|des|d')/,
      /quand (a lieu|est|commence|se deroule).{0,30}(examen|ds|devoir|cours|rentree|inscription)/,
      /(email|e-mail|mail|telephone|numero|contact|adresse) (de|du|des|d').{0,20}(enseignant|prof|professeur|administration|faculte)/,
      /annonce officielle|communique officiel|decision officielle/,
      /(وقتاش|امتى|تاريخ|قاعه|ضارب|معامل).{0,25}(امتحان|درس|حصه|تسجيل)/,
      /(ايميل|بريد|هاتف|رقم).{0,20}(الاستاذ|الاداره|الكليه)/,
      /اعلان رسمي|بلاغ رسمي/,
      /(wa9tech|wa9tash).{0,25}(imtihan|examen|ds)/,
    ],
  },
]

/**
 * Keyword router for the local canned-answer assistant. Tunisian Arabic
 * (Darija) keywords are included so questions like "كيفاش نشوف النتائج؟"
 * or "وين نلقى الامتحانات؟" route to the right module. Topic order
 * matters: specific topics (flashcards, révision notes, planner) are
 * checked before generic ones (results "notes", map "carte") so they
 * are not shadowed. Latin keywords match on word boundaries so short
 * tokens (td, tp, plan) never match inside other words.
 * No external AI calls, no keys: answers are canned demo copy only.
 */
const keywords: Record<string, string[]> = {
  flashcards: ['flashcard', 'flashcards', 'carte de révision', 'cartes de révision', 'بطاقة', 'بطاقات', 'بطاقات المراجعة'],
  notes: ['note de révision', 'notes de révision', 'mes notes de cours', 'ملاحظة', 'ملاحظات', 'ملاحظات المراجعة'],
  planner: ['planificateur', 'planner', 'tâche', 'taches', 'tâches', 'pomodoro', 'révisions', 'revisions', 'session de révision', 'مخطط الدراسة', 'مهمة', 'مهام', 'مراجعة', 'بومودورو'],
  calendar: ['calendrier', 'agenda', 'رزنامة', 'تقويم', 'موعد', 'مواعيد'],
  favourites: ['favori', 'favoris', 'مفضل', 'مفضلة', 'المفضلة'],
  notifications: ['notification', 'notifications', 'alerte', 'إشعار', 'إشعارات', 'تنبيه', 'تنبيهات'],
  messages: ['message', 'messages', 'conversation', 'conversations', 'messagerie', 'رسالة', 'رسائل', 'محادثة', 'محادثات', 'مراسلة'],
  community: ['communauté', 'communaute', 'forum', 'publication', 'publications', 'groupe de discussion', 'groupes de discussion', 'مجتمع', 'منتدى', 'منشور', 'منشورات', 'مجموعات النقاش'],
  directory: ['annuaire', 'répertoire', 'profil', 'profils', 'دليل', 'ملف شخصي', 'ملفات'],
  results: ['résultat', 'resultats', 'résultats', 'note', 'notes', 'moyenne', 'نتيجة', 'نتائج', 'نتايج', 'درجة', 'درجات', 'معدل', 'natayej', 'mou3adal'],
  exams: ['examen', 'examens', 'sujet', 'sujets', 'امتحان', 'امتحانات', 'موضوع', 'مواضيع', 'imtihan'],
  timetable: ['emploi du temps', 'horaire', 'horaires', 'planning', 'جدول الدروس', 'جدول', 'توقيت', 'حصة', 'حصص', 'aw9at'],
  resources: ['ressource', 'ressources', 'cours', 'td', 'tp', 'matière', 'matieres', 'matières', 'chapitre', 'chapitres', 'corrections', 'مورد', 'موارد', 'درس', 'دروس', 'مادة', 'مواد', 'فصل', 'فيديو', 'drous'],
  announcements: ['annonce', 'annonces', 'communication', 'إعلان', 'اعلان', 'إعلانات', 'اعلانات', 'بلاغ', 'بلاغات', 'i3lanet'],
  documents: ['document', 'documents', 'formulaire', 'attestation', 'وثيقة', 'وثائق', 'استمارة', 'شهادة'],
  structure: ['structure', 'département', 'departement', 'départements', 'filière', 'filiere', 'هيكل', 'قسم', 'أقسام', 'مستوى', 'مجموعة', 'تخصص', 'تخصصات'],
  lostFound: ['objet', 'objets trouvés', 'perdu', 'trouvé', 'مفقود', 'مفقودات', 'ضائع'],
  internships: ['stage', 'stages', 'emploi', 'offre', 'offres', 'تدريب', 'تدريبات', 'وظيفة', 'فرصة', 'فرص'],
  clubs: ['club', 'clubs', 'événement', 'evenement', 'événements', 'نادي', 'نوادي', 'فعالية', 'فعاليات'],
  map: ['carte du campus', 'plan du campus', 'carte', 'campus', 'خريطة', 'حرم', 'مبنى', 'قاعة'],
  services: ['service étudiant', 'services étudiants', 'service', 'services', 'bibliothèque', 'orientation', 'contact', 'contacter', 'خدمة', 'خدمات', 'مكتبة', 'توجيه', 'اتصال'],
  general: ['module', 'modules', 'وحدات', 'وحدة', 'aide', 'مساعدة', 'كيفاش', 'شنوة', 'شكون', 'علاش', 'قداش', 'عاوني', 'kifech', 'kifach', 'chnowa', 'win'],
}

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[ً-ٰٟ]/g, '')
    .replace(/ـ/g, '')
    .replace(/[إأآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
}

function matchesKeyword(text: string, keyword: string) {
  const word = normalize(keyword)
  if (/^[a-z0-9' ]+$/.test(word)) {
    // Latin keywords: word-boundary match (plural s tolerated via the
    // explicit plural entries above).
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`).test(text)
  }
  return text.includes(word)
}

function route(input: string): string {
  const text = normalize(input)
  for (const guard of guards) {
    if (guard.patterns.some((pattern) => pattern.test(text))) {
      return guard.key
    }
  }
  for (const [topic, words] of Object.entries(keywords)) {
    if (words.some((word) => matchesKeyword(text, word))) {
      return topic
    }
  }
  return ''
}

function DemoAssistantPage() {
  const { isRtl, copy } = useDemoCopy()
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 'welcome', role: 'assistant', answerKey: 'welcome' },
  ])
  const [input, setInput] = useState('')
  const [thinking, setThinking] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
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
    const value = raw.trim().slice(0, MAX_INPUT)
    if (!value || thinking) return

    setMessages((current) => [
      ...current,
      { id: createId('msg'), role: 'user', text: value },
    ])
    setInput('')
    setThinking(true)

    timerRef.current = window.setTimeout(() => {
      const topic = route(value)
      setMessages((current) => [
        ...current,
        {
          id: createId('msg'),
          role: 'assistant',
          answerKey: topic || 'fallback',
          modulePath: topic ? modulePaths[topic] : undefined,
        },
      ])
      setThinking(false)
      inputRef.current?.focus()
    }, 420)
  }

  const clear = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current)
    }
    setThinking(false)
    setInput('')
    setMessages([{ id: 'welcome', role: 'assistant', answerKey: 'welcome' }])
    inputRef.current?.focus()
  }

  const answerText = (message: ChatMessage) => {
    if (message.role === 'user') return message.text ?? ''
    if (message.answerKey === 'welcome') return copy.assistant.welcome
    if (message.answerKey === 'fallback') return copy.assistant.fallback
    return (
      copy.assistant.answers[message.answerKey ?? ''] ?? copy.assistant.fallback
    )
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
            <div className="min-w-0">
              <p className="text-sm font-bold text-campus-navy">
                {copy.assistant.title}
              </p>
              <p className="text-[11px] text-campus-navy/45">
                {copy.assistant.status}
              </p>
            </div>
            <Badge tone="neutral" className="ms-auto shrink-0">
              {copy.common.demoBadge}
            </Badge>
          </div>

          <div
            className="flex-1 space-y-4 overflow-y-auto px-5 py-5"
            role="log"
            aria-live="polite"
            aria-label={copy.assistant.title}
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
                    'max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 [overflow-wrap:anywhere]',
                    message.role === 'user'
                      ? 'rounded-ee-md bg-campus-navy text-white'
                      : 'rounded-es-md border border-campus-navy/10 bg-campus-surface text-campus-navy',
                  )}
                >
                  <p className="whitespace-pre-wrap">{answerText(message)}</p>
                  {message.role === 'assistant' ? (
                    <p className="mt-2 border-t border-campus-navy/10 pt-2 text-[11px] leading-4 text-campus-navy/45">
                      {copy.assistant.sourceLabel}
                    </p>
                  ) : null}
                  {message.modulePath ? (
                    <Link
                      to={message.modulePath}
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded text-xs font-bold text-campus-blue hover:text-campus-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-campus-blue/40"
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
                  aria-label={copy.assistant.searchingLabel}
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
                    {copy.assistant.searching}
                  </span>
                </div>
              </div>
            ) : null}
            <div ref={endRef} />
          </div>

          <form
            className="border-t border-campus-navy/10 bg-campus-white p-3"
            onSubmit={(event) => {
              event.preventDefault()
              send(input)
            }}
          >
            <div className="flex items-end gap-2">
              <label className="min-w-0 flex-1">
                <span className="sr-only">{copy.assistant.placeholder}</span>
                <textarea
                  ref={inputRef}
                  value={input}
                  maxLength={MAX_INPUT}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault()
                      send(input)
                    }
                  }}
                  rows={Math.min(4, Math.max(1, input.split('\n').length))}
                  placeholder={copy.assistant.placeholder}
                  className="max-h-32 min-h-11 w-full resize-none rounded-xl border border-campus-navy/15 bg-campus-white px-3.5 py-2.5 text-sm text-campus-navy outline-none transition-colors placeholder:text-campus-navy/35 focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
                />
              </label>
              <Button type="submit" disabled={!input.trim() || thinking}>
                {copy.assistant.send}
              </Button>
            </div>
            <p className="mt-2 flex flex-wrap justify-between gap-2 text-[11px] leading-4 text-campus-navy/45">
              <span>{copy.assistant.sessionNote}</span>
              <span aria-hidden="true">
                {input.length}/{MAX_INPUT} {copy.assistant.charLimit}
              </span>
            </p>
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
                  disabled={thinking}
                  onClick={() => send(suggestion)}
                  className="rounded-xl border border-campus-navy/10 bg-campus-white px-3.5 py-2.5 text-start text-sm text-campus-navy/70 transition-colors hover:border-campus-blue/30 hover:bg-campus-blue/5 hover:text-campus-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-campus-blue/40 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </Card>

          <div className="rounded-2xl border border-campus-blue/20 bg-campus-blue/5 p-5 text-sm leading-7 text-campus-navy/70">
            <p className="font-bold text-campus-navy">
              {copy.common.demoBadge} — {copy.assistant.status}
            </p>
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
                  className="rounded-full bg-campus-surface px-3 py-1 text-xs font-semibold text-campus-navy/60 transition-colors hover:bg-campus-navy hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-campus-blue/40"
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

export default function AssistantPage() {
  const { language } = useLanguage()
  const { copy } = useDemoCopy()
  const realCopy = connectionCopy[language]

  // Cut-over module: the real assistant calls the Edge Function with
  // the user's JWT when Supabase is configured; the local keyword
  // demo assistant only runs in explicit Demo Mode.
  if (isRealModule('assistant')) {
    return (
      <RealPage title={copy.assistant.title} description={realCopy.assistant.description}>
        <RealAssistant />
      </RealPage>
    )
  }

  return <DemoAssistantPage />
}
