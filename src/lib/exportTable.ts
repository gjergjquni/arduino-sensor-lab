type Cell = string | number | null | undefined

/**
 * Tab-separated UTF-16LE with a byte-order mark: Excel opens this with the
 * right columns and Albanian letters (ë, ç) regardless of the system locale,
 * which plain comma-separated UTF-8 does not.
 */
export function downloadTable(filename: string, headers: string[], rows: Cell[][]) {
  const clean = (c: Cell) => String(c ?? '').replace(/[\t\r\n]+/g, ' ')
  const text = [headers, ...rows].map((r) => r.map(clean).join('\t')).join('\r\n')

  const buffer = new Uint16Array(text.length + 1)
  buffer[0] = 0xfeff
  for (let i = 0; i < text.length; i++) buffer[i + 1] = text.charCodeAt(i)

  const url = URL.createObjectURL(new Blob([buffer], { type: 'text/csv;charset=utf-16le' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
