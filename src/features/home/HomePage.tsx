import { useEffect } from 'react'
import { Link } from 'react-router'
import { SKILLS } from '../../shared/config/skills'
import { buttonClasses } from '../../shared/ui/button-classes'
import { HeroScene } from './HeroScene'

const MODES = [
  {
    name: 'Practice mode',
    text: 'Take your time, replay the recording, and submit when you are ready.',
  },
  {
    name: 'Exam mode',
    text: 'The real clock, one recording, and no pause button. It ends when time does.',
  },
  {
    name: 'Marked at once',
    text: 'See the sentence that proves each answer, and why the tempting option was wrong.',
  },
]

export function HomePage() {
  useEffect(() => {
    document.title = 'Shark IELTS | Reading and Listening practice'
  }, [])

  return (
    <>
      <section className="relative flex h-dvh min-h-[34rem] flex-col items-center justify-end overflow-hidden bg-hero-bg pb-10 text-center text-hero-ink">
        <HeroScene className="absolute inset-0 size-full" />
        <div aria-hidden className="absolute inset-x-0 top-0 h-32 bg-linear-to-b from-ink/60 to-transparent" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-ink/90 via-ink/55 to-transparent" />
        <div className="relative px-6 motion-safe:animate-hero-in">
          <h1 className="font-display text-hero">Own the exam room</h1>
          <p className="mt-3 text-body sm:text-title">IELTS Academic Reading and Listening</p>
          <Link
            to="/practice/reading"
            className={buttonClasses({ variant: 'light', size: 'lg', className: 'mt-6 focus-visible:outline-white' })}
          >
            Start now
          </Link>
        </div>
      </section>

      <section aria-label="Choose a skill" className="grid md:grid-cols-2">
        {SKILLS.map((item, i) => (
          <Link
            key={item.skill}
            to={`/practice/${item.path}`}
            className={`group px-6 py-20 text-center focus-visible:-outline-offset-4 sm:py-28 ${i === 0 ? 'bg-panel' : 'bg-accent-soft'}`}
          >
            <h2 className="font-display text-display">{item.name}</h2>
            <p className="mx-auto mt-4 max-w-sm text-muted">{item.description}</p>
            <p className="mt-2 text-body-sm text-muted">{item.format}</p>
            <span className="mt-6 inline-block border-b border-ink pb-1 font-semibold group-hover:border-b-2">
              Practise {item.name}
            </span>
          </Link>
        ))}
      </section>

      <section aria-labelledby="modes" className="mx-auto max-w-page px-6 py-20">
        <h2 id="modes" className="text-center font-display text-display">
          Practise calmly. Sit it for real.
        </h2>
        <ul className="mt-12 grid gap-10 md:grid-cols-3">
          {MODES.map((mode) => (
            <li key={mode.name} className="border-t border-ink pt-5">
              <h3 className="font-display text-title">{mode.name}</h3>
              <p className="mt-2 text-muted">{mode.text}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
