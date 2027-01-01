export const replaceAt = <T,>(list: T[], index: number, item: T) => list.map((old, i) => (i === index ? item : old))
export const removeAt = <T,>(list: T[], index: number) => list.filter((_, i) => i !== index)
export const moveTo = <T,>(list: T[], from: number, to: number) => removeAt(list, from).toSpliced(to, 0, list[from])
