import { useCallback, useEffect, useRef, useState } from 'react'

export const pomodoroDurations = [15, 25, 50] as const

export function formatTimer(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export interface PomodoroTimer {
  timerDuration: number
  timerSeconds: number
  timerRunning: boolean
  /** True once the timer has been started since the last reset / duration
   * change / completion: it distinguishes "Démarrer" (never started)
   * from "Reprendre" (paused mid-session). See QA B3. */
  timerStarted: boolean
  timerDone: boolean
  changeDuration: (minutes: number) => void
  resetTimer: () => void
  toggleTimer: () => void
}

/**
 * Shared Pomodoro countdown, used by the Study Planner page and by the
 * dashboard Pomodoro widget. The timer is local only; when a session
 * completes, `onComplete` receives the session length in minutes so the
 * caller can record a study session (the hook itself stores nothing).
 */
export function usePomodoro(
  onComplete?: (minutes: number) => void,
): PomodoroTimer {
  const [timerDuration, setTimerDuration] = useState<number>(25)
  const [timerSeconds, setTimerSeconds] = useState(25 * 60)
  const [timerRunning, setTimerRunning] = useState(false)
  const [timerDone, setTimerDone] = useState(false)
  const [timerStarted, setTimerStarted] = useState(false)
  const secondsRef = useRef(25 * 60)
  const onCompleteRef = useRef(onComplete)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  const completeTimer = useCallback(() => {
    setTimerRunning(false)
    setTimerDone(true)
    setTimerStarted(false)
    onCompleteRef.current?.(timerDuration)
    secondsRef.current = timerDuration * 60
    setTimerSeconds(timerDuration * 60)
  }, [timerDuration])

  useEffect(() => {
    if (!timerRunning) return
    const id = window.setInterval(() => {
      secondsRef.current -= 1
      setTimerSeconds(secondsRef.current)
      if (secondsRef.current <= 0) {
        window.clearInterval(id)
        completeTimer()
      }
    }, 1000)
    return () => window.clearInterval(id)
  }, [timerRunning, completeTimer])

  const changeDuration = useCallback((minutes: number) => {
    setTimerDuration(minutes)
    setTimerRunning(false)
    secondsRef.current = minutes * 60
    setTimerSeconds(minutes * 60)
    setTimerDone(false)
    setTimerStarted(false)
  }, [])

  const resetTimer = useCallback(() => {
    setTimerRunning(false)
    secondsRef.current = timerDuration * 60
    setTimerSeconds(timerDuration * 60)
    setTimerDone(false)
    setTimerStarted(false)
  }, [timerDuration])

  const toggleTimer = useCallback(() => {
    setTimerDone(false)
    if (!timerRunning) {
      setTimerStarted(true)
    }
    setTimerRunning((running) => !running)
  }, [timerRunning])

  return {
    timerDuration,
    timerSeconds,
    timerRunning,
    timerStarted,
    timerDone,
    changeDuration,
    resetTimer,
    toggleTimer,
  }
}
