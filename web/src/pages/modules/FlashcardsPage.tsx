import { useMemo, useState } from 'react'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import { SelectField, TextareaField } from '../../components/demo/Fields'
import { DemoFilterSelect, DemoToolbar } from '../../components/demo/DemoToolbar'
import { DemoPage } from '../../components/demo/DemoPage'
import { ConfirmDialog } from '../../components/demo/ConfirmDialog'
import { Modal } from '../../components/demo/Modal'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { createId, localTodayIso, pick } from '../../features/demo/utils'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import type { Flashcard, FlashcardDeck } from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'
import { isRealModule } from '../../features/connection/cutover'
import { productivityCopy } from '../../features/connection/productivityCopy'
import { RealFlashcards } from '../../features/connection/RealProductivity'
import { RealPage } from '../../features/connection/RealPage'

interface DeckDraft {
  title: string
  subjectId: string
  chapterId: string
}

interface CardDraft {
  question: string
  answer: string
}

const emptyDeck: DeckDraft = { title: '', subjectId: '', chapterId: '' }
const emptyCard: CardDraft = { question: '', answer: '' }

function DemoFlashcardsPage() {
  const { language, copy } = useDemoCopy()
  const decks = useDemoCollection('flashcardDecks')
  const cards = useDemoCollection('flashcards')
  const subjects = useDemoCollection('subjects')
  const chapters = useDemoCollection('chapters')

  const [search, setSearch] = useState('')
  const [subjectId, setSubjectId] = useState('all')
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null)
  const [deckEditorOpen, setDeckEditorOpen] = useState(false)
  const [editingDeck, setEditingDeck] = useState<FlashcardDeck | null>(null)
  const [deckDraft, setDeckDraft] = useState<DeckDraft>(emptyDeck)
  const [cardEditorOpen, setCardEditorOpen] = useState(false)
  const [editingCard, setEditingCard] = useState<Flashcard | null>(null)
  const [cardDraft, setCardDraft] = useState<CardDraft>(emptyCard)
  const [formError, setFormError] = useState('')
  const [deletingDeck, setDeletingDeck] = useState<FlashcardDeck | null>(null)
  const [deletingCard, setDeletingCard] = useState<Flashcard | null>(null)
  const [saved, setSaved] = useState(false)
  const [studyActive, setStudyActive] = useState(false)
  const [studyIndex, setStudyIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [studyFinished, setStudyFinished] = useState(false)
  // Lot 6 study queue: snapshot of card ids for this session (so
  // marking cards never reorders the session), optional shuffle, and
  // a simple review queue — an "unknown" card is re-queued once at
  // the end of the session. This is NOT spaced repetition.
  const [shuffle, setShuffle] = useState(false)
  const [studyQueue, setStudyQueue] = useState<string[]>([])
  const [requeued, setRequeued] = useState<string[]>([])
  const [sessionReviews, setSessionReviews] = useState(0)

  usePageTitle(copy.flashcards.title)

  const subjectName = (id?: string) => {
    if (!id) return copy.flashcards.noSubject
    const item = subjects.items.find((entry) => entry.id === id)
    return item ? pick(item.name, language) : copy.common.notSpecified
  }
  const chapterTitle = (id?: string) => {
    if (!id) return null
    const item = chapters.items.find((entry) => entry.id === id)
    return item ? pick(item.title, language) : null
  }

  const query = search.trim().toLowerCase()
  const filteredDecks = decks.items
    .filter((deck) => {
      if (subjectId !== 'all' && deck.subjectId !== subjectId) return false
      if (!query) return true
      const inDeck = [deck.title, subjectName(deck.subjectId)]
        .join(' ')
        .toLowerCase()
        .includes(query)
      const inCards = cards.items.some(
        (card) =>
          card.deckId === deck.id &&
          `${card.question} ${card.answer}`.toLowerCase().includes(query),
      )
      return inDeck || inCards
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  const selectedDeck =
    decks.items.find((deck) => deck.id === selectedDeckId) ?? null
  const deckCards = useMemo(
    () =>
      cards.items
        .filter((card) => card.deckId === selectedDeckId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [cards.items, selectedDeckId],
  )
  const deckKnown = deckCards.filter((card) => card.known).length
  const deckReviews = deckCards.reduce(
    (sum, card) => sum + (card.reviews ?? 0),
    0,
  )
  const studyCard = studyActive
    ? (cards.items.find((card) => card.id === studyQueue[studyIndex]) ?? null)
    : null

  const startStudy = () => {
    if (deckCards.length === 0) return
    const ids = deckCards.map((card) => card.id)
    if (shuffle) {
      for (let index = ids.length - 1; index > 0; index -= 1) {
        const swap = Math.floor(Math.random() * (index + 1))
        ;[ids[index], ids[swap]] = [ids[swap] as string, ids[index] as string]
      }
    }
    setStudyQueue(ids)
    setRequeued([])
    setSessionReviews(0)
    setStudyActive(true)
    setStudyIndex(0)
    setFlipped(false)
    setStudyFinished(false)
  }

  const stopStudy = () => {
    setStudyActive(false)
    setStudyFinished(false)
    setFlipped(false)
  }

  const markStudyCard = (known: boolean) => {
    if (!studyCard) return
    // Record the review itself (known or unknown) so progress counts
    // derive from actual answers, not only from the known flag.
    void cards.update(studyCard.id, {
      known,
      reviews: (studyCard.reviews ?? 0) + 1,
      lastReviewedAt: localTodayIso(),
    })
    setSessionReviews((count) => count + 1)
    setFlipped(false)
    let queue = studyQueue
    if (!known && !requeued.includes(studyCard.id)) {
      queue = [...studyQueue, studyCard.id]
      setStudyQueue(queue)
      setRequeued((current) => [...current, studyCard.id])
    }
    if (studyIndex + 1 >= queue.length) {
      setStudyFinished(true)
    } else {
      setStudyIndex((index) => index + 1)
    }
  }

  const openCreateDeck = () => {
    setEditingDeck(null)
    setDeckDraft(emptyDeck)
    setFormError('')
    setDeckEditorOpen(true)
  }

  const openEditDeck = (deck: FlashcardDeck) => {
    setEditingDeck(deck)
    setDeckDraft({
      title: deck.title,
      subjectId: deck.subjectId ?? '',
      chapterId: deck.chapterId ?? '',
    })
    setFormError('')
    setDeckEditorOpen(true)
  }

  const handleSaveDeck = async () => {
    if (!deckDraft.title.trim()) {
      setFormError(copy.common.required)
      return
    }
    const payload = {
      title: deckDraft.title.trim(),
      subjectId: deckDraft.subjectId || undefined,
      chapterId: deckDraft.chapterId || undefined,
    }
    if (editingDeck) await decks.update(editingDeck.id, payload)
    else
      await decks.create({
        id: createId('deck'),
        ...payload,
        createdAt: localTodayIso(),
      })
    setDeckEditorOpen(false)
    setSaved(true)
  }

  const openCreateCard = () => {
    setEditingCard(null)
    setCardDraft(emptyCard)
    setFormError('')
    setCardEditorOpen(true)
  }

  const openEditCard = (card: Flashcard) => {
    setEditingCard(card)
    setCardDraft({ question: card.question, answer: card.answer })
    setFormError('')
    setCardEditorOpen(true)
  }

  const handleSaveCard = async () => {
    if (!selectedDeckId) return
    if (!cardDraft.question.trim() || !cardDraft.answer.trim()) {
      setFormError(copy.common.required)
      return
    }
    const payload = {
      question: cardDraft.question.trim(),
      answer: cardDraft.answer.trim(),
    }
    if (editingCard) await cards.update(editingCard.id, payload)
    else
      await cards.create({
        id: createId('card'),
        deckId: selectedDeckId,
        ...payload,
        known: false,
        createdAt: localTodayIso(),
      })
    setCardEditorOpen(false)
    setSaved(true)
  }

  const deckDraftChapters = chapters.items.filter(
    (chapter) => !deckDraft.subjectId || chapter.subjectId === deckDraft.subjectId,
  )

  const loading =
    decks.loading || cards.loading || subjects.loading || chapters.loading
  const error =
    decks.error || cards.error || subjects.error || chapters.error
  const reload = () => {
    decks.reload()
    cards.reload()
    subjects.reload()
    chapters.reload()
  }

  return (
    <DemoPage
      title={copy.flashcards.title}
      description={copy.flashcards.description}
      actions={<Button onClick={openCreateDeck}>{copy.flashcards.addDeck}</Button>}
    >
      <DemoToolbar
        search={search}
        onSearchChange={setSearch}
        placeholder={copy.flashcards.searchPlaceholder}
        resultCount={filteredDecks.length}
      >
        <DemoFilterSelect
          label={copy.flashcards.fields.subject}
          value={subjectId}
          onChange={setSubjectId}
          options={[
            {
              value: 'all',
              label: `${copy.flashcards.fields.subject} — ${copy.common.all}`,
            },
            ...subjects.items.map((item) => ({
              value: item.id,
              label: pick(item.name, language),
            })),
          ]}
        />
      </DemoToolbar>

      {saved ? (
        <p
          role="status"
          className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
        >
          {copy.common.saved}
        </p>
      ) : null}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div>
          <h2 className="text-base font-bold text-campus-navy">
            {copy.flashcards.decksTitle}
          </h2>
          {loading ? (
            <div className="mt-3">
              <DemoLoading />
            </div>
          ) : error ? (
            <div className="mt-3">
              <DemoError onRetry={reload} />
            </div>
          ) : filteredDecks.length === 0 ? (
            <div className="mt-3">
              <DemoEmpty
                title={copy.flashcards.emptyDecksTitle}
                description={copy.flashcards.emptyDecksText}
              />
            </div>
          ) : (
            <ul className="mt-3 space-y-3">
              {filteredDecks.map((deck) => {
                const deckTotal = cards.items.filter(
                  (card) => card.deckId === deck.id,
                ).length
                const deckKnownCount = cards.items.filter(
                  (card) => card.deckId === deck.id && card.known,
                ).length
                return (
                  <li key={deck.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDeckId(deck.id)
                        stopStudy()
                      }}
                      aria-pressed={selectedDeckId === deck.id}
                      className={
                        selectedDeckId === deck.id
                          ? 'block w-full rounded-2xl border-2 border-campus-blue bg-campus-white p-4 text-start shadow-sm'
                          : 'block w-full rounded-2xl border border-campus-navy/10 bg-campus-white p-4 text-start hover:border-campus-blue/40'
                      }
                    >
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-campus-navy">
                          {deck.title}
                        </span>
                        <Badge tone="neutral">
                          {subjectName(deck.subjectId)}
                        </Badge>
                        {chapterTitle(deck.chapterId) ? (
                          <Badge tone="blue">
                            {chapterTitle(deck.chapterId)}
                          </Badge>
                        ) : null}
                      </span>
                      <span className="mt-2 block text-xs font-semibold text-campus-navy/55">
                        {copy.flashcards.progressLabel
                          .replace('{known}', String(deckKnownCount))
                          .replace('{total}', String(deckTotal))}
                        {' · '}
                        {copy.flashcards.reviewsLabel.replace(
                          '{count}',
                          String(
                            cards.items
                              .filter((card) => card.deckId === deck.id)
                              .reduce(
                                (sum, card) => sum + (card.reviews ?? 0),
                                0,
                              ),
                          ),
                        )}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div>
          {!selectedDeck ? (
            <Card className="p-5">
              <p className="text-sm text-campus-navy/55">
                {copy.flashcards.emptyDecksText}
              </p>
            </Card>
          ) : studyActive ? (
            <Card className="p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-base font-bold text-campus-navy">
                  {copy.flashcards.studyMode} — {selectedDeck.title}
                </h2>
                <Button variant="ghost" size="sm" onClick={stopStudy}>
                  {copy.flashcards.backToDecks}
                </Button>
              </div>
              {studyFinished ? (
                <div className="mt-4">
                  <p
                    role="status"
                    className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"
                  >
                    {copy.flashcards.studyDone
                      .replace('{known}', String(deckKnown))
                      .replace('{total}', String(deckCards.length))}
                    {' · '}
                    {copy.flashcards.sessionReviews.replace(
                      '{count}',
                      String(sessionReviews),
                    )}
                  </p>
                  <div className="mt-4 flex gap-2">
                    <Button onClick={startStudy}>{copy.flashcards.restart}</Button>
                    <Button variant="outline" onClick={stopStudy}>
                      {copy.flashcards.backToDecks}
                    </Button>
                  </div>
                </div>
              ) : studyCard ? (
                <div className="mt-4">
                  <p className="text-xs font-semibold text-campus-navy/50">
                    {studyIndex + 1} / {studyQueue.length}
                    {' · '}
                    {copy.flashcards.sessionReviews.replace(
                      '{count}',
                      String(sessionReviews),
                    )}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-campus-navy/50">
                    {copy.flashcards.studyQueueNote}
                  </p>
                  <button
                    type="button"
                    onClick={() => setFlipped((value) => !value)}
                    className="mt-3 block min-h-40 w-full rounded-2xl border border-campus-navy/10 bg-campus-surface p-5 text-center"
                  >
                    <span className="block text-xs font-bold uppercase tracking-[0.14em] text-campus-navy/40 rtl:tracking-normal">
                      {flipped ? copy.flashcards.fields.answer : copy.flashcards.fields.question}
                    </span>
                    <span className="mt-3 block text-base font-bold leading-7 text-campus-navy">
                      {flipped ? studyCard.answer : studyCard.question}
                    </span>
                    <span className="mt-3 block text-xs font-semibold text-campus-blue">
                      {copy.flashcards.flip}
                    </span>
                  </button>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={studyIndex === 0}
                      onClick={() => {
                        setStudyIndex((index) => index - 1)
                        setFlipped(false)
                      }}
                    >
                      {copy.flashcards.previous}
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => markStudyCard(true)}
                    >
                      {copy.flashcards.markKnown}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => markStudyCard(false)}
                    >
                      {copy.flashcards.markUnknown}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="ms-auto"
                      onClick={() => {
                        if (studyIndex + 1 >= studyQueue.length) {
                          setStudyFinished(true)
                        } else {
                          setStudyIndex((index) => index + 1)
                          setFlipped(false)
                        }
                      }}
                    >
                      {copy.flashcards.next}
                    </Button>
                  </div>
                  <p className="mt-3 text-xs text-campus-navy/50">
                    {copy.flashcards.progressLabel
                      .replace('{known}', String(deckKnown))
                      .replace('{total}', String(deckCards.length))}
                  </p>
                </div>
              ) : null}
            </Card>
          ) : (
            <Card className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold leading-snug text-campus-navy">
                    {selectedDeck.title}
                  </h2>
                  <p className="mt-1 text-xs font-semibold text-campus-navy/55">
                    {subjectName(selectedDeck.subjectId)}
                    {chapterTitle(selectedDeck.chapterId)
                      ? ` · ${chapterTitle(selectedDeck.chapterId)}`
                      : ''}
                    {' · '}
                    {copy.flashcards.progressLabel
                      .replace('{known}', String(deckKnown))
                      .replace('{total}', String(deckCards.length))}
                    {' · '}
                    {copy.flashcards.reviewsLabel.replace(
                      '{count}',
                      String(deckReviews),
                    )}
                  </p>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openEditDeck(selectedDeck)}
                  >
                    {copy.common.edit}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => setDeletingDeck(selectedDeck)}
                  >
                    {copy.common.delete}
                  </Button>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button size="sm" onClick={startStudy} disabled={deckCards.length === 0}>
                  {copy.flashcards.studyMode}
                </Button>
                <Button
                  size="sm"
                  variant={shuffle ? 'secondary' : 'outline'}
                  aria-pressed={shuffle}
                  onClick={() => setShuffle((value) => !value)}
                >
                  {copy.flashcards.shuffle} :{' '}
                  {shuffle
                    ? copy.flashcards.shuffleOn
                    : copy.flashcards.shuffleOff}
                </Button>
                <Button size="sm" variant="outline" onClick={openCreateCard}>
                  {copy.flashcards.addCard}
                </Button>
              </div>
              {deckCards.length === 0 ? (
                <p className="mt-4 text-sm text-campus-navy/55">
                  {copy.flashcards.emptyCardsText}
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {deckCards.map((card) => (
                    <li
                      key={card.id}
                      className="rounded-2xl border border-campus-navy/10 bg-campus-surface/60 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-bold text-campus-navy">
                          {card.question}
                        </p>
                        <Badge tone={card.known ? 'teal' : 'accent'}>
                          {card.known
                            ? copy.flashcards.known
                            : copy.flashcards.unknown}
                        </Badge>
                      </div>
                      <p className="mt-1.5 text-sm leading-6 text-campus-navy/65">
                        {card.answer}
                      </p>
                      <p className="mt-1 text-xs text-campus-navy/45">
                        {copy.flashcards.reviewsLabel.replace(
                          '{count}',
                          String(card.reviews ?? 0),
                        )}
                      </p>
                      <div className="mt-3 flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            void cards.update(card.id, { known: !card.known })
                          }
                        >
                          {card.known
                            ? copy.flashcards.markUnknown
                            : copy.flashcards.markKnown}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="ms-auto"
                          onClick={() => openEditCard(card)}
                        >
                          {copy.common.edit}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => setDeletingCard(card)}
                        >
                          {copy.common.delete}
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </div>
      </div>

      <Modal
        open={deckEditorOpen}
        title={editingDeck ? copy.flashcards.editDeck : copy.flashcards.addDeck}
        description={copy.common.demoActionNote}
        onClose={() => setDeckEditorOpen(false)}
        closeLabel={copy.common.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeckEditorOpen(false)}>
              {copy.common.cancel}
            </Button>
            <Button type="submit" form="deck-form">
              {copy.common.save}
            </Button>
          </>
        }
      >
        <form
          id="deck-form"
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void handleSaveDeck()
          }}
        >
          <FormField
            label={copy.flashcards.fields.deckTitle}
            value={deckDraft.title}
            maxLength={120}
            onChange={(event) =>
              setDeckDraft((current) => ({ ...current, title: event.target.value }))
            }
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label={copy.flashcards.fields.subject}
              value={deckDraft.subjectId}
              onChange={(event) =>
                setDeckDraft((current) => ({
                  ...current,
                  subjectId: event.target.value,
                  chapterId: '',
                }))
              }
              options={[
                { value: '', label: copy.common.none },
                ...subjects.items.map((item) => ({
                  value: item.id,
                  label: pick(item.name, language),
                })),
              ]}
            />
            <SelectField
              label={copy.flashcards.fields.chapter}
              value={deckDraft.chapterId}
              onChange={(event) =>
                setDeckDraft((current) => ({
                  ...current,
                  chapterId: event.target.value,
                }))
              }
              options={[
                { value: '', label: copy.common.none },
                ...deckDraftChapters.map((item) => ({
                  value: item.id,
                  label: pick(item.title, language),
                })),
              ]}
            />
          </div>
          {formError ? (
            <p role="alert" className="text-sm font-medium text-red-600">
              {formError}
            </p>
          ) : null}
        </form>
      </Modal>

      <Modal
        open={cardEditorOpen}
        title={editingCard ? copy.flashcards.editCard : copy.flashcards.addCard}
        description={copy.common.demoActionNote}
        onClose={() => setCardEditorOpen(false)}
        closeLabel={copy.common.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setCardEditorOpen(false)}>
              {copy.common.cancel}
            </Button>
            <Button type="submit" form="card-form">
              {copy.common.save}
            </Button>
          </>
        }
      >
        <form
          id="card-form"
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void handleSaveCard()
          }}
        >
          <TextareaField
            label={copy.flashcards.fields.question}
            value={cardDraft.question}
            rows={3}
            onChange={(event) =>
              setCardDraft((current) => ({
                ...current,
                question: event.target.value,
              }))
            }
            required
          />
          <TextareaField
            label={copy.flashcards.fields.answer}
            value={cardDraft.answer}
            rows={3}
            onChange={(event) =>
              setCardDraft((current) => ({ ...current, answer: event.target.value }))
            }
            required
          />
          {formError ? (
            <p role="alert" className="text-sm font-medium text-red-600">
              {formError}
            </p>
          ) : null}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingDeck)}
        title={copy.flashcards.deleteDeck}
        description={copy.common.demoActionNote}
        onCancel={() => setDeletingDeck(null)}
        onConfirm={() => {
          if (!deletingDeck) return
          void decks.remove(deletingDeck.id)
          // Cards of the deleted deck are removed as well (demo data only).
          for (const card of cards.items.filter(
            (entry) => entry.deckId === deletingDeck.id,
          )) {
            void cards.remove(card.id)
          }
          if (selectedDeckId === deletingDeck.id) {
            setSelectedDeckId(null)
            stopStudy()
          }
          setDeletingDeck(null)
        }}
      />
      <ConfirmDialog
        open={Boolean(deletingCard)}
        title={copy.flashcards.deleteCard}
        description={copy.common.demoActionNote}
        onCancel={() => setDeletingCard(null)}
        onConfirm={() => {
          if (!deletingCard) return
          void cards.remove(deletingCard.id)
          setDeletingCard(null)
        }}
      />
    </DemoPage>
  )
}

export default function FlashcardsPage() {
  const { language } = useDemoCopy()
  const copy = productivityCopy[language]
  // Lot F cut-over: real mode serves owner-only Supabase productivity
  // (SQL 16), never the demo store. Demo Mode keeps the labelled
  // local demo unchanged.
  if (isRealModule('productivity')) {
    return (
      <RealPage title={copy.flashcardsTitle} description={copy.flashcardsDescription}>
        <RealFlashcards />
      </RealPage>
    )
  }
  return <DemoFlashcardsPage />
}
