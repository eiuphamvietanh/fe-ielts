import type { PartOfSpeech, Rating, ReviewState } from '../../shared/api/types'

export const PARTS_OF_SPEECH: Record<PartOfSpeech, string> = {
  NOUN: 'noun',
  VERB: 'verb',
  ADJECTIVE: 'adjective',
  ADVERB: 'adverb',
  PRONOUN: 'pronoun',
  PREPOSITION: 'preposition',
  CONJUNCTION: 'conjunction',
  DETERMINER: 'determiner',
  INTERJECTION: 'interjection',
  PHRASE: 'phrase',
}

export const STATE_NAMES: Record<ReviewState, string> = {
  NEW: 'New',
  LEARNING: 'Learning',
  REVIEW: 'Known',
  RELEARNING: 'Learning again',
}

export const RATINGS: { rating: Rating; name: string; hint: string }[] = [
  { rating: 'AGAIN', name: 'Again', hint: 'I forgot' },
  { rating: 'HARD', name: 'Hard', hint: 'Only just' },
  { rating: 'GOOD', name: 'Good', hint: 'I knew it' },
  { rating: 'EASY', name: 'Easy', hint: 'At once' },
]

/** "1 word", "2 words" */
export const words = (count: number) => `${count} ${count === 1 ? 'word' : 'words'}`
