import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ApiError, isStatus } from '../../shared/api/client'
import type { ImportResult } from '../../shared/api/types'
import { allPages } from '../../shared/api/vocabulary'
import { getAdminDecks, importWords } from '../../shared/api/vocabulary-admin'
import { STATUS_NAMES } from '../../shared/config/labels'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { buttonClasses } from '../../shared/ui/button-classes'
import { SelectField, TextAreaField, TextField } from '../../shared/ui/Field'
import { Page } from '../../shared/ui/Page'
import { words } from '../vocabulary/labels'
import { MAX_ROWS, parseWords, type ImportRow } from './parse-words'
import { changeError, useRefreshAdminVocabulary } from './shared'

const EXAMPLE = `[
  {
    "word": "habitat",
    "partOfSpeech": "NOUN",
    "ipa": null,
    "audioUrl": null,
    "cefrLevel": "B2",
    "meanings": [
      {
        "definition": "the place where an animal or plant lives",
        "meaningVi": "môi trường sống",
        "example": null,
        "synonyms": [],
        "antonyms": []
      }
    ]
  }
]`

export function ImportPage() {
  const refresh = useRefreshAdminVocabulary()
  const [params] = useSearchParams()
  const [deckId, setDeckId] = useState(params.get('deck') ?? '')
  const [source, setSource] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [rows, setRows] = useState<ImportRow[] | null>(null)
  const decks = useQuery({ queryKey: ['admin-vocabulary', 'all-decks'], queryFn: () => allPages(getAdminDecks) })
  const deck = decks.data?.find((d) => String(d.id) === deckId)
  const send = useMutation({
    mutationFn: () => importWords({ deckId: deck?.id ?? null, words: rows! }),
    onSuccess: () => void refresh(),
  })

  function write(text: string) {
    setSource(text)
    setErrors([])
    setRows(null)
    send.reset()
  }
  function check() {
    const parsed = parseWords(source)
    setErrors(parsed.errors)
    setRows(parsed.errors.length > 0 ? null : parsed.rows)
    send.reset()
  }

  return (
    <Page title="Import words" intro={`Up to ${MAX_ROWS} words at a time. If one row is wrong, nothing is imported.`}>
      <Link to="/admin/words" className="text-body-sm underline">
        All words
      </Link>
      {send.data ? (
        <Done result={send.data} deck={deck} onAgain={() => write('')} />
      ) : (
        <div className="mt-6 space-y-8">
          <div className="max-w-3xl space-y-5">
            <TextField
              label="Choose a JSON file"
              type="file"
              accept=".json,application/json"
              className="py-2"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) file.text().then(write, () => setErrors(['This file could not be read.']))
              }}
            />
            <TextAreaField
              label="Or paste JSON"
              rows={12}
              spellCheck={false}
              className="font-mono text-body-sm"
              placeholder={EXAMPLE}
              value={source}
              onChange={(e) => write(e.target.value)}
            />
            <SelectField
              label="Add to a deck"
              hint="Optional. Words that are not in the deck yet go to its end."
              error={decks.isError ? 'The decks could not be loaded.' : undefined}
              value={deck ? deckId : ''}
              onChange={(e) => {
                setDeckId(e.target.value)
                send.reset()
              }}
            >
              <option value="">No deck</option>
              {decks.data?.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({STATUS_NAMES[d.status].toLowerCase()})
                </option>
              ))}
            </SelectField>
            {errors.length > 0 && (
              <Alert className="max-h-72 overflow-y-auto">
                <ul className="list-disc pl-5">
                  {errors.map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
              </Alert>
            )}
            {!rows && (
              // A deck named in the link must be known before anything is sent.
              <Button disabled={!source.trim() || decks.isPending} onClick={check}>
                Preview
              </Button>
            )}
          </div>
          {rows && (
            <section aria-labelledby="preview" className="space-y-5">
              <h2 id="preview" className="font-display text-heading">
                {words(rows.length)} to import
              </h2>
              <Alert tone="warning">
                If a word with the same spelling and part of speech exists, it is replaced completely, with all its
                meanings. Students who saved it will see the new version.
              </Alert>
              {send.error && <ImportError error={send.error} rows={rows} />}
              <Preview rows={rows} />
              <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-3 border-t border-line bg-surface py-4">
                <p className="text-body-sm">{deck ? `Into “${deck.name}”` : 'Into the dictionary only'}</p>
                <Button loading={send.isPending} onClick={() => send.mutate()}>
                  Import {words(rows.length)}
                </Button>
              </div>
            </section>
          )}
        </div>
      )}
    </Page>
  )
}

const text = (value: unknown) => (value === null || value === undefined || value === '' ? '—' : String(value))

function Preview({ rows }: { rows: ImportRow[] }) {
  return (
    <div tabIndex={0} role="region" aria-label="Preview" className="max-h-[60dvh] overflow-auto border border-line bg-panel">
      <table className="w-full min-w-160 text-left text-body-sm">
        <thead className="sticky top-0 bg-panel-muted">
          <tr>
            {['Row', 'Word', 'Part of speech', 'Level', 'Meanings', 'First meaning'].map((name) => (
              <th key={name} scope="col" className="p-3">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row, i) => (
            <tr key={i} className="align-top">
              <td className="p-3">{i + 1}</td>
              <th scope="row" className="p-3 break-words">
                {text(row.word)}
              </th>
              <td className="p-3">{text(row.partOfSpeech)}</td>
              <td className="p-3">{text(row.cefrLevel)}</td>
              <td className="p-3">{row.meanings?.length ?? 0}</td>
              <td className="p-3">
                {text(row.meanings?.[0]?.definition)}
                {row.meanings?.[0]?.meaningVi ? <span lang="vi"> ({text(row.meanings[0].meaningVi)})</span> : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ImportError({ error, rows }: { error: unknown; rows: ImportRow[] }) {
  const problems = error instanceof ApiError ? error.rowProblems : []
  if (isStatus(error, 0)) {
    return (
      <Alert>
        The connection was lost, so the words may or may not be imported. It is safe to import the same list again.
      </Alert>
    )
  }
  return (
    <Alert className="max-h-72 overflow-y-auto">
      <p className="font-semibold">
        {problems.length > 0 ? 'Nothing was imported. Fix these rows first:' : `Nothing was imported. ${changeError(error)}`}
      </p>
      {problems.length > 0 && (
        <ul className="mt-1 list-disc pl-5">
          {problems.map(({ row, message }, i) => (
            <li key={i}>
              Row {row} ({text(rows[row - 1]?.word)}): {message}
            </li>
          ))}
        </ul>
      )}
    </Alert>
  )
}

type DoneProps = { result: ImportResult; deck?: { id: number; name: string }; onAgain: () => void }

function Done({ result, deck, onAgain }: DoneProps) {
  return (
    <div className="mt-6 space-y-6">
      <Alert tone="success">
        Imported. {words(result.created)} created, {words(result.updated)} replaced
        {deck && `, ${words(result.addedToDeck)} added to “${deck.name}”`}.
      </Alert>
      <div className="flex flex-wrap gap-3">
        <Button onClick={onAgain}>Import more</Button>
        <Link to={deck ? `/admin/decks/${deck.id}` : '/admin/words'} className={buttonClasses({ variant: 'outline' })}>
          {deck ? 'Open the deck' : 'See all words'}
        </Link>
      </div>
    </div>
  )
}
