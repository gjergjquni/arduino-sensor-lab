import { useEffect, useRef } from 'react'

const LINE_H = 20
const PAD = 10

interface Props {
  value: string
  onChange: (v: string) => void
  activeLine: number | null
  errorLine: number | null
  ariaLabel: string
}

/** A plain textarea with line numbers and a bar on the line that is running. */
export function CodeEditor({ value, onChange, activeLine, errorLine, ariaLabel }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const lines = value.split('\n').length

  // Keep the running line in view.
  useEffect(() => {
    const el = scrollRef.current
    if (!el || !activeLine) return
    const y = PAD + (activeLine - 1) * LINE_H
    if (y < el.scrollTop || y > el.scrollTop + el.clientHeight - LINE_H * 2) {
      el.scrollTo({ top: Math.max(0, y - el.clientHeight / 3), behavior: 'smooth' })
    }
  }, [activeLine])

  return (
    <div className="code-ed" ref={scrollRef}>
      <div className="code-ed-inner" style={{ height: PAD * 2 + lines * LINE_H }}>
        {activeLine && <div className="code-ed-active" style={{ top: PAD + (activeLine - 1) * LINE_H }} />}
        {errorLine && <div className="code-ed-error" style={{ top: PAD + (errorLine - 1) * LINE_H }} />}
        <pre className="code-ed-gutter" aria-hidden="true">
          {Array.from({ length: lines }, (_, i) => i + 1).join('\n')}
        </pre>
        <textarea
          className="code-ed-text"
          value={value}
          aria-label={ariaLabel}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          wrap="off"
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Tab') return
            e.preventDefault()
            const ta = e.currentTarget
            const { selectionStart: s, selectionEnd: en } = ta
            const next = `${value.slice(0, s)}  ${value.slice(en)}`
            onChange(next)
            requestAnimationFrame(() => ta.setSelectionRange(s + 2, s + 2))
          }}
        />
      </div>
    </div>
  )
}
