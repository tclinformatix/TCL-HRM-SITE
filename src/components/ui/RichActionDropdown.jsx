'use client'

import { memo } from 'react'
import { Dropdown, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * A highly reusable, premium Action Dropdown component with 
 * customizable items, descriptions/subtitles, icons, and disabled states.
 * Automatically adapts between rich circular layouts and simple list layouts.
 */
const RichActionDropdown = memo(({
  label = 'Actions',
  icon = 'solar:settings-broken',
  variant = 'outline-primary',
  size = 'sm',
  align = 'end',
  menuWidth,
  items = [],
  disabled = false,
  loading = false,
  showIconCircle,
  /**
   * Needed once two of these share a toolbar row (the Materials Received page has
   * a Create dropdown beside a Bulk dropdown) — a fixed id would duplicate.
   */
  id = 'rich-actions-dropdown',
  /** Tooltip for the toggle, e.g. why it is disabled. */
  title,
  toggleAs,
  style,
  className,
}) => {
  const visibleItems = items.filter((item) => item.visible !== false)

  if (visibleItems.length === 0) return null

  // Auto-detect layout style: use circular background if any item has a subtitle
  const hasSubtitles = items.some((item) => !!item.subtitle)
  const renderCircle = showIconCircle !== undefined ? showIconCircle : hasSubtitles

  // Default menu width based on the layout type
  const calculatedMenuWidth = menuWidth || (renderCircle ? '320px' : '160px')

  return (
    // `title` sits on the wrapper, not the toggle: a disabled button swallows its
    // own mouse events in some browsers, so the tooltip would never appear.
    <Dropdown title={title} className="w-100 w-sm-auto">
      <Dropdown.Toggle
        as={toggleAs}
        variant={variant}
        size={size}
        id={id}
        className={`arrow-none d-inline-flex align-items-center justify-content-center text-nowrap gap-1 w-100 w-sm-auto ${className || ''}`}
        style={style}
        disabled={disabled || loading}
      >
        {loading ? (
          <Spinner animation="border" size="sm" />
        ) : icon ? (
          <IconifyIcon icon={icon} />
        ) : null}
        {label}
        {!loading && <IconifyIcon icon="solar:alt-arrow-down-bold" className="fs-10 ms-1.5 opacity-75" />}
      </Dropdown.Toggle>

      <Dropdown.Menu className="border-0 shadow-lg p-2" align={align} style={{ minWidth: calculatedMenuWidth, zIndex: 1055 }}>
        {visibleItems.map((item, idx) => {
          const {
            label,
            subtitle,
            icon,
            iconVariant = 'primary',
            onClick,
            disabled = false,
            disabledReason,
          } = item

          if (disabled) {
            return (
              <div
                key={idx}
                title={disabledReason}
                className="d-flex align-items-center rounded-2 py-1.5 px-3 w-100 mb-1"
                style={{ cursor: 'not-allowed', userSelect: 'none', opacity: 0.55 }}
              >
                {icon && (
                  renderCircle ? (
                    <div className="d-flex align-items-center justify-content-center bg-secondary-subtle rounded-circle me-3 mt-0.5" style={{ width: '32px', height: '32px', flexShrink: 0 }}>
                      <IconifyIcon icon={icon} className="text-secondary fs-18" />
                    </div>
                  ) : (
                    <IconifyIcon icon={icon} className="text-secondary fs-18 me-2" />
                  )
                )}
                <div className="d-flex flex-column text-start">
                  <span className="fw-medium text-muted fs-14">{label}</span>
                  {/* The reason is rendered, not just a `title`: a disabled row is
                      exactly where someone needs to read why, and nobody hovers a
                      greyed-out menu item to find out. */}
                  {(disabledReason || subtitle) && (
                    <small className={`fs-11 mt-0.5 ${disabledReason ? 'text-danger' : 'text-muted'}`}>
                      {disabledReason || subtitle}
                    </small>
                  )}
                </div>
              </div>
            )
          }

          return (
            <Dropdown.Item
              key={idx}
              onClick={onClick}
              className="d-flex align-items-center rounded-2 py-1.5 px-3 mb-1 gap-1"
            >
              {icon && (
                renderCircle ? (
                  <div className={`d-flex align-items-center justify-content-center bg-${iconVariant}-subtle rounded-circle me-3 mt-0.5`} style={{ width: '32px', height: '32px', flexShrink: 0 }}>
                    <IconifyIcon icon={icon} className={`text-${iconVariant} fs-18`} />
                  </div>
                ) : (
                  <IconifyIcon icon={icon} className={`text-${iconVariant} fs-18 me-2`} />
                )
              )}
              <div className="d-flex flex-column text-start">
                <span className="fw-medium text-dark fs-14">{label}</span>
                {subtitle && <small className="text-muted fs-11 mt-0.5">{subtitle}</small>}
              </div>
            </Dropdown.Item>
          )
        })}
      </Dropdown.Menu>
    </Dropdown>
  )
})

RichActionDropdown.displayName = 'RichActionDropdown'

export default RichActionDropdown
