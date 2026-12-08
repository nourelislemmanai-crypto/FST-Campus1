import type { DemoTranslation } from '../i18n/demoTranslations'
import type { MessagingRefusal } from './messaging'

/** Texte localisé (FR/AR) d'un refus de la couche messagerie Lot 4. */
export function messagingRefusalText(
  copy: DemoTranslation,
  reason: MessagingRefusal,
): string {
  return copy.messages.refusals[reason]
}
