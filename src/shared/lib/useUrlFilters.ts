import { useSearchParams } from 'react-router'

/** Filters and the page number in the address, so Back and refresh keep them. */
export function useUrlFilters() {
  const [params, setParams] = useSearchParams()
  const set = (name: string, value: string | number) => {
    setParams(
      (old) => {
        const next = new URLSearchParams(old)
        if (value) next.set(name, String(value))
        else next.delete(name)
        if (name !== 'page') next.delete('page')
        return next
      },
      { replace: true },
    )
  }
  return { get: (name: string) => params.get(name) ?? '', page: Math.max(0, Math.trunc(Number(params.get('page'))) || 0), set }
}
