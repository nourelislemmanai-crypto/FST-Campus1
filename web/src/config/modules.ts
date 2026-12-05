import type { ComponentType } from 'react'
import {
  BellIcon,
  BookOpenIcon,
  BriefcaseIcon,
  CalendarIcon,
  FileTextIcon,
  GraduationCapIcon,
  HeartIcon,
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
 *   data (no backend yet).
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
 * Frontend-only registry for the future FST Campus modules.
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
    status: 'planning',
  },
  {
    id: 'documents',
    icon: FileTextIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 1,
    priority: 'high',
    status: 'planning',
  },
  {
    id: 'campusMap',
    icon: MapPinIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 1,
    priority: 'medium',
    status: 'planning',
    path: '/modules/map',
  },
  {
    id: 'resources',
    icon: BookOpenIcon,
    roles: ['student', 'teacher'],
    phase: 2,
    priority: 'high',
    status: 'planning',
  },
  {
    id: 'timetable',
    icon: CalendarIcon,
    roles: ['student', 'teacher'],
    phase: 2,
    priority: 'high',
    status: 'planning',
  },
  {
    id: 'results',
    icon: GraduationCapIcon,
    roles: ['student', 'teacher'],
    phase: 2,
    priority: 'high',
    status: 'planning',
  },
  {
    id: 'exams',
    icon: FileTextIcon,
    roles: ['student', 'teacher'],
    phase: 2,
    priority: 'medium',
    status: 'planning',
  },
  {
    id: 'lostFound',
    icon: SearchIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 4,
    priority: 'later',
    status: 'planning',
  },
  {
    id: 'internships',
    icon: BriefcaseIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 4,
    priority: 'later',
    status: 'planning',
  },
  {
    id: 'clubs',
    icon: UsersIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 4,
    priority: 'later',
    status: 'planning',
  },
  {
    id: 'assistant',
    icon: SparklesIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 4,
    priority: 'later',
    status: 'planning',
  },
  {
    id: 'planner',
    icon: TimerIcon,
    roles: ['student'],
    phase: 3,
    priority: 'high',
    status: 'planning',
    path: '/modules/planner',
  },
  {
    id: 'community',
    icon: UsersIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 3,
    priority: 'medium',
    status: 'planning',
    path: '/modules/community',
  },
  {
    id: 'messages',
    icon: MailIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 3,
    priority: 'high',
    status: 'planning',
    path: '/modules/messages',
  },
  {
    id: 'notifications',
    icon: BellIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 3,
    priority: 'medium',
    status: 'planning',
    path: '/modules/notifications',
  },
  {
    id: 'favourites',
    icon: HeartIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 3,
    priority: 'medium',
    status: 'planning',
    path: '/modules/favoris',
  },
]

export function modulesForRole(role: UserRole): CampusModuleDefinition[] {
  return campusModules
    .filter((module) => module.roles.includes(role))
    .sort((left, right) => left.phase - right.phase)
}
