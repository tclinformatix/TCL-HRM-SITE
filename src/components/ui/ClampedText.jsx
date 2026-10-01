'use client'

import { useEffect, useRef, useState } from 'react'
import { OverlayTrigger, Popover } from 'react-bootstrap'

/**
 * ClampedText
 *
 * Free text of unknown length, held to `lines` lines with an ellipsis.
 *
 * The full text is only offered when something is actually hidden: overflow is
 * measured (and re-measured on resize), so a short value gets no popover and no
 * toggle. Two ways to reach the rest:
 *   - default: a popover on hover/focus, for dense places like table cells
 *   - `expandable`: an inline "Show more / Show less" toggle, for detail pages
 *
 * `maxWidth` is what stops a `nowrap` table cell from growing with its content;
 * without a width there is nothing to truncate against.
 */
const ClampedText = ({
  text,
  lines = 1,
  maxWidth,
  expandable = false,
  popoverTitle,
  placement = 'bottom-start',
  className = '',
}) => {
  const ref = useRef(null)
  const [overflowing, setOverflowing] = useState(false)
  const [expanded, setExpanded] = useState(false)

  useEffect(() => {
    const el = ref.current
    // Expanded text never overflows, so keep the last collapsed measurement —
    // otherwise the "Show less" toggle would remove itself.
    if (!el || expanded) return undefined

    const measure = () =>
      setOverflowing(el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)

    measure()
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [text, lines, expanded])

  if (!text) return null

  const clampStyle = expanded
    ? { whiteSpace: 'pre-line', overflowWrap: 'anywhere' }
    : lines === 1
      ? { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }
      : {
          display: '-webkit-box',
          WebkitBoxOrient: 'vertical',
          WebkitLineClamp: lines,
          overflow: 'hidden',
          whiteSpace: 'pre-line',
          overflowWrap: 'anywhere',
        }

  const body = (
    <div ref={ref} className={className} style={{ maxWidth, ...clampStyle }}>
      {text}
    </div>
  )

  if (expandable) {
    return (
      <div style={{ maxWidth }}>
        {body}
        {overflowing && (
          <button
            type="button"
            className="btn btn-link text-primary p-0 fs-12 fw-medium text-decoration-none align-baseline"
            aria-expanded={expanded}
            onClick={() => setExpanded((open) => !open)}>
            {expanded ? 'Show less' : 'Show more'}
          </button>
        )}
      </div>
    )
  }

  return (
    <OverlayTrigger
      trigger={['hover', 'focus']}
      placement={placement}
      delay={{ show: 250, hide: 0 }}
      // `undefined` leaves the trigger uncontrolled; `false` pins it shut.
      show={overflowing ? undefined : false}
      overlay={
        <Popover style={{ maxWidth: 'min(90vw, 380px)' }}>
          {popoverTitle && <Popover.Header className="fs-13 fw-semibold">{popoverTitle}</Popover.Header>}
          <Popover.Body
            className="fs-12 text-body"
            style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere', maxHeight: 280, overflowY: 'auto' }}>
            {text}
          </Popover.Body>
        </Popover>
      }>
      {body}
    </OverlayTrigger>
  )
}

export default ClampedText
