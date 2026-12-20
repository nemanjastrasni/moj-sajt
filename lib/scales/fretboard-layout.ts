export const fretCellWidth = 34
export const fretboardGutter = 48

export function fretboardRows(first: number, last: number, width: number | null) {
  const count = last - first + 1
  if (count < 1) return []
  const capacity = width === null ? count : Math.max(1, Math.floor((width - fretboardGutter) / fretCellWidth))
  const rows = Math.ceil(count / capacity)
  return Array.from({ length: rows }, (_, index) => {
    const start = first + Math.ceil(index * count / rows)
    const end = first + Math.ceil((index + 1) * count / rows) - 1
    return { start, end, frets: Array.from({ length: end - start + 1 }, (_, offset) => start + offset) }
  })
}
