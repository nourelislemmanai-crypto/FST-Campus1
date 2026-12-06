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
  const date = new Date(`${iso}T12:00:00`)
  if (Number.isNaN(date.getTime())) {
    return iso
  }
  return new Intl.DateTimeFormat(
    language === 'ar' ? 'ar-TN' : 'fr-FR',
    options,
  ).format(date)
}

export function formatNumber(value: number, language: Language): string {
  return new Intl.NumberFormat(language === 'ar' ? 'ar-TN' : 'fr-FR', {
    maximumFractionDigits: 2,
  }).format(value)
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
  link.download = fileName.replace(/\.[^.]+$/, '') + '-demo.txt'
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
