'use client'

import React from 'react'
import { OverlayTrigger, Tooltip } from 'react-bootstrap'
import AppButton from '../AppButton'

/**
 * A row action reduced to its icon, with the label moved into a tooltip.
 *
 * The dense lists on the workspace -- an approval queue, a recovery schedule, a
 * day-by-day attendance table -- put two or three actions on every row. Spelled
 * out ("Approve", "Reject", "Open") they take more width than the record they
 * act on, so the title truncates to make room for buttons that all say the same
 * thing on every row. The icon carries the meaning once the reader has learnt
 * it; the tooltip is how they learn it, and how they check.
 *
 * `OverlayTrigger` rather than the native `title` attribute that
 * `ViewButton`/`DeleteButton` use: a native tooltip waits about a second, draws
 * in the OS style, and never appears for a keyboard user. This one is styled,
 * immediate, and shows on focus.
 *
 * `label` is required and is not decoration -- it is the accessible name
 * (`aria-label`), so the button is not an unlabelled icon to a screen reader.
 * `hint` adds a second line for the cases where the action needs a reason: an
 * approval that cannot be given inline says so here rather than silently
 * rendering a different control.
 *
 * Pass `as={Link} href={...}` to make it a link that looks identical, which is
 * what the "Open" actions are.
 */
const IconActionButton = React.forwardRef(({
  icon,
  label,
  hint,
  variant = 'soft-secondary',
  size = 'sm',
  placement = 'top',
  className,
  disabled,
  ...props
}, ref) => {
  const button = (
    <AppButton
      ref={ref}
      variant={variant}
      size={size}
      icon={icon}
      aria-label={label}
      disabled={disabled}
      className={className}
      style={{ width: 32, height: 32, padding: 0 }}
      {...props}
    />
  )

  // A disabled Bootstrap button fires no pointer events, so an overlay on it
  // never opens. The wrapper restores the hover target, which matters most
  // exactly then -- "why can't I click this" is the question a disabled control
  // most needs to answer.
  const trigger = disabled
    ? <span className="d-inline-flex" tabIndex={0}>{button}</span>
    : button

  return (
    <OverlayTrigger
      placement={placement}
      overlay={
        <Tooltip id={`action-${label.replace(/\s+/g, '-').toLowerCase()}`}>
          <span className="d-block">{label}</span>
          {hint && (
            <span className="d-block opacity-75" style={{ fontSize: '0.68rem' }}>
              {hint}
            </span>
          )}
        </Tooltip>
      }>
      {trigger}
    </OverlayTrigger>
  )
})

IconActionButton.displayName = 'IconActionButton'

export default IconActionButton
