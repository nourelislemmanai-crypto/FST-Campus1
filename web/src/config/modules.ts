import type { ComponentType } from 'react'
import {
  BellIcon,
  BookOpenIcon,
  BriefcaseIcon,
  CalendarIcon,
  FileTextIcon,
  GraduationCapIcon,
  HeartIcon,
  InfoIcon,
  MailIcon,
  MapPinIcon,
  MegaphoneIcon,
  SearchIcon,
  SparklesIcon,
  TimerIcon,
  UsersIcon,
  type IconProps,
} from '../components/ui/icons'
import type {
  CampusModuleId,
  ModulePhase,
} from '../features/i18n/moduleTranslations'
import type { UserRole } from '../types/database'

export type ModulePriority = 'high' | 'medium' | 'later'

/**
 * Implementation status of a module.
 * - 'frontend-only': a real frontend route exists and works with demo
 *   data stored in localStorage (features/demo). It is NOT Supabase-backed:
 *   no table, no RLS, no real account is involved. The route is a demo
 *   route (/modules/*) unless stated otherwise (announcements also has
 *   the real routes /annonces, /espace/enseignant/annonces and
 *   /espace/administration/annonces, whose service is guarded by
 *   supabaseConfigError and falls back to demo data while Supabase is
 *   unconfigured).
 * - 'planning': no route yet, planning entry only.
 */
export type ModuleStatus = 'frontend-only' | 'planning'

export interface CampusModuleDefinition {
  id: CampusModuleId
  icon: ComponentType<IconProps>
  roles: UserRole[]
  phase: ModulePhase
  priority: ModulePriority
  status: ModuleStatus
  /** Real route when one exists (demo route for campusMap for now). */
  path?: string
}

/**
 * Frontend-only registry for the future FSTSBZ Campus modules.
 *
 * A module listed here is a planning entry, not an implemented feature,
 * unless its status is 'frontend-only'. When a module is approved, its
 * route, page and data access layer should be added next to this
 * definition so navigation and permissions stay aligned.
 *
 * Ids are shared with the demo registry (features/demo/modules.ts):
 * the campus map uses the single id 'campusMap' in both registries,
 * with path /modules/map (demo route until a real map route exists).
 */
export const campusModules: CampusModuleDefinition[] = [
  {
    id: 'announcements',
    icon: MegaphoneIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 1,
    priority: 'high',
    status: 'frontend-only',
    path: '/annonces',
  },
  {
    id: 'structure',
    icon: BookOpenIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 1,
    priority: 'high',
    status: 'frontend-only',
    path: '/modules/structure',
  },
  {
    id: 'documents',
    icon: FileTextIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 1,
    priority: 'high',
    status: 'frontend-only',
    path: '/modules/documents',
  },
  {
    id: 'campusMap',
    icon: MapPinIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 1,
    priority: 'medium',
    status: 'frontend-only',
    path: '/modules/map',
  },
  {
    id: 'resources',
    icon: BookOpenIcon,
    roles: ['student', 'teacher'],
    phase: 2,
    priority: 'high',
    status: 'frontend-only',
    path: '/modules/resources',
  },
  {
    id: 'timetable',
    icon: CalendarIcon,
    roles: ['student', 'teacher'],
    phase: 2,
    priority: 'high',
    status: 'frontend-only',
    path: '/modules/timetable',
  },
  {
    id: 'results',
    icon: GraduationCapIcon,
    roles: ['student', 'teacher'],
    phase: 2,
    priority: 'high',
    status: 'frontend-only',
    path: '/modules/results',
  },
  {
    id: 'exams',
    icon: FileTextIcon,
    roles: ['student', 'teacher'],
    phase: 2,
    priority: 'medium',
    status: 'frontend-only',
    path: '/modules/exams',
  },
  {
    id: 'lostFound',
    icon: SearchIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 4,
    priority: 'later',
    status: 'frontend-only',
    path: '/modules/lost-found',
  },
  {
    id: 'internships',
    icon: BriefcaseIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 4,
    priority: 'later',
    status: 'frontend-only',
    path: '/modules/internships',
  },
  {
    id: 'clubs',
    icon: UsersIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 4,
    priority: 'later',
    status: 'frontend-only',
    path: '/modules/clubs',
  },
  {
    id: 'assistant',
    icon: SparklesIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 4,
    priority: 'later',
    status: 'frontend-only',
    path: '/modules/assistant',
  },
  {
    id: 'planner',
    icon: TimerIcon,
    roles: ['student'],
    phase: 3,
    priority: 'high',
    status: 'frontend-only',
    path: '/modules/planner',
  },
  {
    id: 'notes',
    icon: FileTextIcon,
    roles: ['student', 'teacher'],
    phase: 3,
    priority: 'medium',
    status: 'frontend-only',
    path: '/modules/notes',
  },
  {
    id: 'flashcards',
    icon: GraduationCapIcon,
    roles: ['student', 'teacher'],
    phase: 3,
    priority: 'medium',
    status: 'frontend-only',
    path: '/modules/flashcards',
  },
  {
    id: 'calendar',
    icon: CalendarIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 3,
    priority: 'high',
    status: 'frontend-only',
    path: '/modules/calendrier',
  },
  {
    id: 'services',
    icon: InfoIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 4,
    priority: 'medium',
    status: 'frontend-only',
    path: '/modules/services',
  },
  {
    id: 'community',
    icon: UsersIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 3,
    priority: 'medium',
    status: 'frontend-only',
    path: '/modules/community',
  },
  {
    id: 'messages',
    icon: MailIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 3,
    priority: 'high',
    status: 'frontend-only',
    path: '/modules/messages',
  },
  {
    id: 'notifications',
    icon: BellIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 3,
    priority: 'medium',
    status: 'frontend-only',
    path: '/modules/notifications',
  },
  {
    id: 'favourites',
    icon: HeartIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 3,
    priority: 'medium',
    status: 'frontend-only',
    path: '/modules/favoris',
  },
]
