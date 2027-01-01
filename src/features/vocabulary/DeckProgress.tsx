import type { DeckSummary } from '../../shared/api/types'
import { words } from './labels'

export function DeckProgress({ deck }: { deck: DeckSummary }) {
  return (
    <div className="space-y-1">
      <p className="text-body-sm">
        {deck.savedCount} of {words(deck.wordCount)} saved
      </p>
      <progress
        aria-label={`Progress in ${deck.name}`}
        value={deck.savedCount}
        max={deck.wordCount || 1}
        className="block h-2 w-full max-w-sm appearance-none bg-line [&::-moz-progress-bar]:bg-ink [&::-webkit-progress-bar]:bg-line [&::-webkit-progress-value]:bg-ink"
      />
    </div>
  )
}
