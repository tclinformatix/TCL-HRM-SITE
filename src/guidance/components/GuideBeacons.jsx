'use client'

/**
 * Hints mode: a small "?" on every button and field the guide explains,
 * wherever it currently is on screen -- including inside an open modal.
 * Clicking one shows what that control does or what that field means.
 *
 * This is how field help reaches a form without editing its labels: the form
 * only carries anchors, and the meaning lives in the guide.
 *
 * Everything here is position: fixed and clamped to the viewport, so hints can
 * never widen the page or add a scrollbar, at any screen size. A beacon is
 * shown only where the user can actually see its element:
 *  - with a modal open, only elements inside the topmost modal (the page
 *    behind it is covered, and its beacons would bleed through);
 *  - clipped by every scrolling or overflow-hidden ancestor, so fields
 *    scrolled out of a modal body, or inside a collapsed section, get none.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import AppButton from '@/components/ui/AppButton'
import { useGuidance } from '../GuidanceContext'
import { anchorSelector } from '../anchor'
import { usePageChanges } from '../useAnchorTracking'
import GuideText from '../GuideText'

const SIZE = 16 // beacon diameter, px
const EDGE = 4 // minimum gap to the viewport edge
const CARD_MAX = 300

/** The part of an element that is really on screen, after every clipping ancestor. */
function visibleRect(el) {
  let { top, left, right, bottom } = el.getBoundingClientRect()
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const cs = getComputedStyle(p)
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return null
    if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
      const c = p.getBoundingClientRect()
      top = Math.max(top, c.top)
      left = Math.max(left, c.left)
      right = Math.min(right, c.right)
      bottom = Math.min(bottom, c.bottom)
    }
  }
  top = Math.max(top, 0)
  left = Math.max(left, 0)
  right = Math.min(right, window.innerWidth)
  bottom = Math.min(bottom, window.innerHeight)
  return right - left >= 8 && bottom - top >= 8 ? { top, left, right, bottom } : null
}

/** Topmost open modal or (non-guide) offcanvas: the only place hints should look. */
function activeScope() {
  const layers = [...document.querySelectorAll('.modal.show, .offcanvas.show:not(.guide-panel)')]
  return layers.pop() || document
}

const clampPos = ({ top, left }) => ({
  top: Math.min(Math.max(EDGE, top), window.innerHeight - SIZE - EDGE),
  left: Math.min(Math.max(EDGE, left), window.innerWidth - SIZE - EDGE),
})

/** The extent of the text inside an element (a block label is as wide as its column). */
function textRect(node) {
  const range = document.createRange()
  range.selectNodeContents(node)
  const r = range.getBoundingClientRect()
  return r.width > 0 && r.height > 0 ? r : null
}

/** True if the spot is free: no other control or anchored element is drawn there. */
function isFree(x, y, own) {
  const hit = document.elementFromPoint(x, y)
  // Our own beacons from the previous frame do not count as occupants.
  if (!hit || own.contains(hit) || hit.closest('.guide-beacons')) return true
  return !hit.closest('button, a, input, select, textarea, label, .badge, [data-guide], [role="tab"]')
}

/**
 * Where the "?" goes, in order of preference:
 *  1. a field: straight after its label text, like a conventional help icon;
 *  2. a small control (button, tab): just after it, vertically centred --
 *     only if that spot is empty, so it never touches the next button;
 *  3. just above the element's top-right corner, if that spot is empty;
 *  4. otherwise: half over the corner, like a badge.
 * Never sits over the element itself unless nothing else is free, so it does
 * not cover a dropdown arrow or a search box.
 */
function beaconPosition(el, v) {
  const label = el.querySelector('label, .form-label')
  const lr = label && textRect(label)
  if (lr && lr.top >= v.top - 1 && lr.bottom <= v.bottom + 1 && lr.right + SIZE + 6 <= v.right) {
    return clampPos({ top: lr.top + (lr.height - SIZE) / 2, left: lr.right + 6 })
  }
  const h = v.bottom - v.top
  const after = { top: v.top + (h - SIZE) / 2, left: v.right + 4 }
  if (h < 40 && after.left + SIZE <= window.innerWidth - EDGE && isFree(after.left + SIZE / 2, after.top + SIZE / 2, el)) {
    return clampPos(after)
  }
  const above = { top: v.top - SIZE - 2, left: v.right - SIZE - 2 }
  if (above.top >= EDGE && isFree(above.left + SIZE / 2, above.top + SIZE / 2, el)) return above
  return clampPos({ top: v.top - SIZE / 2, left: v.right - SIZE / 2 - 2 })
}

/** Nudge beacons that would land on each other. */
function separate(list) {
  const taken = []
  for (const b of [...list].sort((a, z) => a.pos.top - z.pos.top || a.pos.left - z.pos.left)) {
    let { top, left } = b.pos
    const clash = () => taken.some((p) => Math.abs(p.top - top) < SIZE && Math.abs(p.left - left) < SIZE)
    for (let tries = 0; tries < 4 && clash(); tries++) left = Math.max(EDGE, left - SIZE - 2)
    taken.push({ top, left })
    b.pos = { top, left }
  }
  return list
}

/** The hint card beside its beacon, always inside the viewport. */
function cardPosition(pos, height) {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const width = Math.min(CARD_MAX, vw - 24)
  const left = Math.min(Math.max(12, pos.left + SIZE / 2 - width / 2), vw - width - 12)
  const below = pos.top + SIZE + 8
  const top = below + height <= vh - 12 ? below : Math.max(12, pos.top - 8 - height)
  return { top, left, width }
}

const GuideBeacons = () => {
  const g = useGuidance()
  const items = useMemo(() => [...(g.guide.actions || []), ...(g.guide.fields || [])], [g.guide])
  const [placed, setPlaced] = useState([])
  const [openAnchor, setOpenAnchor] = useState(null)
  const [cardHeight, setCardHeight] = useState(120)
  const cardRef = useRef(null)

  const measure = useCallback(() => {
    const scope = activeScope()
    // Anything under the guide panel (while it slides out) is not "visible".
    const panel = document.querySelector('.guide-panel.show')?.getBoundingClientRect()
    const next = []
    for (const item of items) {
      const el = scope.querySelector(anchorSelector(item.anchor))
      const v = el && el.getClientRects().length ? visibleRect(el) : null
      if (!v) continue
      const pos = beaconPosition(el, v)
      if (panel && pos.left + SIZE > panel.left) continue
      next.push({ item, pos })
    }
    setPlaced(separate(next))
  }, [items])

  usePageChanges(measure, true)

  const open = placed.find((p) => p.item.anchor === openAnchor)

  // The element went away (modal closed, tab switched): its card goes too.
  useEffect(() => {
    if (openAnchor && !open) setOpenAnchor(null)
  }, [openAnchor, open])

  useEffect(() => {
    if (cardRef.current) setCardHeight(cardRef.current.offsetHeight)
  }, [openAnchor])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      e.stopPropagation() // see GuideTour: Esc here must not close a modal
      if (openAnchor) setOpenAnchor(null)
      else g.toggleHints()
    }
    const onPointer = (e) => {
      if (!openAnchor || e.target.closest?.('.guide-hint-card, .guide-beacon')) return
      setOpenAnchor(null)
    }
    window.addEventListener('keydown', onKey, true)
    document.addEventListener('pointerdown', onPointer, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.removeEventListener('pointerdown', onPointer, true)
    }
  }, [openAnchor, g])

  const card = open ? cardPosition(open.pos, cardHeight) : null
  const item = open?.item

  return createPortal(
    <div className="guide-beacons" data-guide-ui="true">
      {placed.map(({ item: it, pos }) => (
        <button
          key={it.anchor}
          type="button"
          className={`guide-beacon ${openAnchor === it.anchor ? 'is-open' : ''}`}
          style={{ top: pos.top, left: pos.left }}
          aria-label={`About ${it.label}`}
          aria-expanded={openAnchor === it.anchor}
          aria-controls={openAnchor === it.anchor ? 'guide-hint-card' : undefined}
          onClick={() => setOpenAnchor((a) => (a === it.anchor ? null : it.anchor))}
        >
          ?
        </button>
      ))}

      {item && card && (
        <div
          ref={cardRef}
          id="guide-hint-card"
          className="guide-hint-card"
          role="dialog"
          aria-modal="false"
          aria-labelledby="guide-hint-card-title"
          style={{ top: card.top, left: card.left, width: card.width }}
        >
          <div className="d-flex align-items-start justify-content-between gap-2 mb-1">
            <div id="guide-hint-card-title" className="fw-semibold d-flex align-items-center flex-wrap gap-2">
              {item.label}
              {item.required && <span className="badge bg-danger-subtle text-danger fw-normal">Required</span>}
            </div>
            <button type="button" className="btn-close btn-sm flex-shrink-0" aria-label="Close" onClick={() => setOpenAnchor(null)} />
          </div>
          <GuideText as="p" className="mb-1" text={item.meaning || item.does} />
          {item.format && <GuideText as="p" className="mb-1 text-muted" text={`Format: ${item.format}`} />}
          {item.example && <p className="mb-1 text-muted">Example: <code>{item.example}</code></p>}
          {item.rules && <GuideText as="p" className="mb-0 text-muted" text={item.rules} />}
        </div>
      )}

      <div className="guide-hints-bar" role="status">
        <span className="guide-hints-bar-text">
          <span className="guide-beacon-inline" aria-hidden="true">?</span> Hints on
        </span>
        <AppButton variant="light" size="sm" onClick={g.toggleHints}>Turn off</AppButton>
      </div>
    </div>,
    document.body
  )
}

export default GuideBeacons
