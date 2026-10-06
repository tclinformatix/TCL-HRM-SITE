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
  const [mounted, setMounted] = useState(isOpen)
  const [active, setActive] = useState(isOpen)

  useEffect(() => {
    if (isOpen) {
      setMounted(true)
      // Request animation frame so the initial 0fr state is painted before animating to 1fr
      const frame = requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setActive(true)
        })
      })
      return () => cancelAnimationFrame(frame)
    } else {
      setActive(false)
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
        gridTemplateRows: active ? '1fr' : '0fr',
        opacity: active ? 1 : 0,
        transition: `grid-template-rows ${duration} cubic-bezier(0.4, 0, 0.2, 1), opacity ${duration} cubic-bezier(0.4, 0, 0.2, 1)`,
        visibility: active ? 'visible' : 'hidden',
        pointerEvents: active ? 'auto' : 'none',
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
