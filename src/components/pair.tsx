import type { CSSProperties } from 'react'

/** The assistant's mark: the two i's of the wordmark, standing side by side like two people talking. Inside `.busy`
 *  the dots hop in turn. Same drawing as sitsit.dev's Pair.tsx. */
export function Pair({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false" className={`pair ${className}`}>
      {[7.5, 16.5].map((x, i) => (
        <g key={x} style={{ '--i': i } as CSSProperties}>
          <path d={`M${x} 11.5V21`} stroke="currentColor" strokeWidth={4.4} />
          <circle className="d" cx={x} cy={5.4} r={2.9} />
        </g>
      ))}
    </svg>
  )
}
