import { formatTimer } from '../../features/demo/usePomodoro'

const SIZE = 168
const STROKE = 10
const RADIUS = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/**
 * Circular Pomodoro display: the remaining time inside a progress ring.
 * Shared by the Study Planner page and the dashboard Pomodoro widget so
 * the timer looks the same in both places.
 */
export function PomodoroRing({
  seconds,
  totalSeconds,
}: {
  seconds: number
  totalSeconds: number
}) {
  const fraction =
    totalSeconds > 0 ? Math.max(0, Math.min(1, seconds / totalSeconds)) : 0
  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: SIZE, height: SIZE }}
      role="timer"
      aria-label={formatTimer(seconds)}
    >
      <svg
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          className="stroke-campus-navy/10"
        />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
          className="stroke-campus-teal transition-all duration-500"
        />
      </svg>
      <p
        className="absolute text-4xl font-bold tabular-nums tracking-tight text-campus-navy"
        aria-live="polite"
      >
        {formatTimer(seconds)}
      </p>
    </div>
  )
}
