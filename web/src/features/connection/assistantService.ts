import {
  backendError,
  notConfigured,
  ok,
  resolveClient,
  type DbClient,
  type ServiceResult,
} from './client.ts'

/**
 * Assistant client wiring: calls the `assistant` Edge Function with
 * the signed-in user's JWT (supabase-js attaches it automatically).
 * No API key exists in the frontend — the provider key lives only
 * in the function's server secret (AI_API_KEY).
 *
 * Status until the user's real test:
 * « intégration préparée — test API réel en attente ».
 */

export const ASSISTANT_MAX_QUESTION_CHARS = 2000
export const ASSISTANT_MAX_HISTORY = 10

export type AssistantMode = 'rag' | 'general' | 'refused' | 'degraded'

export interface AssistantSource {
  title: string
  reference: string
  label: string
}

export interface AssistantAnswer {
  answer: string
  sources: AssistantSource[]
  language: 'fr' | 'ar'
  needsClarification: boolean
  mode: AssistantMode
}

export interface AssistantHistoryMessage {
  role: 'user' | 'assistant'
  content: string
}

/** Validate + normalize a raw Edge Function payload (pure, tested). */
export function parseAssistantResponse(
  payload: unknown,
): AssistantAnswer | null {
  if (typeof payload !== 'object' || payload === null) return null
  const record = payload as Record<string, unknown>
  if (typeof record.answer !== 'string' || record.answer.trim() === '') {
    return null
  }
  const modes: AssistantMode[] = ['rag', 'general', 'refused', 'degraded']
  const mode = modes.includes(record.mode as AssistantMode)
    ? (record.mode as AssistantMode)
    : 'degraded'
  const sources = Array.isArray(record.sources)
    ? record.sources
        .filter(
          (source): source is Record<string, unknown> =>
            typeof source === 'object' && source !== null,
        )
        .map((source) => ({
          title: typeof source.title === 'string' ? source.title : '',
          reference:
            typeof source.reference === 'string' ? source.reference : '',
          label: typeof source.label === 'string' ? source.label : '',
        }))
        .filter((source) => source.title !== '' || source.reference !== '')
    : []
  return {
    answer: record.answer,
    sources,
    language: record.language === 'ar' ? 'ar' : 'fr',
    needsClarification: record.needs_clarification === true,
    mode,
  }
}

export function buildAssistantRequest(
  question: string,
  history: AssistantHistoryMessage[],
  language: 'fr' | 'ar',
) {
  return {
    question: question.trim().slice(0, ASSISTANT_MAX_QUESTION_CHARS),
    history: history.slice(-ASSISTANT_MAX_HISTORY),
    language,
  }
}

export async function askAssistant(
  question: string,
  history: AssistantHistoryMessage[],
  language: 'fr' | 'ar',
  client?: DbClient,
): Promise<ServiceResult<AssistantAnswer>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (question.trim() === '') return backendError('empty_question')

  const { data, error } = await db.functions.invoke('assistant', {
    body: buildAssistantRequest(question, history, language),
  })

  if (error) {
    // Function not deployed yet, network failure, 401/429/502: the UI
    // shows the honest degraded state, never an invented answer.
    return backendError(error.message ?? 'assistant_unavailable')
  }

  const parsed = parseAssistantResponse(data)
  if (!parsed) return backendError('assistant_unavailable')
  return ok(parsed)
}
