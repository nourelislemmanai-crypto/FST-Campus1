import { useSyncExternalStore } from 'react'
import { createRecordImmediate } from './store'
import { createId, localTodayIso } from './utils'

export const pomodoroDurations = [15, 25, 50] as const

export type PomodoroPhase = 'focus' | 'shortBreak' | 'longBreak'

export function formatTimer(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

/**
 * Lot 6 — one shared Pomodoro state for the dashboard widget and the
 * Study Planner page (previously each surface ran its own hook
 * instance, so starting the timer on one page showed a fresh 25:00 on
 * the other and navigating away lost the session).
 *
 * The state is a module singleton persisted in localStorage
 * (`fst-campus-pomodoro-v1`, separate from the demo database):
 * - focus / short-break / long-break cycle: after each completed
 *   focus phase a break is prepared (long break after the 4th focus
 *   of the cycle, then the cycle restarts). The next phase is
 *   prepared paused — it never auto-starts, and no browser
 *   notification is sent.
 * - a running timer stores its wall-clock end (`endsAt`), so leaving
 *   the page, reloading, or a throttled background tab does not drift
 *   the countdown; if the end passed while away, the phase completes
 *   on return (a focus session is recorded then, dated the return
 *   day) and the next phase waits paused.
 * - a completed focus phase records exactly one study session,
 *   against the task the user explicitly selected (shared selection)
 *   or unattributed (`taskId: null`) — never an arbitrary task
 *   (Phase 0, D5). Breaks and skipped phases record nothing.
 * - durations are configurable (focus 1–120 min, breaks 1–60 min);
 *   the 15/25/50 presets set the focus duration.
 *
 * This is local demo state only: no server, no real notification, no
 * cross-device sync. Another tab of the same browser follows via the
 * `storage` event; completion is claimed by re-reading the persisted
 * state before recording, so two tabs do not double-record in
 * practice (localStorage offers no atomic compare-and-swap, so this
 * is a best-effort guard, not a lock).
 */
const STORAGE_KEY = 'fst-campus-pomodoro-v1'
const FOCUS_PER_CYCLE = 4

interface PomodoroState {
  phase: PomodoroPhase
  focusMinutes: number
  shortBreakMinutes: number
  longBreakMinutes: number
  /** Seconds left when paused / prepared. */
  remainingSeconds: number
  running: boolean
  /** Epoch ms when the running phase ends; null when not running. */
  endsAt: number | null
  /** Started since last reset/phase change (Démarrer vs Reprendre). */
  started: boolean
  /** Phase that just completed, for the honest completion message. */
  lastCompleted: PomodoroPhase | null
  /** Completed focus phases in the current cycle (0–3). */
  focusInCycle: number
  /** Explicitly selected task for attribution, '' = none. */
  taskId: string
}

const defaultState = (): PomodoroState => ({
  phase: 'focus',
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  remainingSeconds: 25 * 60,
  running: false,
  endsAt: null,
  started: false,
  lastCompleted: null,
  focusInCycle: 0,
  taskId: '',
})

function phaseMinutes(state: PomodoroState, phase: PomodoroPhase): number {
  if (phase === 'focus') return state.focusMinutes
  if (phase === 'shortBreak') return state.shortBreakMinutes
  return state.longBreakMinutes
}

function clampMinutes(value: number, max: number): number {
  if (!Number.isFinite(value)) return 1
  return Math.min(max, Math.max(1, Math.round(value)))
}

function sanitize(raw: Partial<PomodoroState>): PomodoroState {
  const base = defaultState()
  const phase: PomodoroPhase =
    raw.phase === 'shortBreak' || raw.phase === 'longBreak'
      ? raw.phase
      : 'focus'
  const state: PomodoroState = {
    phase,
    focusMinutes: clampMinutes(raw.focusMinutes ?? base.focusMinutes, 120),
    shortBreakMinutes: clampMinutes(
      raw.shortBreakMinutes ?? base.shortBreakMinutes,
      60,
    ),
    longBreakMinutes: clampMinutes(
      raw.longBreakMinutes ?? base.longBreakMinutes,
      60,
    ),
    remainingSeconds: Math.max(
      0,
      Math.round(raw.remainingSeconds ?? base.remainingSeconds),
    ),
    running: raw.running === true && typeof raw.endsAt === 'number',
    endsAt: typeof raw.endsAt === 'number' ? raw.endsAt : null,
    started: raw.started === true,
    lastCompleted:
      raw.lastCompleted === 'focus' ||
      raw.lastCompleted === 'shortBreak' ||
      raw.lastCompleted === 'longBreak'
        ? raw.lastCompleted
        : null,
    focusInCycle: Math.min(
      FOCUS_PER_CYCLE - 1,
      Math.max(0, Math.round(raw.focusInCycle ?? 0)),
    ),
    taskId: typeof raw.taskId === 'string' ? raw.taskId : '',
  }
  if (!state.running) state.endsAt = null
  if (state.remainingSeconds === 0 && !state.running) {
    state.remainingSeconds = phaseMinutes(state, state.phase) * 60
  }
  return state
}

function readPersisted(): PomodoroState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return sanitize(JSON.parse(raw) as Partial<PomodoroState>)
  } catch {
    return null
  }
}

let state: PomodoroState = defaultState()
let loaded = false
const listeners = new Set<() => void>()
let intervalId: number | null = null

function persist(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Storage unavailable (private mode quota etc.): the timer keeps
    // working in memory for this tab; nothing else to do honestly.
  }
}

function emit(): void {
  listeners.forEach((listener) => listener())
}

function setState(next: PomodoroState): void {
  state = next
  persist()
  syncInterval()
  emit()
}

function remainingNow(): number {
  if (state.running && state.endsAt !== null) {
    return Math.max(0, Math.ceil((state.endsAt - Date.now()) / 1000))
  }
  return state.remainingSeconds
}

/** Next phase after `phase` completes (or is skipped). */
function advance(from: PomodoroState): PomodoroState {
  if (from.phase === 'focus') {
    const doneInCycle = from.focusInCycle + 1
    const nextPhase: PomodoroPhase =
      doneInCycle >= FOCUS_PER_CYCLE ? 'longBreak' : 'shortBreak'
    return {
      ...from,
      phase: nextPhase,
      focusInCycle: doneInCycle >= FOCUS_PER_CYCLE ? 0 : doneInCycle,
      remainingSeconds: phaseMinutes(from, nextPhase) * 60,
      running: false,
      endsAt: null,
      started: false,
    }
  }
  return {
    ...from,
    phase: 'focus',
    remainingSeconds: from.focusMinutes * 60,
    running: false,
    endsAt: null,
    started: false,
  }
}

function completePhase(): void {
  // Claim the completion: if another tab already transitioned the
  // persisted state, adopt it instead of recording a second session.
  const persisted = readPersisted()
  if (
    persisted &&
    (!persisted.running || persisted.endsAt !== state.endsAt)
  ) {
    state = persisted
    syncInterval()
    emit()
    return
  }
  const completed = state.phase
  const minutes = phaseMinutes(state, completed)
  const taskId = state.taskId
  // Transition + persist first, then record synchronously: a reload
  // in between can neither lose nor duplicate the session.
  setState({ ...advance(state), lastCompleted: completed })
  if (completed === 'focus') {
    createRecordImmediate('studySessions', {
      id: createId('sess'),
      taskId: taskId || null,
      minutes,
      date: localTodayIso(),
      kind: 'pomodoro',
    })
  }
}

function tick(): void {
  if (!state.running) return
  if (remainingNow() <= 0) {
    completePhase()
    return
  }
  // Re-render subscribers with the fresh remaining time. Nothing is
  // persisted per second; `endsAt` remains the source of truth.
  state = { ...state, remainingSeconds: remainingNow() }
  emit()
}

function syncInterval(): void {
  if (state.running && intervalId === null) {
    intervalId = window.setInterval(tick, 500)
  } else if (!state.running && intervalId !== null) {
    window.clearInterval(intervalId)
    intervalId = null
  }
}

function ensureLoaded(completeExpired = false): void {
  if (typeof window === 'undefined') return
  if (loaded) {
    // Completion of an expired phase runs from subscribe (effect
    // time), never from getSnapshot during render.
    if (completeExpired && state.running && remainingNow() <= 0) {
      completePhase()
    }
    return
  }
  loaded = true
  const persisted = readPersisted()
  if (persisted) {
    state = persisted
    if (state.running) state = { ...state, remainingSeconds: remainingNow() }
  }
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return
    const next = readPersisted()
    if (!next) return
    state = next.running
      ? { ...next, remainingSeconds: Math.max(0, Math.ceil(((next.endsAt ?? 0) - Date.now()) / 1000)) }
      : next
    syncInterval()
    emit()
  })
  syncInterval()
  // A phase whose end passed while the app was closed completes on
  // first subscription (see above).
  if (completeExpired && state.running && remainingNow() <= 0) {
    completePhase()
  }
}

function subscribe(listener: () => void): () => void {
  ensureLoaded(true)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getSnapshot(): PomodoroState {
  ensureLoaded()
  return state
}

export interface PomodoroTimer {
  phase: PomodoroPhase
  /** Focus duration in minutes (legacy field name). */
  timerDuration: number
  /** Duration of the current phase in minutes. */
  phaseDuration: number
  timerSeconds: number
  timerRunning: boolean
  timerStarted: boolean
  timerDone: boolean
  lastCompleted: PomodoroPhase | null
  focusInCycle: number
  focusPerCycle: number
  focusMinutes: number
  shortBreakMinutes: number
  longBreakMinutes: number
  taskId: string
  setTaskId: (taskId: string) => void
  changeDuration: (minutes: number) => void
  setPhaseDuration: (phase: PomodoroPhase, minutes: number) => void
  resetTimer: () => void
  skipPhase: () => void
  toggleTimer: () => void
}

/**
 * Shared Pomodoro countdown (dashboard widget + Study Planner).
 * Session recording is handled by the shared store itself on focus
 * completion — callers no longer pass an `onComplete` callback, which
 * is what guarantees exactly one recorded session per completion
 * however many surfaces are mounted.
 */
export function usePomodoro(): PomodoroTimer {
  const current = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  // Kept fresh by the store tick while running (see tick()).
  const timerSeconds = current.remainingSeconds

  return {
    phase: current.phase,
    timerDuration: current.focusMinutes,
    phaseDuration: phaseMinutes(current, current.phase),
    timerSeconds,
    timerRunning: current.running,
    timerStarted: current.started,
    timerDone: current.lastCompleted !== null && !current.started,
    lastCompleted: current.lastCompleted,
    focusInCycle: current.focusInCycle,
    focusPerCycle: FOCUS_PER_CYCLE,
    focusMinutes: current.focusMinutes,
    shortBreakMinutes: current.shortBreakMinutes,
    longBreakMinutes: current.longBreakMinutes,
    taskId: current.taskId,
    setTaskId: (taskId) => setState({ ...state, taskId }),
    changeDuration: (minutes) =>
      setPhaseDuration('focus', minutes),
    setPhaseDuration,
    resetTimer: () =>
      setState({
        ...state,
        remainingSeconds: phaseMinutes(state, state.phase) * 60,
        running: false,
        endsAt: null,
        started: false,
        lastCompleted: null,
      }),
    skipPhase: () =>
      // Skipping never records a session and never counts the focus
      // phase toward the cycle.
      setState({ ...advanceSkipping(state), lastCompleted: null }),
    toggleTimer: () => {
      if (state.running) {
        setState({
          ...state,
          remainingSeconds: remainingNow(),
          running: false,
          endsAt: null,
        })
      } else {
        const seconds =
          state.remainingSeconds > 0
            ? state.remainingSeconds
            : phaseMinutes(state, state.phase) * 60
        setState({
          ...state,
          remainingSeconds: seconds,
          running: true,
          endsAt: Date.now() + seconds * 1000,
          started: true,
          lastCompleted: null,
        })
      }
    },
  }
}

function setPhaseDuration(phase: PomodoroPhase, minutes: number): void {
  const clamped = clampMinutes(minutes, phase === 'focus' ? 120 : 60)
  const next: PomodoroState = {
    ...state,
    focusMinutes: phase === 'focus' ? clamped : state.focusMinutes,
    shortBreakMinutes:
      phase === 'shortBreak' ? clamped : state.shortBreakMinutes,
    longBreakMinutes:
      phase === 'longBreak' ? clamped : state.longBreakMinutes,
  }
  // Changing the current phase's duration restarts that phase paused
  // (previous preset behaviour); other phases keep their progress.
  if (phase === state.phase) {
    next.remainingSeconds = clamped * 60
    next.running = false
    next.endsAt = null
    next.started = false
    next.lastCompleted = null
  }
  setState(next)
}

function advanceSkipping(from: PomodoroState): PomodoroState {
  if (from.phase === 'focus') {
    const nextPhase: PomodoroPhase =
      from.focusInCycle + 1 >= FOCUS_PER_CYCLE ? 'longBreak' : 'shortBreak'
    return {
      ...from,
      phase: nextPhase,
      remainingSeconds: phaseMinutes(from, nextPhase) * 60,
      running: false,
      endsAt: null,
      started: false,
    }
  }
  return {
    ...from,
    phase: 'focus',
    remainingSeconds: from.focusMinutes * 60,
    running: false,
    endsAt: null,
    started: false,
  }
}
