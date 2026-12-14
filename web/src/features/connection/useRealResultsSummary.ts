import { useEffect, useState } from 'react'
import { useAuth } from '../auth'
import { useDemoCopy } from '../demo/useDemoCopy'
import type { GradeAssessmentStatus } from '../../types/database'
import {
  canReviewGrades,
  listAdminAssessments,
  listTeacherAssessments,
  summarizeAssessments,
} from './gradesService'

export interface RealResultsSummary {
  loading: boolean
  drafts: number
  pendingReview: number
  published: number
  total: number
  queue: { id: string; title: string; status: GradeAssessmentStatus }[]
}

const EMPTY: RealResultsSummary = {
  loading: false,
  drafts: 0,
  pendingReview: 0,
  published: 0,
  total: 0,
  queue: [],
}

/**
 * Minimal real wiring for the teacher/admin dashboard results widgets
 * (Lot B): counts and queue come from the same role-scoped queries as
 * the Results page, never from the demo store.
 */
export function useRealResultsSummary(): RealResultsSummary {
  const { session, profile, role, adminPermissions } = useAuth()
  const { language } = useDemoCopy()
  const userId = profile?.id ?? session?.user.id ?? null
  const active = userId !== null && (role === 'teacher' || role === 'admin')
  const [summary, setSummary] = useState<RealResultsSummary>({
    ...EMPTY,
    loading: true,
  })

  useEffect(() => {
    if (!active || !userId) return
    let cancelled = false
    void (async () => {
      const result =
        role === 'admin' && canReviewGrades(role, adminPermissions)
          ? await listAdminAssessments()
          : await listTeacherAssessments(userId)
      if (cancelled) return
      const assessments = result.error ? [] : (result.data ?? [])
      const counts = summarizeAssessments(assessments)
      setSummary({
        loading: false,
        drafts: counts.drafts,
        pendingReview: counts.pendingReview,
        published: counts.published,
        total: counts.total,
        queue: assessments
          .filter((item) =>
            ['submitted', 'under_review', 'approved'].includes(item.status),
          )
          .slice(0, 4)
          .map((item) => ({
            id: item.id,
            title: language === 'ar' ? item.title_ar : item.title_fr,
            status: item.status,
          })),
      })
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, role, active])

  return active ? summary : EMPTY
}
