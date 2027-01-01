import { useEffect, useRef, useState } from 'react'
import { Volume2 } from 'lucide-react'
import type { Meaning, ReviewState, Word } from '../../shared/api/types'
import { Button } from '../../shared/ui/Button'
import { PARTS_OF_SPEECH, STATE_NAMES } from './labels'

/** "noun · B2 · /ˈhæb.ɪ.tæt/" */
export function WordFacts({ word }: { word: Word }) {
  return (
    <p className="text-body-sm text-muted">
      {[PARTS_OF_SPEECH[word.partOfSpeech], word.cefrLevel, word.ipa].filter(Boolean).join(' · ')}
    </p>
  )
}

export function AudioButton({ word }: { word: Word }) {
  const [failed, setFailed] = useState(false)
  const audio = useRef<HTMLAudioElement | null>(null)
  useEffect(() => () => audio.current?.pause(), [])
  if (!word.audioUrl) return null
  return (
    <span className="inline-flex items-center gap-3">
      <Button
        variant="outline"
        aria-label={`Listen to “${word.word}”`}
        className="size-11 px-0"
        onClick={() => {
          audio.current ??= new Audio(word.audioUrl!)
          audio.current.currentTime = 0
          audio.current.play().then(
            () => setFailed(false),
            () => setFailed(true),
          )
        }}
      >
        <Volume2 className="size-5" aria-hidden />
      </Button>
      {failed && (
        <span role="status" className="text-body-sm">
          The sound could not be played.
        </span>
      )}
    </span>
  )
}

/** The Vietnamese meaning comes first when there is one. */
export function FirstMeaning({ word }: { word: Word }) {
  const meaning = word.meanings[0]
  if (!meaning) return null
  return (
    <div className="break-words">
      {meaning.meaningVi && (
        <p lang="vi" className="font-semibold">
          {meaning.meaningVi}
        </p>
      )}
      <p>{meaning.definition}</p>
    </div>
  )
}

export function WordMeanings({ meanings }: { meanings: Meaning[] }) {
  return (
    <ol className="space-y-6">
      {meanings.map((meaning, i) => (
        <li key={i} className="flex gap-3 break-words">
          {meanings.length > 1 && <span className="font-semibold">{i + 1}.</span>}
          <div className="min-w-0 space-y-2">
            {meaning.meaningVi && (
              <p lang="vi" className="text-title font-semibold">
                {meaning.meaningVi}
              </p>
            )}
            <p>{meaning.definition}</p>
            {meaning.example && <p className="border-l-2 border-line-strong pl-3 text-muted italic">{meaning.example}</p>}
            <WordList label="Synonyms" words={meaning.synonyms} />
            <WordList label="Antonyms" words={meaning.antonyms} />
          </div>
        </li>
      ))}
    </ol>
  )
}

function WordList({ label, words }: { label: string; words: string[] }) {
  if (words.length === 0) return null
  return (
    <p className="text-body-sm">
      <span className="font-semibold">{label}:</span> {words.join(', ')}
    </p>
  )
}

export function StateLabel({ state }: { state: ReviewState }) {
  return <span className="border border-line-strong px-2 py-0.5 text-body-sm font-semibold">{STATE_NAMES[state]}</span>
}
