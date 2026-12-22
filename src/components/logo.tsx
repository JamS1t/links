import type { CSSProperties } from 'react'

/** The sitsit wordmark: "sit" written twice on one bar, drawn as strokes, not set in a font.
 *  The two dots are the parts that drop in and sit. `draw` plays the entrance; a parent with
 *  `.busy` keeps the dots hopping (loading state). Motion lives in index.css (.logo); index.html holds a static copy for the loader. */
const S = 'h-33a15 15 0 0 0 0 30h16a15 15 0 0 1 0 30h-35'
const strokes = [
  `M60 50${S}`,
  'M92 40V120',
  'M136 18V92a18 18 0 0 0 18 18h18',
  'M116 50H252',
  `M252 50${S}`,
  'M284 40V120',
  'M328 18V92a18 18 0 0 0 18 18h18',
  'M308 50h58',
]
const dots = [92, 284]

const at = (i: number) => ({ '--i': i }) as CSSProperties

export function Logo({ className = '', draw = false }: { className?: string; draw?: boolean }) {
  return (
    <svg
      viewBox="0 0 374 124"
      fill="none"
      strokeWidth={20}
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`logo ${draw ? 'draw' : ''} ${className}`}
    >
      {strokes.map((d, i) => (
        <path key={d} className="s" pathLength={1} style={at(i)} d={d} />
      ))}
      {dots.map((cx, i) => (
        <circle key={cx} className="d" style={at(i)} cx={cx} cy={16} r={12.5} />
      ))}
    </svg>
  )
}
