import type {
  CalendarEvent,
  CalendarEventKind,
  CalendarEventSource,
  CampusEvent,
  LocalizedText,
  StudyTask,
} from './types'

export interface CalendarItem {
  id: string
  title: LocalizedText
  description: LocalizedText
  date: string
  kind: CalendarEventKind
  source: CalendarEventSource
  sourceId?: string
  location?: string
}

export function manualEventToItem(event: CalendarEvent): CalendarItem {
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    date: event.date,
    kind: event.kind,
    source: event.source,
    sourceId: event.sourceId,
    location: event.location,
  }
}

/** A study task deadline becomes a calendar item (demo data). */
export function taskToItem(task: StudyTask): CalendarItem {
  return {
    id: `task-${task.id}`,
    title: { fr: task.title, ar: task.title },
    description: { fr: '', ar: '' },
    date: task.dueDate,
    kind: 'deadline',
    source: 'task',
    sourceId: task.id,
  }
}

/** A club event becomes a calendar item (demo data). */
export function clubEventToItem(event: CampusEvent): CalendarItem {
  return {
    id: `event-${event.id}`,
    title: event.title,
    description: event.description,
    date: event.date,
    kind: 'event',
    source: 'event',
    sourceId: event.id,
    location: event.location,
  }
}

/**
 * Merge the manual demo calendar events with the deadlines derived from
 * study tasks and the dates of club events, sorted by date. Exam papers
 * have no date in the demo (only a year), so they cannot be placed on a
 * calendar; the demo exam sessions come from the manual `calendarEvents`
 * collection, explicitly labelled as examples.
 */
export function mergeCalendarItems(
  manualEvents: CalendarEvent[],
  tasks: StudyTask[],
  clubEvents: CampusEvent[],
): CalendarItem[] {
  return [
    ...manualEvents.map(manualEventToItem),
    ...tasks.filter((task) => !task.done).map(taskToItem),
    ...clubEvents.map(clubEventToItem),
  ].sort((left, right) => left.date.localeCompare(right.date))
}

export function upcomingItems(
  items: CalendarItem[],
  fromDate: string,
  limit: number,
): CalendarItem[] {
  return items
    .filter((item) => item.date >= fromDate)
    .sort((left, right) => left.date.localeCompare(right.date))
    .slice(0, limit)
}
