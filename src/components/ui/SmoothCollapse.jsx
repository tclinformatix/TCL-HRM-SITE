'use client'

import React, { useEffect, useState } from 'react'

/**
 * SmoothCollapse
 *
 * Uses modern CSS grid-template-rows (0fr <-> 1fr) with cubic-bezier easing
 * and synchronized opacity fade. Completely eliminates the jumpiness, reflow lag,
 * and margin-clipping glitches of standard JavaScript height-measuring collapses.
 */
const SmoothCollapse = ({
  in: isOpen = false,
  children,
  className = '',
  style = {},
  duration = '0.35s',
}) => {
  // Keep rendered briefly while closing so children don't abruptly disappear
  const [mounted, setMounted] = useState(isOpen)

  useEffect(() => {
    if (isOpen) {
      setMounted(true)
    } else {
      const timer = setTimeout(() => setMounted(false), 380)
      return () => clearTimeout(timer)
    }
  }, [isOpen])

  if (!mounted && !isOpen) {
    return null
  }

  return (
    <div
      className={`smooth-collapse-container ${className}`}
      style={{
        display: 'grid',
        gridTemplateRows: isOpen ? '1fr' : '0fr',
        opacity: isOpen ? 1 : 0,
        transition: `grid-template-rows ${duration} cubic-bezier(0.4, 0, 0.2, 1), opacity ${duration} cubic-bezier(0.4, 0, 0.2, 1)`,
        visibility: isOpen ? 'visible' : 'hidden',
        pointerEvents: isOpen ? 'auto' : 'none',
        minWidth: 0,
        ...style,
      }}
      aria-hidden={!isOpen}
    >
      <div style={{ overflow: 'hidden', minHeight: 0, minWidth: 0 }}>
        {children}
      </div>
    </div>
  )
}

export default SmoothCollapse
