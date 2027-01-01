import type { StudentWord } from '../../shared/api/types'
import { searchWords } from '../../shared/api/vocabulary'

/** The selected text, then the forms a dictionary may list it under: "hives" is "hive", "studied" is "study". */
export function lookupForms(text: string): string[] {
  const word = text.toLowerCase().replace(/\s+/g, ' ').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
  const forms = [word]
  const endings: [RegExp, string][] = [[/ies$/, 'y'], [/ied$/, 'y'], [/es$/, ''], [/s$/, ''], [/ing$/, ''], [/ing$/, 'e'], [/ed$/, ''], [/d$/, '']]
  for (const [ending, base] of endings) {
    if (!word.includes(' ') && ending.test(word)) forms.push(word.replace(ending, base))
  }
  return [...new Set(forms)].filter((form) => form.length > 1)
}

/** The API searches by how a word starts, so only exact words are kept. */
export async function lookUp(text: string): Promise<StudentWord[]> {
  for (const form of lookupForms(text)) {
    const { items } = await searchWords({ search: form, size: 50 })
    const found = items.filter((item) => item.word.word.toLowerCase() === form)
    if (found.length > 0) return found
  }
  return []
}

/** The backend's limit for a word is 100 characters, and nobody learns a whole sentence as a word. */
export const isWord = (text: string) => text.length <= 100 && text.trim().split(/\s+/).length <= 5
