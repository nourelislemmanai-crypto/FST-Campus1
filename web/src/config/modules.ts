import type { ComponentType } from 'react'
import {
  BookOpenIcon,
  BriefcaseIcon,
  CalendarIcon,
  FileTextIcon,
  GraduationCapIcon,
  MapPinIcon,
  MegaphoneIcon,
  SearchIcon,
  UsersIcon,
  type IconProps,
} from '../components/ui/icons'
import type {
  CampusModuleId,
  ModulePhase,
} from '../features/i18n/moduleTranslations'
import type { UserRole } from '../types/database'

export type ModulePriority = 'high' | 'medium' | 'later'

export interface CampusModuleDefinition {
  id: CampusModuleId
  icon: ComponentType<IconProps>
  roles: UserRole[]
  phase: ModulePhase
  priority: ModulePriority
}

/**
 * Frontend-only registry for the future FST Campus modules.
 *
 * A module listed here is a planning entry, not an implemented feature.
 * When a module is approved, its route, page and data access layer should be
 * added next to this definition so navigation and permissions stay aligned.
 */
export const campusModules: CampusModuleDefinition[] = [
  {
    id: 'announcements',
    icon: MegaphoneIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 1,
    priority: 'high',
  },
  {
    id: 'documents',
    icon: FileTextIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 1,
    priority: 'high',
  },
  {
    id: 'campusMap',
    icon: MapPinIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 1,
    priority: 'medium',
  },
  {
    id: 'resources',
    icon: BookOpenIcon,
    roles: ['student', 'teacher'],
    phase: 2,
    priority: 'high',
  },
  {
    id: 'timetable',
    icon: CalendarIcon,
    roles: ['student', 'teacher'],
    phase: 2,
    priority: 'high',
  },
  {
    id: 'results',
    icon: GraduationCapIcon,
    roles: ['student', 'teacher'],
    phase: 2,
    priority: 'high',
  },
  {
    id: 'exams',
    icon: FileTextIcon,
    roles: ['student', 'teacher'],
    phase: 2,
    priority: 'medium',
  },
  {
    id: 'lostFound',
    icon: SearchIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 4,
    priority: 'later',
  },
  {
    id: 'internships',
    icon: BriefcaseIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 4,
    priority: 'later',
  },
  {
    id: 'clubs',
    icon: UsersIcon,
    roles: ['student', 'teacher', 'admin'],
    phase: 4,
    priority: 'later',
  },
]

export function modulesForRole(role: UserRole): CampusModuleDefinition[] {
  return campusModules
    .filter((module) => module.roles.includes(role))
    .sort((left, right) => left.phase - right.phase)
}
