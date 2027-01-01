import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import type { MyWord } from '../../shared/api/types'
import { getMyWord, getWord } from '../../shared/api/vocabulary'
import { Button } from '../../shared/ui/Button'
import { Page } from '../../shared/ui/Page'
import { ErrorState, Loading } from '../../shared/ui/States'
import { NoteForm, RemoveWordDialog } from './MyWordForms'
import { NextReview } from './NextReview'
import { SaveState } from './SaveWordDialog'
import { AudioButton, StateLabel, WordFacts, WordMeanings } from './WordParts'

export function WordPage() {
  const id = Number(useParams().id)
  const item = useQuery({ queryKey: ['vocabulary', 'word', id], queryFn: () => getWord(id) })
  const myWordId = item.data?.myWordId ?? null
  const saved = useQuery({
    queryKey: ['vocabulary', 'my-word', myWordId],
    queryFn: () => getMyWord(myWordId!),
    enabled: myWordId !== null,
  })
  if (item.isPending) return <Loading />
  if (item.isError) return <ErrorState error={item.error} onRetry={() => void item.refetch()} />
  const { word } = item.data
  return (
    <Page
      title={word.word}
      intro={<WordFacts word={word} />}
      actions={
        <>
          <AudioButton word={word} />
          <SaveState item={item.data} />
        </>
      }
    >
      <Link to="/vocabulary/search" className="text-body-sm underline">
        Search for another word
      </Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-[3fr_2fr]">
        <section aria-label="Meanings" className="border border-line bg-panel p-6 sm:p-8">
          <WordMeanings meanings={word.meanings} />
        </section>
        {myWordId !== null &&
          (saved.isPending ? (
            <Loading />
          ) : saved.isError ? (
            <ErrorState error={saved.error} onRetry={() => void saved.refetch()} />
          ) : (
            <MyCopy key={saved.data.id} saved={saved.data} />
          ))}
      </div>
    </Page>
  )
}

function MyCopy({ saved }: { saved: MyWord }) {
  const [removing, setRemoving] = useState(false)
  return (
    <section aria-labelledby="my-copy" className="space-y-6">
      <h2 id="my-copy" className="font-display text-heading">
        In your words
      </h2>
      <div className="flex flex-wrap items-center gap-3">
        <StateLabel state={saved.state} />
        <NextReview saved={saved} />
      </div>
      <NoteForm saved={saved} />
      <Button variant="outline" onClick={() => setRemoving(true)}>
        Remove from my words
      </Button>
      {removing && <RemoveWordDialog saved={saved} onClose={() => setRemoving(false)} />}
    </section>
  )
}
