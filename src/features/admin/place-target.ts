import { createContext } from 'react'

/** The place in the form to open and move to. Each request makes a new object, so the same place works twice. */
export type PlaceTarget = { id: string } | null

export const PlaceTargetContext = createContext<{ target: PlaceTarget; goTo: (id: string) => void }>({
  target: null,
  goTo: () => {},
})
