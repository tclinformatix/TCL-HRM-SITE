'use client'

import { useEffect, useRef, useState } from 'react'
import { Form, InputGroup } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * DateInput — a date field that reads and writes DD-MM-YYYY.
 *
 * A native `<input type="date">` renders in the *browser's* locale, so the same
 * page shows 08/31/2026 to one user and 2026-08-31 to another and there is no
 * attribute, CSS rule or script that changes it. The only way to control the
 * displayed format is to stop letting the browser draw the text — so this is a
 * text field that formats and parses DD-MM-YYYY itself, with the native picker
 * kept alongside it, opened from the calendar button, for people who would
 * rather click than type.
 *
 * The *value* stays ISO (`YYYY-MM-DD`) in both directions: that is what every
 * caller already holds and what the backend parses (`report_engine.formatting.
 * parse_date`). Only the display changes, so nothing downstream is affected.
 *
 * Typing is forgiving — digits alone are enough, separators are inserted as you
 * go, and `/` or `.` are accepted as well as `-`. A partial or impossible date
 * (31-02-2026) is simply not emitted; the field reverts on blur rather than
 * sending the caller a value the user did not mean.
 */

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/

/** ISO (YYYY-MM-DD) -> DD-MM-YYYY, or '' for anything else. */
export const isoToDisplay = (iso) => {
  const match = ISO.exec(String(iso || '').trim())
  if (!match) return ''
  const [, year, month, day] = match
  return `${day}-${month}-${year}`
}

/**
 * DD-MM-YYYY -> ISO, or '' when the text is not a real calendar date.
 * The round-trip through Date is what rejects 31-02-2026, which passes a
 * regex quite happily.
 */
export const displayToIso = (text) => {
  const digits = String(text || '').replace(/\D/g, '')
  if (digits.length !== 8) return ''
  const day = Number(digits.slice(0, 2))
  const month = Number(digits.slice(2, 4))
  const year = Number(digits.slice(4, 8))
  if (!day || !month || !year) return ''
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year
    || date.getUTCMonth() !== month - 1
    || date.getUTCDate() !== day) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${year}-${pad(month)}-${pad(day)}`
}

/** Insert the dashes as the user types, without fighting a deletion. */
const maskAsTyped = (text) => {
  const digits = String(text || '').replace(/\D/g, '').slice(0, 8)
  const parts = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)]
  return parts.filter((part) => part.length).join('-')
}

const DateInput = ({
  value,
  onChange,
  label,
  disabled = false,
  id,
  size = 'md',
  height = 42,
  className = '',
  placeholder = 'DD-MM-YYYY',
}) => {
  const [text, setText] = useState(isoToDisplay(value))
  const pickerRef = useRef(null)

  // Follow the value when it changes from outside — switching report, clearing
  // filters, a default arriving from the catalogue — but never while the user
  // is mid-edit on a value that already agrees with it.
  useEffect(() => {
    if (displayToIso(text) !== (value || '')) setText(isoToDisplay(value))
  }, [value]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleType = (raw) => {
    const masked = maskAsTyped(raw)
    setText(masked)
    if (!masked) {
      if (value) onChange('')
      return
    }
    const iso = displayToIso(masked)
    if (iso && iso !== value) onChange(iso)
  }

  // A half-typed or impossible date is not a value; show the caller's again.
  const handleBlur = () => {
    if (!text) return
    if (!displayToIso(text)) setText(isoToDisplay(value))
  }

  const openPicker = () => {
    const input = pickerRef.current
    if (!input || disabled) return
    // showPicker() is the only reliable way to open the native calendar from a
    // button. Where it is missing the field is still fully usable by typing.
    if (typeof input.showPicker === 'function') {
      try {
        input.showPicker()
      } catch {
        /* Not user-activated, or unsupported — typing still works. */
      }
    }
  }

  return (
    <Form.Group className={className}>
      {label && (
        <Form.Label className="fs-13 fw-semibold text-muted mb-1" htmlFor={id}>
          {label}
        </Form.Label>
      )}
      <InputGroup>
        <Form.Control
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          size={size}
          style={{ height }}
          placeholder={placeholder}
          disabled={disabled}
          value={text}
          onChange={(e) => handleType(e.target.value)}
          onBlur={handleBlur}
        />
        <InputGroup.Text
          role="button"
          aria-label={label ? `Open calendar for ${label}` : 'Open calendar'}
          onClick={openPicker}
          style={{ height, cursor: disabled ? 'not-allowed' : 'pointer' }}>
          <IconifyIcon icon="solar:calendar-broken" className="fs-16 text-muted" />
        </InputGroup.Text>
        {/* The native picker itself. Kept out of the layout rather than
            display:none, because a hidden input cannot open its own picker.
            It is stretched over the whole field (invisible, click-through)
            because the browser anchors the calendar to this input's box — at
            0x0 with no offsets, Chrome drops it in the page's top-left corner. */}
        <input
          ref={pickerRef}
          type="date"
          tabIndex={-1}
          aria-hidden="true"
          disabled={disabled}
          value={value || ''}
          onChange={(e) => {
            setText(isoToDisplay(e.target.value))
            onChange(e.target.value || '')
          }}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            opacity: 0,
            pointerEvents: 'none',
            border: 0,
            padding: 0,
          }}
        />
      </InputGroup>
    </Form.Group>
  )
}

export default DateInput
