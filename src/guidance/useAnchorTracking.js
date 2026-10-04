'use client'

import { useCallback, useEffect, useState } from 'react'
import { findAnchor } from './anchor'

/**
 * Calls `measure` whenever the page may have moved: scroll (in any scroller,
 * hence capture), resize, a DOM change -- a modal opening, a tab switching, a
 * table finishing its fetch -- or the end of a CSS transition. The last one
 * matters: a Bootstrap modal slides in with a transform, which moves every
 * element inside it without a single DOM mutation. Bursts collapse into one call per frame, and
 * nothing runs while `active` is false.
 */
export function usePageChanges(measure, active = true) {
  useEffect(() => {
    if (!active) return undefined
    let frame = 0
    const schedule = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        measure()
      })
    }
    schedule()
    window.addEventListener('scroll', schedule, true)
    window.addEventListener('resize', schedule)
    document.addEventListener('transitionend', schedule, true)
    document.addEventListener('animationend', schedule, true)
    const observer = new MutationObserver(schedule)
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden'],
    })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule, true)
      window.removeEventListener('resize', schedule)
      document.removeEventListener('transitionend', schedule, true)
      document.removeEventListener('animationend', schedule, true)
      observer.disconnect()
    }
  }, [measure, active])
}

export const toRect = (r) => (r ? { top: r.top, left: r.left, width: r.width, height: r.height } : null)

const sameRect = (a, b) =>
  a === b || (a && b && a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height)

/**
 * The element for an anchor and its viewport rectangle, kept current.
 * `element` is null until the anchor is on screen -- a tour step inside a
 * modal waits here until the user opens the modal.
 */
export function useAnchorRect(anchor) {
  const [state, setState] = useState({ element: null, rect: null })

  const measure = useCallback(() => {
    const element = anchor ? findAnchor(anchor) : null
    const rect = toRect(element?.getBoundingClientRect())
    setState((prev) => (prev.element === element && sameRect(prev.rect, rect) ? prev : { element, rect }))
  }, [anchor])

  useEffect(() => setState({ element: null, rect: null }), [anchor])
  usePageChanges(measure, Boolean(anchor))

  return state
}
