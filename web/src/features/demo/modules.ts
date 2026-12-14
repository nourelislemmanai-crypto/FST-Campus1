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
} from '../../components/ui/icons'

export type DemoModuleId =
  | 'announcements'
  | 'structure'
  | 'documents'
  | 'timetable'
  | 'resources'
  | 'results'
  | 'exams'
  | 'lostFound'
  | 'internships'
  | 'clubs'
  // Single shared id with the main registry (config/modules.ts):
  // the campus map is 'campusMap' everywhere, path /modules/map.
  | 'campusMap'
  | 'assistant'
  | 'planner'
  | 'notes'
  | 'flashcards'
  | 'calendar'
  | 'services'
  | 'community'
  | 'messages'
  | 'notifications'
  | 'favourites'
  | 'directory'

// Only the module sections have title/description; other DemoTranslation
// sections (dashboards, courses, …) are not module copy and must stay out
// of this union, or copy[module.copyKey].title stops type-checking.
type ModuleCopyKey =
  | 'announcements'
  | 'structure'
  | 'documents'
  | 'timetable'
  | 'resources'
  | 'results'
  | 'exams'
  | 'lostFound'
  | 'internships'
  | 'clubs'
  | 'map'
  | 'assistant'
  | 'planner'
  | 'notes'
  | 'flashcards'
  | 'calendar'
  | 'services'
  | 'community'
  | 'messages'
  | 'notifications'
  | 'favourites'
  | 'directory'

export interface DemoModuleDefinition {
  id: DemoModuleId
  path: string
  icon: ComponentType<IconProps>
  copyKey: ModuleCopyKey
}

export const demoModules: DemoModuleDefinition[] = [
  {
    id: 'announcements',
    path: '/modules/announcements',
    icon: MegaphoneIcon,
    copyKey: 'announcements',
  },
  {
    id: 'structure',
    path: '/modules/structure',
    icon: BookOpenIcon,
    copyKey: 'structure',
  },
  {
    id: 'documents',
    path: '/modules/documents',
    icon: FileTextIcon,
    copyKey: 'documents',
  },
  {
    id: 'timetable',
    path: '/modules/timetable',
    icon: CalendarIcon,
    copyKey: 'timetable',
  },
  {
    id: 'resources',
    path: '/modules/resources',
    icon: BookOpenIcon,
    copyKey: 'resources',
  },
  {
    id: 'results',
    path: '/modules/results',
    icon: GraduationCapIcon,
    copyKey: 'results',
  },
  {
    id: 'exams',
    path: '/modules/exams',
    icon: FileTextIcon,
    copyKey: 'exams',
  },
  {
    id: 'lostFound',
    path: '/modules/lost-found',
    icon: SearchIcon,
    copyKey: 'lostFound',
  },
  {
    id: 'internships',
    path: '/modules/internships',
    icon: BriefcaseIcon,
    copyKey: 'internships',
  },
  {
    id: 'clubs',
    path: '/modules/clubs',
    icon: UsersIcon,
    copyKey: 'clubs',
  },
  {
    id: 'campusMap',
    path: '/modules/map',
    icon: MapPinIcon,
    copyKey: 'map',
  },
  {
    id: 'assistant',
    path: '/modules/assistant',
    icon: SparklesIcon,
    copyKey: 'assistant',
  },
  {
    id: 'planner',
    path: '/modules/planner',
    icon: TimerIcon,
    copyKey: 'planner',
  },
  {
    id: 'notes',
    path: '/modules/notes',
    icon: FileTextIcon,
    copyKey: 'notes',
  },
  {
    id: 'flashcards',
    path: '/modules/flashcards',
    icon: GraduationCapIcon,
    copyKey: 'flashcards',
  },
  {
    id: 'calendar',
    path: '/modules/calendrier',
    icon: CalendarIcon,
    copyKey: 'calendar',
  },
  {
    id: 'services',
    path: '/modules/services',
    icon: InfoIcon,
    copyKey: 'services',
  },
  {
    id: 'community',
    path: '/modules/community',
    icon: UsersIcon,
    copyKey: 'community',
  },
  {
    id: 'messages',
    path: '/modules/messages',
    icon: MailIcon,
    copyKey: 'messages',
  },
  {
    id: 'notifications',
    path: '/modules/notifications',
    icon: BellIcon,
    copyKey: 'notifications',
  },
  {
    id: 'directory',
    path: '/modules/annuaire',
    icon: UsersIcon,
    copyKey: 'directory',
  },
  {
    id: 'favourites',
    path: '/modules/favoris',
    icon: HeartIcon,
    copyKey: 'favourites',
  },
]
