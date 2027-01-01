import { NavLink, useParams } from 'react-router'
import { NotFoundPage } from '../../app/ErrorPage'
import { SITE } from '../../shared/config/site'
import { cn } from '../../shared/lib/cn'
import { Page } from '../../shared/ui/Page'
import { POLICIES, POLICIES_DATE } from './policies'

export function PolicyPage() {
  const { policy: slug } = useParams()
  const policy = POLICIES.find((p) => p.slug === slug)
  if (!policy) return <NotFoundPage />

  return (
    <Page title={policy.title} intro={policy.summary}>
      <div className="gap-16 lg:grid lg:grid-cols-[14rem_1fr]">
        <nav aria-label="Policies" className="mb-10">
          <ul className="flex flex-wrap gap-x-6 lg:block">
            {POLICIES.map((p) => (
              <li key={p.slug}>
                <NavLink
                  to={`/policies/${p.slug}`}
                  className={({ isActive }) =>
                    cn('inline-flex min-h-11 items-center hover:underline', isActive && 'font-semibold underline')
                  }
                >
                  {p.title}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <article className="max-w-reading space-y-10">
          <p className="text-body-sm text-muted">In force from {POLICIES_DATE}</p>
          {policy.sections.map((section) => (
            <section key={section.heading} className="space-y-3">
              <h2 className="font-display text-title">{section.heading}</h2>
              {section.body.map((part, i) =>
                typeof part === 'string' ? (
                  <p key={i}>{part}</p>
                ) : (
                  <ul key={i} className="list-disc space-y-2 pl-5">
                    {part.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ),
              )}
            </section>
          ))}
          <section className="space-y-3 border-t border-line pt-8">
            <h2 className="font-display text-title">Contact</h2>
            {SITE.operator && <p>Shark IELTS is run by {SITE.operator}.</p>}
            {SITE.contactEmail ? (
              <p>
                Write to{' '}
                <a className="font-semibold underline" href={`mailto:${SITE.contactEmail}`}>
                  {SITE.contactEmail}
                </a>
                .
              </p>
            ) : (
              <p>Our contact address will be shown here before the site opens to the public.</p>
            )}
          </section>
        </article>
      </div>
    </Page>
  )
}
