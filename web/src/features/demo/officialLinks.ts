/**
 * Verified official FSTSBZ / University of Kairouan information.
 *
 * Every value here was verified by a direct read (6 December 2026) and
 * must only change when a new direct read confirms it. Nothing else
 * about the faculty is verified: do NOT add phone numbers, emails,
 * addresses or names from memory, ChatGPT reports or any unverified
 * source. In particular the email fstsidibouzid@yahoo.fr is UNVERIFIED
 * and must not appear anywhere in the app.
 *
 * Sources:
 * - https://fstsbz.rnu.tn/ (copy read was cached 2025-03-29: its news
 *   must be treated as NOT current)
 * - https://univ-k.rnu.tn/fr/university-establishments/2?name=faculte-des-sciences-et-techniques-de-sidi-bouzid
 *   (University of Kairouan faculty page, crawled fresh)
 *
 * Re-verified 6 December 2026: the University of Kairouan site was
 * restructured — the old /fr/news, /fr/news/archive and /fr/events
 * return 404. News now lives under /fr/categories/1/nouveautes and
 * events under the events calendar; no archive replacement was found,
 * so the archive link was removed rather than left dead.
 */

/** Address published on the official faculty site. */
export const OFFICIAL_ADDRESS =
  'Campus Universitaire cité agricole - Sidi Bouzid - TUNISIE'

/** Phone number confirmed on BOTH sources. */
export const OFFICIAL_PHONE = '+216 76 636 260'

/**
 * Fax published on the official faculty site (fstsbz.rnu.tn).
 * The University of Kairouan page shows a different number (76636438):
 * never display that one silently — this value is always shown with its
 * source label ("site officiel fstsbz.rnu.tn").
 */
export const OFFICIAL_FAX = '+216 76 634 383'

/**
 * The ONE verified email entry of the directory (extension audit,
 * 2026-12-06): the UNIVERSITY of Kairouan contact, not a faculty
 * address and not a person's address. Displayed as plain text
 * only (Lot 4 L4.8): no mailto, no sending form in the demo.
 */
export const OFFICIAL_UNIVERSITY_EMAIL = 'contact@univ-k.rnu.tn'

/** Dean (Directeur / Doyen), University of Kairouan faculty page. */
export const OFFICIAL_DEAN = 'Krouma Abdelmajid'

/** Secretary general, University of Kairouan faculty page. */
export const OFFICIAL_SECRETARY_GENERAL = 'Riadh lifi'

/**
 * Quoted presentation of the faculty (official faculty site).
 * The Arabic translation lives in the i18n copy (services.decreeText).
 */
export const OFFICIAL_DECREE_FR =
  "La faculté des Sciences et Techniques à Sidi Bouzid est un établissement relevant de l'Université de Kairouan. Il est créé par le décret n° 1645-2012 du 04 septembre 2012."

/** Real official URLs. Every external link in the app uses these exact values. */
export const OFFICIAL_URLS = {
  /** Official faculty site (cached copy read was dated 2025-03-29). */
  officialSite: 'https://fstsbz.rnu.tn/',
  /** Faculty page on the University of Kairouan site. */
  facultyPage:
    'https://univ-k.rnu.tn/fr/university-establishments/2?name=faculte-des-sciences-et-techniques-de-sidi-bouzid',
  /** University of Kairouan news ("Nouveautés", whole university, not FSTSBZ only). Verified 2026-12-06; the old /fr/news returns 404. */
  news: 'https://univ-k.rnu.tn/fr/categories/1/nouveautes',
  /** University of Kairouan events calendar. Verified 2026-12-06; the old /fr/events returns 404. */
  events:
    'https://univ-k.rnu.tn/fr/events-calendar?event_types_ids%5B0%5D=1',
  /** Licences (University of Kairouan). */
  licences: 'https://univ-k.rnu.tn/fr/services/formations/licences',
  /** Masters (University of Kairouan). */
  masters: 'https://univ-k.rnu.tn/fr/services/formations/masters',
  /** Clubs / associations presentation (University of Kairouan). */
  clubs: 'https://univ-k.rnu.tn/fr/services/associations-et-club/presentation',
  /** Psychological help (University of Kairouan). */
  psychHelp: 'https://univ-k.rnu.tn/fr/services/aide-psychologique/presentation',
  /** 4C careers centre (University of Kairouan). */
  careers4c:
    'https://univ-k.rnu.tn/fr/services/ouverture-sur-lenvironnement/4c',
  /** Expertise & Innovation centre (University of Kairouan). */
  expertise:
    'https://univ-k.rnu.tn/fr/services/ouverture-sur-lenvironnement/centre-d-expertise-et-d-innovation',
  /** ELM platform. */
  elm: 'https://elm.tn/',
  /** Microsoft Office 365. */
  office: 'https://www.office.com/',
} as const

export type OfficialUrlKey = keyof typeof OFFICIAL_URLS
