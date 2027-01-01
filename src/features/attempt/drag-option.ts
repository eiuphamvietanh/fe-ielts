import type { DragEvent } from 'react'
import type { GroupView } from '../../shared/api/types'

// The group is in the type, because a page cannot read the data until the drop. Options only fit their own group.
const typeFor = (group: GroupView) => `application/x-option-${group.id}`

export function dragOption(e: DragEvent, group: GroupView, key: string) {
  e.dataTransfer.setData(typeFor(group), key)
  e.dataTransfer.effectAllowed = 'copy'
}

/** Without preventDefault the browser refuses the drop. */
export function allowDrop(e: DragEvent, group: GroupView) {
  if (!e.dataTransfer.types.includes(typeFor(group))) return false
  e.preventDefault()
  return true
}

export function droppedOption(e: DragEvent, group: GroupView): string | null {
  const key = e.dataTransfer.getData(typeFor(group))
  if (!key) return null
  e.preventDefault()
  return key
}
