'use client'

/**
 * A walkthrough: dims the page, cuts a spotlight around one element, and shows
 * a step card beside it.
 *
 * The page stays fully usable underneath -- the dim layer is a box-shadow on
 * the spotlight with pointer-events: none -- because a walkthrough of "create
 * a company" is only useful if the user can actually click Create. A step with
 * `next: 'click'` advances when the highlighted element is clicked; a step
 * whose element is not on screen yet (it lives in a modal the user has not
 * opened) shows its card centred and waits for the element to appear.
 *
 * Home-built rather than a library (ADR-0002): the step model mirrors
 * Driver.js, but a tour library would be the largest thing in this chunk and
 * none of them know about react-bootstrap modals.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import { useGuidance } from '../GuidanceContext'
import { useAnchorRect, usePageChanges } from '../useAnchorTracking'
import GuideText from '../GuideText'

const PAD = 6
const GAP = 12
const CARD_WIDTH = 340

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Open menus and pickers: the card must never sit on top of these.
const POPUP_SELECTOR =
  '[data-guide-popup], .dropdown-menu.show, .dropdown-menu-box, .custom-calendar-popover, [role="listbox"]'

/** Viewport rectangles of every visible open menu/picker. */
function openPopups() {
  if (typeof document === 'undefined') return []
  const out = []
  for (const el of document.querySelectorAll(POPUP_SELECTOR)) {
    if (el.closest('[data-guide-ui]')) continue
    const r = el.getBoundingClientRect()
    if (el.getClientRects().length && r.width > 0 && r.height > 0) out.push(r)
  }
  return out
}

const overlap = (a, b) =>
  Math.max(0, Math.min(a.left + a.width, b.right) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.top + a.height, b.bottom) - Math.max(a.top, b.top))

/**
 * Below the target if it fits, else above, else beside; always inside the
 * viewport. Of those, the first spot that leaves open dropdowns uncovered wins,
 * otherwise the one that covers least.
 */
function placeCard(rect, cardHeight, popups = []) {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const width = Math.min(CARD_WIDTH, vw - 2 * GAP)
  if (!rect) return { top: Math.max(GAP, (vh - cardHeight) / 2), left: (vw - width) / 2, width }

  const clampLeft = (x) => Math.min(Math.max(GAP, x), vw - width - GAP)
  const clampTop = (y) => Math.min(Math.max(GAP, y), vh - cardHeight - GAP)
  const right = rect.left + rect.width + PAD + GAP
  const candidates = [
    { top: rect.top + rect.height + PAD + GAP, left: clampLeft(rect.left), fits: rect.top + rect.height + PAD + GAP + cardHeight <= vh - GAP },
    { top: rect.top - PAD - GAP - cardHeight, left: clampLeft(rect.left), fits: rect.top - PAD - GAP - cardHeight >= GAP },
    { top: clampTop(rect.top), left: right, fits: right + width <= vw - GAP },
    { top: clampTop(rect.top), left: clampLeft(rect.left - PAD - GAP - width), fits: true },
  ]
  const boxOf = (c) => ({ top: c.top, left: c.left, width, height: cardHeight })
  const cost = (c) => popups.reduce((sum, p) => sum + overlap(boxOf(c), p), 0)

  const fitting = candidates.filter((c) => c.fits)
  const free = fitting.find((c) => cost(c) === 0)
  const best = free || [...candidates].sort((x, y) => cost(x) - cost(y))[0]
  const { top, left } = best
  return { top: Math.min(Math.max(GAP, top), vh - cardHeight - GAP), left, width }
}

const GuideTour = () => {
  const g = useGuidance()
  const { tour } = g
  const step = tour.steps[tour.index]
  const isLast = tour.index === tour.steps.length - 1
  const { element, rect } = useAnchorRect(step.anchor)
  const cardRef = useRef(null)
  const [cardHeight, setCardHeight] = useState(180)
  const [popups, setPopups] = useState([])

  // A dropdown opening (or closing) under the highlighted field moves the card.
  const trackPopups = useCallback(() => {
    const next = openPopups()
    setPopups((prev) =>
      prev.length === next.length && prev.every((r, i) => r.top === next[i].top && r.left === next[i].left && r.width === next[i].width && r.height === next[i].height)
        ? prev
        : next
    )
  }, [])
  usePageChanges(trackPopups, true)

  const next = useCallback(() => (isLast ? g.endTour() : g.goToStep(tour.index + 1)), [isLast, g, tour.index])
  const back = useCallback(() => tour.index > 0 && g.goToStep(tour.index - 1), [g, tour.index])

  // Bring the element into view once per step, not on every re-measure.
  const scrolledFor = useRef(null)
  useEffect(() => {
    if (!element || scrolledFor.current === element) return
    scrolledFor.current = element
    element.scrollIntoView({ block: 'center', inline: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }, [element])

  // `next: 'click'` -- the user's own click on the element is the "Next".
  // Deferred a tick so the page handles the click first (a modal opening is
  // what makes the next step's element exist).
  useEffect(() => {
    if (!element || step.next !== 'click') return undefined
    const onClick = () => setTimeout(next, 0)
    element.addEventListener('click', onClick)
    return () => element.removeEventListener('click', onClick)
  }, [element, step.next, next])

  useEffect(() => {
    const onKey = (e) => {
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName) || e.target?.isContentEditable
      if (e.key === 'Escape') {
        // Ours, not the modal's: ending a walkthrough must not also close the
        // form the user is filling in. Capture phase runs before the modal's.
        e.stopPropagation()
        g.endTour()
      }
      else if (!typing && e.key === 'ArrowRight') next()
      else if (!typing && e.key === 'ArrowLeft') back()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [g, next, back])

  // Focus the card when the tour starts so screen readers announce it; later
  // steps leave focus where the user put it (they may be typing in a field).
  useEffect(() => {
    cardRef.current?.focus({ preventScroll: true })
  }, [])

  useLayoutEffect(() => {
    if (cardRef.current) setCardHeight(cardRef.current.offsetHeight)
  }, [step, element])

  const waiting = Boolean(step.anchor && !element)
  const pos = placeCard(waiting ? null : rect, cardHeight, popups)

  return createPortal(
    <div className="guide-tour" data-guide-ui="true">
      {rect && !waiting ? (
        <div
          className="guide-spotlight"
          style={{ top: rect.top - PAD, left: rect.left - PAD, width: rect.width + 2 * PAD, height: rect.height + 2 * PAD }}
        />
      ) : (
        <div className="guide-dim" />
      )}

      <div
        ref={cardRef}
        className="guide-card"
        role="dialog"
        aria-modal="false"
        aria-labelledby="guide-card-title"
        aria-describedby="guide-card-text"
        tabIndex={-1}
        style={{ top: pos.top, left: pos.left, width: pos.width }}
      >
        <div className="d-flex align-items-center justify-content-between mb-1">
          <span className="text-muted fs-11 text-uppercase fw-semibold text-truncate">
            {tour.steps.length > 1 ? `Step ${tour.index + 1} of ${tour.steps.length} · ` : ''}
            {tour.title}
          </span>
          <button type="button" className="btn-close btn-sm" aria-label="End walkthrough" onClick={g.endTour} />
        </div>
        <h6 id="guide-card-title" className="mb-1 fw-semibold">{step.title}</h6>
        <GuideText as="p" className="mb-2 fs-13" text={step.text} />
        <div id="guide-card-text" aria-live="polite">
          {waiting && (
            <p className="guide-waiting">
              <IconifyIcon icon="solar:hourglass-broken" className="me-1" />
              This isn’t on the screen yet. Finish the previous step and it will be highlighted here.
            </p>
          )}
          {!waiting && step.next === 'click' && (
            <p className="guide-hint-line">
              <IconifyIcon icon="solar:cursor-broken" className="me-1" />
              Click the highlighted element to continue.
            </p>
          )}
          {step.result && <GuideText as="p" className="guide-result" text={`Result: ${step.result}`} />}
        </div>
        <div className="d-flex justify-content-between align-items-center gap-2">
          <AppButton variant="link" size="sm" className="px-0 text-muted" onClick={g.endTour}>
            {isLast ? 'Close' : 'Skip'}
          </AppButton>
          <div className="d-flex gap-2">
            {tour.index > 0 && <AppButton variant="outline-secondary" size="sm" onClick={back}>Back</AppButton>}
            <AppButton variant="primary" size="sm" onClick={next}>{isLast ? 'Done' : 'Next'}</AppButton>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}

export default GuideTour
