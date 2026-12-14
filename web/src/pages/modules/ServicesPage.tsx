import { useState } from 'react'
import { Badge } from '../../components/ui/Badge'
import { Card } from '../../components/ui/Card'
import { DemoPage } from '../../components/demo/DemoPage'
import {
  OfficialLink,
  OfficialLinkGroup,
  OfficialSectionHeading,
} from '../../components/demo/OfficialLinks'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import {
  OFFICIAL_ADDRESS,
  OFFICIAL_DEAN,
  OFFICIAL_FAX,
  OFFICIAL_PHONE,
  OFFICIAL_SECRETARY_GENERAL,
  OFFICIAL_UNIVERSITY_EMAIL,
  OFFICIAL_URLS,
} from '../../features/demo/officialLinks'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../utils/cn'
import { isRealModule } from '../../features/connection/cutover'
import { campusLifeCopy } from '../../features/connection/campusLifeCopy'
import { RealServices } from '../../features/connection/RealCampusLife'
import { RealPage } from '../../features/connection/RealPage'

/**
 * Student Services — mostly demo information, with two verified
 * official blocks: the "Contact officiel" card (address, phone, fax,
 * dean and secretary general verified by direct reads, 6 Dec 2026)
 * and the official external links. Everything else stays a visible
 * demo placeholder: no real opening hours, procedure or contact is
 * shown for the library / guidance sections.
 */
function DemoServicesPage() {
  const { language, copy } = useDemoCopy()
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  usePageTitle(copy.services.title)

  const sections = [
    {
      key: 'admin' as const,
      title: copy.services.sections.admin,
      text: copy.services.adminText,
    },
    {
      key: 'calendar' as const,
      title: copy.services.sections.calendar,
      text: copy.services.calendarText,
    },
    {
      key: 'library' as const,
      title: copy.services.sections.library,
      text: copy.services.libraryText,
    },
    {
      key: 'guidance' as const,
      title: copy.services.sections.guidance,
      text: copy.services.guidanceText,
    },
  ]

  const officialContactRows = [
    { label: copy.services.addressLabel, value: OFFICIAL_ADDRESS },
    { label: copy.services.phoneLabel, value: OFFICIAL_PHONE },
    // The single verified e-mail (university, not faculty) — same
    // value the directory/messages external-contact cards show.
    { label: copy.services.emailLabel, value: OFFICIAL_UNIVERSITY_EMAIL },
    { label: copy.services.faxLabel, value: OFFICIAL_FAX },
    { label: copy.services.deanLabel, value: OFFICIAL_DEAN },
    { label: copy.services.secretaryLabel, value: OFFICIAL_SECRETARY_GENERAL },
  ]

  return (
    <DemoPage
      title={copy.services.title}
      description={copy.services.description}
    >
      <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
        {copy.services.demoWarning}
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {sections.map((section) => (
          <Card key={section.key} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-base font-bold leading-snug text-campus-navy">
                {section.title}
              </h2>
              <Badge tone="accent">{copy.common.demoBadge}</Badge>
            </div>
            <p className="mt-3 text-sm leading-7 text-campus-navy/65">
              {section.text}
            </p>
          </Card>
        ))}
      </div>

      {/* D8 — the placeholder library/guidance contact cards were
          removed; this honest empty state replaces them and points at
          the verified official contact below. No contact is invented. */}
      <section aria-labelledby="contacts-empty-heading" className="mt-10">
        <h2
          id="contacts-empty-heading"
          className="text-xl font-bold tracking-tight text-campus-navy rtl:tracking-normal"
        >
          {copy.services.sections.contacts}
        </h2>
        <p className="mt-3 rounded-2xl border border-campus-navy/10 bg-campus-white px-5 py-4 text-sm leading-7 text-campus-navy/65">
          {language === 'ar'
            ? 'لا توجد إحداثيات منشورة للمكتبة والتوجيه في الوقت الحالي — انظر الاتصال الرسمي للكلية أدناه.'
            : 'Aucune coordonnée publiée pour la bibliothèque et l’orientation pour l’instant — voir le contact officiel de la faculté ci-dessous.'}{' '}
          <a
            href="#official-contact-heading"
            className="font-bold text-campus-blue hover:underline"
          >
            {copy.services.officialContactTitle}
          </a>
        </p>
      </section>

      <section aria-labelledby="official-contact-heading" className="mt-10">
        <OfficialSectionHeading
          id="official-contact-heading"
          title={copy.services.officialContactTitle}
          note={copy.services.officialContactIntro}
        />
        <Card className="mt-4 p-5">
          <p className="text-sm leading-7 text-campus-navy/70">
            {copy.services.decreeText}
          </p>
          <dl className="mt-4 space-y-3">
            {officialContactRows.map((row) => (
              <div
                key={row.label}
                className="grid gap-1 border-t border-campus-navy/10 pt-3 sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-3"
              >
                <dt className="text-xs font-bold uppercase tracking-wide text-campus-navy/45">
                  {row.label}
                </dt>
                <dd className="min-w-0 break-words text-sm font-semibold text-campus-navy">
                  {row.value}
                  {row.label === copy.services.faxLabel ? (
                    <span className="mt-1 block text-xs font-normal leading-5 text-campus-navy/55">
                      {copy.services.faxSourceNote}
                    </span>
                  ) : null}
                </dd>
              </div>
            ))}
          </dl>
          <ul className="mt-4 space-y-2.5 border-t border-campus-navy/10 pt-4">
            <OfficialLink
              url={OFFICIAL_URLS.officialSite}
              label={copy.official.links.officialSite}
              source={copy.official.sourceOfficialSite}
            />
            <OfficialLink
              url={OFFICIAL_URLS.facultyPage}
              label={copy.official.links.facultyPage}
              source={copy.official.sourceFacultyPage}
            />
          </ul>
        </Card>
      </section>

      <section aria-labelledby="official-links-heading" className="mt-10">
        <OfficialSectionHeading
          id="official-links-heading"
          title={copy.services.officialLinksTitle}
          note={copy.services.officialLinksIntro}
        />
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <OfficialLinkGroup
            title={copy.official.groups.news}
            links={[
              {
                url: OFFICIAL_URLS.news,
                label: copy.official.links.news,
                source: copy.official.sourceUnivK,
              },
              {
                url: OFFICIAL_URLS.events,
                label: copy.official.links.events,
                source: copy.official.sourceUnivK,
              },
              {
                url: OFFICIAL_URLS.officialSite,
                label: copy.official.links.officialSite,
                source: copy.official.sourceOfficialSite,
              },
            ]}
          />
          <OfficialLinkGroup
            title={copy.official.groups.training}
            links={[
              {
                url: OFFICIAL_URLS.licences,
                label: copy.official.links.licences,
                source: copy.official.sourceUnivK,
              },
              {
                url: OFFICIAL_URLS.masters,
                label: copy.official.links.masters,
                source: copy.official.sourceUnivK,
              },
            ]}
          />
          <OfficialLinkGroup
            title={copy.official.groups.clubs}
            links={[
              {
                url: OFFICIAL_URLS.clubs,
                label: copy.official.links.clubs,
                source: copy.official.sourceUnivK,
              },
            ]}
          />
          <OfficialLinkGroup
            title={copy.official.groups.support}
            links={[
              {
                url: OFFICIAL_URLS.psychHelp,
                label: copy.official.links.psychHelp,
                source: copy.official.sourceUnivK,
              },
            ]}
          />
        </div>
      </section>

      <section aria-labelledby="career-heading" className="mt-10">
        <OfficialSectionHeading
          id="career-heading"
          title={copy.official.groups.career}
          note={copy.services.careerIntro}
        />
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <OfficialLinkGroup
            title={copy.official.groups.careerCenters}
            links={[
              {
                url: OFFICIAL_URLS.careers4c,
                label: copy.official.links.careers4c,
                source: copy.official.sourceUnivK,
              },
              {
                url: OFFICIAL_URLS.expertise,
                label: copy.official.links.expertise,
                source: copy.official.sourceUnivK,
              },
            ]}
          />
          <OfficialLinkGroup
            title={copy.official.groups.platforms}
            links={[
              {
                url: OFFICIAL_URLS.elm,
                label: copy.official.links.elm,
                source: copy.official.sourceElm,
              },
              {
                url: OFFICIAL_URLS.office,
                label: copy.official.links.office,
                source: copy.official.sourceOffice,
              },
            ]}
          />
        </div>
      </section>

      <section aria-labelledby="faq-heading" className="mt-10">
        <h2
          id="faq-heading"
          className="text-xl font-bold tracking-tight text-campus-navy rtl:tracking-normal"
        >
          {copy.services.sections.faq}
        </h2>
        <div className="mt-4 space-y-3">
          {copy.services.faqItems.map((item, index) => {
            const open = openFaq === index
            return (
              <Card key={item.question} className="overflow-hidden p-0">
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : index)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-3 p-4 text-start"
                >
                  <span className="text-sm font-bold text-campus-navy">
                    {item.question}
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'shrink-0 text-lg font-bold text-campus-blue transition-transform',
                      open && 'rotate-45',
                    )}
                  >
                    +
                  </span>
                </button>
                {open ? (
                  <p className="border-t border-campus-navy/10 px-4 py-3.5 text-sm leading-7 text-campus-navy/65">
                    {item.answer}
                  </p>
                ) : null}
              </Card>
            )
          })}
        </div>
      </section>
    </DemoPage>
  )
}

export default function ServicesPage() {
  const { language } = useDemoCopy()
  const copy = campusLifeCopy[language]
  // Lot G cut-over: real mode serves Supabase campus life (SQL 17),
  // never the demo store. Demo Mode keeps the labelled local demo.
  if (isRealModule('services')) {
    return (
      <RealPage title={copy.servicesTitle} description={copy.servicesDescription}>
        <RealServices />
      </RealPage>
    )
  }
  return <DemoServicesPage />
}
