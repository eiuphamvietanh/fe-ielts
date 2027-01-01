import { Fragment } from 'react'

/** Plain text whose web addresses can be clicked. */
export function Linkify({ text }: { text: string }) {
  // split() puts the addresses at the odd places
  return text.split(/(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)\]])/g).map((part, i) =>
    i % 2 === 1 ? (
      <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="break-all underline">
        {part}
      </a>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  )
}
