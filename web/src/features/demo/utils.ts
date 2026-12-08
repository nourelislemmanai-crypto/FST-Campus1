import type { Language } from '../i18n/translations'
import type { LocalizedText } from './types'

export function pick(text: LocalizedText, language: Language): string {
  return text[language]
}

export function formatDate(
  iso: string,
  language: Language,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' },
): string {
  // Accepte une date seule (legacy, midi local pour éviter les
  // décalages de fuseau) comme un horodatage ISO complet (Lot 4).
  const date = new Date(iso.includes('T') ? iso : `${iso}T12:00:00`)
  if (Number.isNaN(date.getTime())) {
    return iso
  }
  return new Intl.DateTimeFormat(
    language === 'ar' ? 'ar-TN' : 'fr-FR',
    options,
  ).format(date)
}

/** Date + heure localisées (horodatage complet messagerie, L4.3). */
export function formatDateTime(iso: string, language: Language): string {
  return formatDate(iso, language, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export function formatNumber(value: number, language: Language): string {
  return new Intl.NumberFormat(language === 'ar' ? 'ar-TN' : 'fr-FR', {
    maximumFractionDigits: 2,
  }).format(value)
}

/**
 * Local calendar date as YYYY-MM-DD. `toISOString().slice(0, 10)` is
 * the UTC date and is off by one near local midnight (Lot 6 fix for
 * task due dates, calendar "today" and record dates).
 */
export function localTodayIso(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Whole calendar days from `todayIso` to `dueIso` (both YYYY-MM-DD):
 * negative = overdue, 0 = due today. Date-only arithmetic in UTC so
 * time-of-day and DST never shift the result (the previous
 * noon-vs-midnight computation reported yesterday as "due today").
 */
export function isoDaysUntil(dueIso: string, todayIso: string): number {
  const due = Date.parse(`${dueIso}T00:00:00Z`)
  const today = Date.parse(`${todayIso}T00:00:00Z`)
  if (Number.isNaN(due) || Number.isNaN(today)) return 0
  return Math.round((due - today) / 86_400_000)
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/**
 * Localised header/footer lines for a downloaded demo file. The caller
 * passes them from the demo copy (`copy.common.demoFile*`) so the file
 * follows the current language instead of hard-coding French.
 *
 * Honesty rule (Phase 0, D1): this helper ALWAYS generates a plain-text
 * demo summary (`-demo.txt`). It never returns the original file, so no
 * caller may label its button as a download of the original document
 * (PDF or otherwise): buttons must say it is a demo text summary.
 */
export interface DemoFileNotice {
  header: string
  footer: string[]
}

/**
 * Normalise a download filename to pure ASCII (LOT1-NEW-01 / QA-D01-01):
 * Chrome falls back to the generic name `download` when the `download`
 * attribute of an anchor contains a non-ASCII character — e.g. « é » in
 * a slug derived from a French title. The Lot 1 QA proved this with a
 * blob probe: the same code with the same 2 s deferred revoke landed
 * correctly for an ASCII name and as `download` for the accented name,
 * so the revoke timing was not (or not only) the cause. Strip accents
 * (NFD + combining marks) and drop any remaining non-ASCII character;
 * the result always ends with `-demo.txt`.
 */
function toAsciiFileName(fileName: string): string {
  const base = fileName.replace(/\.[^.]+$/, '')
  const ascii = base
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, '')
  return `${ascii || 'demo'}-demo.txt`
}

export function downloadDemoFile(
  fileName: string,
  title: string,
  lines: string[],
  notice: DemoFileNotice,
): void {
  const content = [
    notice.header,
    '='.repeat(notice.header.length),
    '',
    title,
    '',
    ...lines,
    '',
    ...notice.footer,
  ].join('\n')

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = toAsciiFileName(fileName)
  document.body.append(link)
  link.click()
  link.remove()
  // Do NOT revoke synchronously: Chrome may not have resolved the
  // filename yet and falls back to `download` (QA-D01-01 — 2 of the 4
  // download surfaces). Keep the object URL alive 2 s. Note the 2 s
  // revoke alone was NOT sufficient: the Lot 1 QA proved by blob probe
  // that a non-ASCII character in the filename is the root cause, which
  // is why the name is normalised to ASCII above (LOT1-NEW-01).
  window.setTimeout(() => URL.revokeObjectURL(url), 2000)
}
