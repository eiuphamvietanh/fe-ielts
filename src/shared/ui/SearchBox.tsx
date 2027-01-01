import { useEffect, useRef, useState } from 'react'
import { TextField } from './Field'

type Props = { label: string; hint?: string; value: string; onSearch: (text: string) => void; autoFocus?: boolean }

/** Calls onSearch 300 ms after the last key, or at once on Enter. */
export function SearchBox({ label, hint, value, onSearch, autoFocus }: Props) {
  const [text, setText] = useState(value)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  function search(next: string, delay: number) {
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => onSearch(next.trim()), delay)
  }

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        search(text, 0)
      }}
    >
      <TextField
        label={label}
        hint={hint}
        type="search"
        maxLength={100}
        autoComplete="off"
        autoCapitalize="none"
        autoFocus={autoFocus}
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          search(e.target.value, 300)
        }}
      />
    </form>
  )
}
