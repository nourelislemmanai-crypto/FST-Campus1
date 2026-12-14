import { useEffect, useState } from 'react'
import { useAuth } from '../auth'
import type {
  AcademicAnnouncement,
  AcademicResource,
  AcademicSubject,
  ExamPaper,
} from '../../types/database'
import {
  listExamPapers,
  listMyTaughtSubjectIds,
  listResources,
  listSubjects,
} from './academicService'
import { listRealAnnouncements } from './announcementsService'
import {
  searchDirectory,
  type PublicProfile,
} from './directoryService'
import { isRealModule } from './cutover'

export interface RealDashboardData {
  loading: boolean
  announcements: AcademicAnnouncement[]
  subjects: AcademicSubject[]
  resources: AcademicResource[]
  exams: ExamPaper[]
  taughtSubjectIds: string[]
  directoryTotal: number
  directoryProfiles: PublicProfile[]
}

const EMPTY: RealDashboardData = {
  loading: false,
  announcements: [],
  subjects: [],
  resources: [],
  exams: [],
  taughtSubjectIds: [],
  directoryTotal: 0,
  directoryProfiles: [],
}

/**
 * Lot H: real dashboard data (published content + own taught
 * subjects + privacy-filtered directory). Inactive in demo mode so
 * demo dashboards keep reading the labelled demo store only.
 */
export function useRealDashboardData(): RealDashboardData {
  const { profile, role } = useAuth()
  const active = isRealModule('auth') && profile !== null
  const userId = profile?.id ?? null
  const [data, setData] = useState<RealDashboardData>({
    ...EMPTY,
    loading: true,
  })

  useEffect(() => {
    if (!active || !userId) return
    let cancelled = false
    void (async () => {
      const [ann, subj, res, exams, taught, directory] = await Promise.all([
        listRealAnnouncements(),
        listSubjects(),
        listResources(),
        listExamPapers(),
        role === 'teacher'
          ? listMyTaughtSubjectIds(userId)
          : Promise.resolve({ data: [] as string[], error: null }),
        role === 'admin'
          ? searchDirectory({ limit: 10 })
          : Promise.resolve({ data: null, error: null }),
      ])
      if (cancelled) return
      setData({
        loading: false,
        announcements: ann.data ?? [],
        subjects: subj.data ?? [],
        resources: res.data ?? [],
        exams: exams.data ?? [],
        taughtSubjectIds: taught.data ?? [],
        directoryTotal: directory.data?.totalCount ?? 0,
        directoryProfiles: directory.data?.profiles ?? [],
      })
    })()
    return () => {
      cancelled = true
    }
  }, [active, userId, role])

  return active ? data : EMPTY
}
