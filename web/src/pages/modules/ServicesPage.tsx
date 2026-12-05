import { useState } from 'react'
import { Badge } from '../../components/ui/Badge'
import { Card } from '../../components/ui/Card'
import { DemoPage } from '../../components/demo/DemoPage'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../utils/cn'

/**
 * Student Services — demo information only. No real phone number, email,
 * address, opening hours or procedure is shown: every contact is a
 * visible demo placeholder to be replaced by the official information
 * before any publication.
 */
export default function ServicesPage() {
  const { copy } = useDemoCopy()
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

  const demoContacts = [
    copy.services.sections.admin,
    copy.services.sections.contacts,
    copy.services.sections.library,
    copy.services.sections.guidance,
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

      <section aria-labelledby="contacts-heading" className="mt-10">
        <h2
          id="contacts-heading"
          className="text-xl font-bold tracking-tight text-campus-navy rtl:tracking-normal"
        >
          {copy.services.sections.contacts}
        </h2>
        <p className="mt-1 text-sm text-campus-navy/55">
          {copy.services.contactsText}
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {demoContacts.map((label) => (
            <Card key={label} className="p-5">
              <h3 className="text-sm font-bold text-campus-navy">{label}</h3>
              <p className="mt-2 text-sm leading-6 text-campus-navy/60">
                {copy.services.contactPlaceholder}
              </p>
              <p className="mt-2 text-xs leading-5 text-campus-navy/45">
                {copy.services.placeholderNote}
              </p>
            </Card>
          ))}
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
