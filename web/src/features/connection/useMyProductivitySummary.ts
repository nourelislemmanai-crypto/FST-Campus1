import { useEffect, useState } from 'react'
import { useAuth } from '../auth'
import {
  getMyProductivityProgress,
  listDerivedCalendarSources,
  mergeDerivedCalendarItems,
  type DerivedCalendarItem,
} from './productivityService'

/** Summary for dashboard stat cards in real mode (own data only). */
export function useMyProductivitySummary() {
  const { session, profile } = useAuth()
  const userId = profile?.id ?? session?.user.id ?? null
  const [summary, setSummary] = useState<{
    tasksOpen: number
    tasksDone: number
    tasksTotal: number
    nextExam: DerivedCalendarItem | null
  } | null>(null)
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    void (async () => {
      const [progressR, sourcesR] = await Promise.all([
        getMyProductivityProgress(),
        listDerivedCalendarSources(userId),
      ])
      if (cancelled) return
      const from = new Date()
      const to = new Date(from)
      to.setDate(to.getDate() + 365)
      const exams = sourcesR.data
        ? mergeDerivedCalendarItems(sourcesR.data, from, to).filter(
            (item) => item.source === 'exam_paper',
          )
        : []
      setSummary({
        tasksOpen: progressR.data?.tasks_open ?? 0,
        tasksDone: progressR.data?.tasks_done ?? 0,
        tasksTotal: progressR.data?.tasks_total ?? 0,
        nextExam: exams[0] ?? null,
      })
    })()
    return () => {
      cancelled = true
    }
  }, [userId])
  return summary
}
