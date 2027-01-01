import { Link } from 'react-router'
import { POLICIES } from '../../features/policies/policies'
import { SITE } from '../../shared/config/site'
import { SKILLS } from '../../shared/config/skills'

const linkClasses = 'inline-flex min-h-11 items-center underline underline-offset-4 hover:decoration-2'

export function Footer() {
  return (
    <footer className="bg-black px-6 pt-16 pb-10 text-body-sm text-white sm:px-10 lg:px-[7vw] [&_:focus-visible]:outline-white">
      <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-3">
        <nav aria-labelledby="footer-policies">
          <h2 id="footer-policies" className="mb-3 font-display text-title">
            Policies
          </h2>
          <ul>
            {POLICIES.map((policy) => (
              <li key={policy.slug}>
                <Link to={`/policies/${policy.slug}`} className={linkClasses}>
                  {policy.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-labelledby="footer-practise">
          <h2 id="footer-practise" className="mb-3 font-display text-title">
            Practise
          </h2>
          <ul>
            {SKILLS.map((item) => (
              <li key={item.skill}>
                <Link to={`/practice/${item.path}`} className={linkClasses}>
                  {item.name} practice
                </Link>
              </li>
            ))}
            <li>
              <Link to="/vocabulary" className={linkClasses}>
                Vocabulary
              </Link>
            </li>
          </ul>
          {SITE.contactEmail && (
            <a href={`mailto:${SITE.contactEmail}`} className={linkClasses}>
              Contact us
            </a>
          )}
        </nav>
        <p className="max-w-sm leading-relaxed text-white/75 sm:col-span-2 lg:col-span-1">
          Independent practice material. Not connected to, or approved by, the British Council, IDP IELTS or Cambridge
          University Press &amp; Assessment. IELTS is a registered trade mark of its owners. Practice scores are estimates
          and do not guarantee a result.
        </p>
      </div>
      <p className="mt-16">© 2027 {SITE.operator ?? 'Shark IELTS'}. All rights reserved.</p>
      {/* Only "Shark": IELTS is someone else's trade mark, so it is not used as a giant logo. */}
      <svg aria-hidden viewBox="0 0 1000 170" className="mt-16 block w-full fill-current font-display">
        <text x="0" y="160" fontSize="215" textLength="1000" lengthAdjust="spacing">
          SHARK
        </text>
      </svg>
    </footer>
  )
}
