/**
 * Shared module ids and phases for the module registry
 * (`config/modules.ts`) and the demo registry (`features/demo/modules.ts`).
 *
 * The module titles and descriptions themselves live in the demo copy
 * (`features/i18n/demoTranslations.ts`, one section per module, reached
 * through each demo module's `copyKey`): the `moduleTranslations` /
 * `modulePhaseTranslations` copy tables that used to live here were only
 * read by the deprecated `RoleDashboardPage` and were removed with it
 * during the finalization cleanup (5 December 2026).
 */

export type CampusModuleId =
  | 'resources'
  | 'exams'
  | 'timetable'
  | 'results'
  | 'announcements'
  | 'documents'
  | 'structure'
  | 'lostFound'
  | 'internships'
  | 'clubs'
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

export type ModulePhase = 1 | 2 | 3 | 4
