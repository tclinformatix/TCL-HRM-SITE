'use client'

/**
 * An inline "?" for one field, placed in its label:
 *
 *   <Form.Label>Employee ID Prefix <GuideHint anchor="company.field.employee_id_prefix" /></Form.Label>
 *
 * Use it for the few fields users routinely get wrong; hints mode
 * (GuideBeacons) already covers every anchored field without touching labels.
 *
 * The meaning comes from the page's guide, loaded on first hover or focus, so
 * the text is written once and the panel, hints and PDF all agree.
 */
import { useState } from 'react'
import { OverlayTrigger, Popover } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { loadGuide } from '../registry'
import GuideText from '../GuideText'

// "company.field.name" → "company"; "company/detail.field.x" → "company/detail"
const keyOf = (anchor) => anchor.split('.')[0]

const GuideHint = ({ anchor, placement = 'top' }) => {
  const [item, setItem] = useState(undefined) // undefined: not loaded; null: not in guide

  const load = () => {
    if (item !== undefined) return
    loadGuide(keyOf(anchor))
      .then((guide) => {
        const all = [...(guide?.fields || []), ...(guide?.actions || [])]
        setItem(all.find((x) => x.anchor === anchor) || null)
      })
      .catch(() => setItem(null))
  }

  return (
    <OverlayTrigger
      placement={placement}
      trigger={['hover', 'focus']}
      delay={{ show: 150, hide: 200 }}
      overlay={
        <Popover id={`hint-${anchor}`} className="guide-popover">
          <Popover.Body>
            {item === undefined && <span className="text-muted">Loading…</span>}
            {item === null && <span className="text-muted">No help for this field yet.</span>}
            {item && (
              <>
                <GuideText as="p" className="mb-1" text={item.meaning || item.does} />
                {item.format && <GuideText as="p" className="mb-1 text-muted" text={`Format: ${item.format}`} />}
                {item.example && <p className="mb-0 text-muted">Example: <code>{item.example}</code></p>}
              </>
            )}
          </Popover.Body>
        </Popover>
      }
    >
      <button
        type="button"
        className="guide-hint"
        aria-label="What is this?"
        onPointerEnter={load}
        onFocus={load}
      >
        <IconifyIcon icon="solar:question-circle-broken" />
      </button>
    </OverlayTrigger>
  )
}

export default GuideHint
