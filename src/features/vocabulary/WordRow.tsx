import { Link } from 'react-router'
import type { StudentWord } from '../../shared/api/types'
import { SaveState } from './SaveWordDialog'
import { FirstMeaning, WordFacts } from './WordParts'

/** One dictionary word in a list, with a link to its page. */
export function WordRow({ item }: { item: StudentWord }) {
  return (
    <li className="flex items-start justify-between gap-4 p-5">
      <div className="min-w-0 space-y-1">
        <h3 className="font-display text-title break-words">
          <Link to={`/vocabulary/words/${item.word.id}`} className="underline-offset-4 hover:underline">
            {item.word.word}
          </Link>
        </h3>
        <WordFacts word={item.word} />
        <FirstMeaning word={item.word} />
      </div>
      <div className="shrink-0">
        <SaveState item={item} />
      </div>
    </li>
  )
}

export const listClasses = 'divide-y divide-line border-y border-line bg-panel'
