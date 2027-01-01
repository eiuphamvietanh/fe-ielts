export const replaceAt = <T,>(list: T[], index: number, item: T) => list.map((old, i) => (i === index ? item : old))
export const removeAt = <T,>(list: T[], index: number) => list.filter((_, i) => i !== index)
