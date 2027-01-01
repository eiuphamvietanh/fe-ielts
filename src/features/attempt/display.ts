import { useStored } from '../../shared/lib/useStored'

export const TEXT_SIZES = { standard: 'Standard', large: 'Large', 'extra-large': 'Extra large' } as const
export const CONTRASTS = {
  'black-on-white': 'Black on white',
  'white-on-black': 'White on black',
  'yellow-on-black': 'Yellow on black',
} as const

export type Display = { text: keyof typeof TEXT_SIZES; contrast: keyof typeof CONTRASTS }

/** The student's text size and colours, for every test on this browser. */
export const useDisplay = () => useStored<Display>('display', { text: 'standard', contrast: 'black-on-white' })

/** Fills the window exactly, even when a phone's address bar comes and goes. Colours and sizes are in index.css. */
export const shellProps = (display: Display) => ({
  'data-text': display.text,
  'data-contrast': display.contrast,
  className: 'flex h-dvh flex-col overflow-hidden bg-surface text-body text-ink',
})
