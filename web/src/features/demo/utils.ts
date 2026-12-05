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

export function weightedAverage(cc: number, exam: number): number {
  return Math.round((cc * 0.4 + exam * 0.6) * 100) / 100
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function downloadDemoFile(
  fileName: string,
  title: string,
  lines: string[],
): void {
  const content = [
    'FST Campus — document de démonstration',
    '=====================================',
    '',
    title,
    '',
    ...lines,
    '',
    'Ce fichier est généré localement pour la démonstration frontend.',
    'Il ne contient aucune information officielle de la FST Sidi Bouzid.',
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
