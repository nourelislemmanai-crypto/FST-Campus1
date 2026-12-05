import type { Flashcard, FlashcardDeck, StudyTask } from './types'

export interface Completion {
  done: number
  total: number
  percent: number
}

function combine(done: number, total: number): Completion | null {
  if (total === 0) return null
  return { done, total, percent: Math.round((done / total) * 100) }
}

/**
 * Completion of a subject from the demo data that supports it: study
 * tasks done for the subject plus flashcards marked known in the
 * subject's decks. Returns null when the demo has no task or card for
 * the subject, so the UI shows "no data" instead of a fake 0 %.
 */
export function subjectCompletion(
  subjectId: string,
  tasks: StudyTask[],
  decks: FlashcardDeck[],
  cards: Flashcard[],
): Completion | null {
  const subjectTasks = tasks.filter((task) => task.subjectId === subjectId)
  const deckIds = new Set(
    decks
      .filter((deck) => deck.subjectId === subjectId)
      .map((deck) => deck.id),
  )
  const subjectCards = cards.filter((card) => deckIds.has(card.deckId))
  return combine(
    subjectTasks.filter((task) => task.done).length +
      subjectCards.filter((card) => card.known).length,
    subjectTasks.length + subjectCards.length,
  )
}

/**
 * Completion of a chapter from the demo data that supports it:
 * flashcards marked known in the chapter's decks. Returns null when
 * the demo has no card for the chapter.
 */
export function chapterCompletion(
  chapterId: string,
  decks: FlashcardDeck[],
  cards: Flashcard[],
): Completion | null {
  const deckIds = new Set(
    decks
      .filter((deck) => deck.chapterId === chapterId)
      .map((deck) => deck.id),
  )
  const chapterCards = cards.filter((card) => deckIds.has(card.deckId))
  return combine(
    chapterCards.filter((card) => card.known).length,
    chapterCards.length,
  )
}
