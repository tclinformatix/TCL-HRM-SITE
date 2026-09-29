'use client'

/**
 * Dragging the assistant panel wider, and the app narrowing to match.
 *
 * The panel's width was two fixed numbers chosen for the narrowest screen that
 * docks — 320px under 1700px, 400px above. That is the right default and the
 * wrong ceiling: the cards the assistant puts in the transcript are tables, and
 * a BOQ with a quantity, a unit, a rate and a page number does not fit in
 * 320px at any font size worth reading. On a wide monitor there is room going
 * spare and no way to claim it.
 *
 * Nothing here computes a layout. `--nexora-ai-width` is already the single
 * source of the panel's width *and* of the margin the topbar and page content
 * give up (see `_nexora-ai.scss`), so setting that one variable moves both in
 * step — the app reflows exactly as it does at the two fixed sizes, because it
 * is the same rule doing it. That is also why this is a CSS variable and not a
 * React state passed down: the page content is not inside this component tree.
 *
 * ## The limits, and why each one
 *
 * * **`MIN`** — below this the composer and the header buttons start
 *   colliding, so it is where the panel stops being a panel.
 * * **`keep`** — the app keeps a usable column. `_nexora-ai.scss` explains
 *   the 860px: Bootstrap's grid keys off the *viewport*, so a squeezed
 *   `.page-content` does not reflow, it just clips. Dragging past that point
 *   would silently break the page behind, which is the thing docking exists to
 *   avoid. Below the dock breakpoint the panel overlays instead, so the app is
 *   not giving anything up and the whole viewport is available.
 *
 * Stored per browser, because it is a preference about this monitor rather
 * than about the account, and read once on mount — a value written by a
 * different, smaller screen is re-clamped rather than trusted.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

const KEY = 'nexora-ai:panel-width'
const VAR = '--nexora-ai-width'

/** Narrower than this and the composer's own buttons start to collide. */
export const MIN_WIDTH = 300

/** Matches `$nexora-ai-dock-breakpoint` in `_nexora-ai.scss`. */
const DOCK_BREAKPOINT = 1440

/**
 * What the app keeps for itself while docked: 640px of content + a 260px
 * sidebar.
 *
 * `_nexora-ai.scss` puts the *comfortable* figure at 860px of content, and
 * that is the right number for choosing a default — it is where names start
 * wrapping mid-word and cards start clipping. It is the wrong number for a
 * limit. Somebody dragging the panel wider has looked at both halves and
 * decided which one they are reading; stopping them at the comfortable point
 * would be refusing the request on their behalf, and the drag is reversible in
 * a way a broken layout is not.
 *
 * 640 is the floor rather than the preference: below it the page content is
 * narrower than a phone and stops being a page at all.
 */
const KEEP_FOR_APP = 640 + 260

/** What the panel is actually this wide right now, however it got there. */
const measure = (fallback) =>
  document.querySelector('.nexora-ai-panel')?.offsetWidth
  || fallback
  || MIN_WIDTH

const clamp = (width, viewport) => {
  const docked = viewport >= DOCK_BREAKPOINT
  // Overlaying covers the app rather than shrinking it, so there is nothing
  // to protect — only the viewport itself.
  const most = docked
    ? Math.max(MIN_WIDTH, viewport - KEEP_FOR_APP)
    : viewport
  return Math.round(Math.min(Math.max(width, MIN_WIDTH), most))
}

export const useNexoraAiWidth = (enabled) => {
  const [width, setWidth] = useState(null)
  const [dragging, setDragging] = useState(false)
  // Read inside the pointer handlers, which are bound once per drag.
  const start = useRef({ x: 0, width: 0 })

  const apply = useCallback((next) => {
    if (typeof document === 'undefined') return
    document.documentElement.style.setProperty(VAR, `${next}px`)
  }, [])

  // The stored preference, re-clamped against this screen. Deliberately not a
  // `useState` initialiser: `window` does not exist when the server renders
  // this, and a first paint at one width followed by a jump to another is the
  // thing the panel's transition would then animate.
  useEffect(() => {
    let stored = null
    try {
      stored = Number(window.localStorage.getItem(KEY)) || null
    } catch {
      stored = null
    }
    if (!stored) return
    const next = clamp(stored, window.innerWidth)
    setWidth(next)
    apply(next)
  }, [apply])

  // A narrower window can make a stored width illegal — dragging it wide on a
  // monitor and then undocking the laptop is the ordinary way that happens.
  useEffect(() => {
    if (width === null) return undefined
    const onResize = () => {
      const next = clamp(width, window.innerWidth)
      if (next !== width) { setWidth(next); apply(next) }
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [width, apply])

  const onPointerDown = useCallback((event) => {
    if (!enabled) return
    event.preventDefault()
    start.current = { x: event.clientX, width: measure(width) }
    setDragging(true)

    const move = (moveEvent) => {
      // Rightwards shrinks: the handle is on the panel's left edge and the
      // panel is anchored to the right of the screen.
      const next = clamp(
        start.current.width - (moveEvent.clientX - start.current.x),
        window.innerWidth,
      )
      setWidth(next)
      apply(next)
    }
    const up = () => {
      setDragging(false)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      // Read back from the element rather than from a ref updated by `move`:
      // a click with no movement never called it.
      const settled = document.querySelector('.nexora-ai-panel')?.offsetWidth
      if (settled) {
        try { window.localStorage.setItem(KEY, String(Math.round(settled))) } catch { /* private mode */ }
      }
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }, [enabled, width, apply])

  /** Back to the stylesheet's own width for this screen. */
  const reset = useCallback(() => {
    if (typeof document === 'undefined') return
    document.documentElement.style.removeProperty(VAR)
    setWidth(null)
    try { window.localStorage.removeItem(KEY) } catch { /* private mode */ }
  }, [])

  // Keyboard: the handle is focusable, so the width is reachable without a
  // pointer. 24px a step, and Home resets — the same arrangement a split pane
  // uses, and the reason this is a `separator` rather than a decorative div.
  const onKeyDown = useCallback((event) => {
    if (!enabled) return
    const step = event.shiftKey ? 96 : 24
    // Measured, not `width`: until the first drag `width` is null and the
    // panel is at whatever the stylesheet says for this screen. Stepping from
    // MIN_WIDTH instead would make the first key press jump it narrower.
    const from = measure(width)
    let next = null
    if (event.key === 'ArrowLeft') next = from + step
    else if (event.key === 'ArrowRight') next = from - step
    else if (event.key === 'Home') { reset(); return }
    else return
    event.preventDefault()
    next = clamp(next, window.innerWidth)
    setWidth(next)
    apply(next)
    try { window.localStorage.setItem(KEY, String(next)) } catch { /* private mode */ }
  }, [enabled, width, apply, reset])

  return { width, dragging, onPointerDown, onKeyDown, reset }
}

export default useNexoraAiWidth
