'use client'

import { memo, useEffect, useState } from 'react'

const MAX_DURATION_MS = 1200

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * Reveals freshly generated text once, capped at 1.2s however long the text is.
 * `animate=false` (or reduced motion) renders it straight away.
 */
const TypewriterText = ({ text = '', animate = false }) => {
  const [shown, setShown] = useState(animate && !prefersReducedMotion() ? 0 : text.length)

  useEffect(() => {
    if (!animate || prefersReducedMotion() || !text) {
      setShown(text.length)
      return undefined
    }
    let frame
    const started = performance.now()
    const step = (now) => {
      const progress = Math.min(1, (now - started) / MAX_DURATION_MS)
      setShown(Math.ceil(text.length * progress))
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    setShown(0)
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [text, animate])

  const done = shown >= text.length
  return (
    <span className={done ? undefined : 'rs-typewriter'}>
      {text.slice(0, shown)}
      {!done && <span className="rs-typewriter__caret" aria-hidden="true" />}
    </span>
  )
}

export default memo(TypewriterText)
