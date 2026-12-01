'use client'

import React, { useState } from 'react'
import { Card } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { usePersistedCollapse } from './dashboardHelpers'

/**
 * CollapsibleDashboardSection
 *
 * Reusable, premium collapsible container for analytics strips, overview dashboards,
 * and data insight panels.
 *
 * @param {Object} props
 * @param {string} [props.title] - Section title
 * @param {string} [props.subtitle] - Optional subtitle (shown when open)
 * @param {string} [props.icon] - Iconify icon string (e.g., 'solar:chart-square-bold')
 * @param {string} [props.iconVariant] - Color variant for the icon badge ('primary', 'info', 'success', 'warning')
 * @param {string} [props.storageKey] - If provided, persist collapse state in localStorage
 * @param {boolean} [props.defaultOpen] - Initial open state (default false)
 * @param {boolean} [props.open] - Controlled open state
 * @param {Function} [props.onToggle] - Controlled toggle callback
 * @param {React.ReactNode} [props.headerExtra] - Extra actions/badges in the header
 * @param {React.ReactNode} [props.children] - Collapsible content
 * @param {string} [props.className] - Additional wrapper class
 * @param {string} [props.bodyClassName] - Additional body class
 * @param {boolean} [props.loading] - Show loading spinner in place of content
 * @param {string} [props.loadingText] - Custom loading text
 */
const CollapsibleDashboardSection = ({
  title = 'Analytics & Insights',
  subtitle,
  icon = 'solar:chart-square-bold',
  iconVariant = 'primary',
  storageKey,
  defaultOpen = false,
  open: controlledOpen,
  onToggle: controlledToggle,
  headerExtra,
  children,
  className = '',
  bodyClassName = '',
  loading = false,
  loadingText = 'Loading analytics…',
}) => {
  const [persistedOpen, persistedToggle] = usePersistedCollapse(
    storageKey || 'dash-section-default',
    defaultOpen,
  )
  const [internalOpen, setInternalOpen] = useState(defaultOpen)

  // Determine state mode: Controlled > Persisted (if storageKey) > Internal
  const isControlled = controlledOpen !== undefined
  const isOpen = isControlled
    ? controlledOpen
    : storageKey
      ? persistedOpen
      : internalOpen

  const handleToggle = () => {
    if (isControlled) {
      controlledToggle?.()
    } else if (storageKey) {
      persistedToggle()
    } else {
      setInternalOpen((prev) => !prev)
    }
  }

  // Variant color mapping for icon container
  const badgeClasses = {
    primary: 'bg-primary-subtle text-primary border-primary-subtle',
    info: 'bg-info-subtle text-info border-info-subtle',
    success: 'bg-success-subtle text-success border-success-subtle',
    warning: 'bg-warning-subtle text-warning border-warning-subtle',
    secondary: 'bg-secondary-subtle text-secondary border-secondary-subtle',
  }[iconVariant] || 'bg-primary-subtle text-primary border-primary-subtle'

  return (
    <Card className={`border shadow-sm rounded-3 mb-3 overflow-hidden ${className}`}>
      {/* Interactive Header Bar */}
      <div
        className="d-flex align-items-center justify-content-between flex-wrap gap-2 px-3 py-2 cursor-pointer user-select-none bg-body"
        role="button"
        tabIndex={0}
        onClick={handleToggle}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            handleToggle()
          }
        }}
        style={{
          cursor: 'pointer',
          transition: 'background-color 0.15s ease-in-out',
        }}
      >
        <div className="d-flex align-items-center gap-2 min-w-0">
          {icon && (
            <div
              className={`d-flex align-items-center justify-content-center rounded-2 border flex-shrink-0 ${badgeClasses}`}
              style={{
                width: '32px',
                height: '32px',
                transition: 'transform 0.2s ease',
              }}
            >
              <IconifyIcon icon={icon} className="fs-18" />
            </div>
          )}

          <div className="min-w-0">
            <span
              className="mb-0 fw-semibold text-dark text-truncate d-block"
              style={{
                fontFamily: 'Outfit, Inter, sans-serif',
                fontSize: '0.9375rem',
                letterSpacing: '-0.2px',
              }}
            >
              {title}
            </span>

            {subtitle && isOpen && (
              <small className="text-muted d-none d-sm-block fs-11 text-truncate mt-0.5">
                {subtitle}
              </small>
            )}
          </div>
        </div>

        <div className="d-flex align-items-center gap-2 flex-shrink-0">
          {headerExtra && <div onClick={(e) => e.stopPropagation()}>{headerExtra}</div>}

          <div
            className="d-flex align-items-center justify-content-center rounded-circle text-muted"
            style={{
              width: '28px',
              height: '28px',
              backgroundColor: 'var(--bs-tertiary-bg, rgba(0, 0, 0, 0.04))',
              transition: 'background-color 0.15s ease, transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          >
            <IconifyIcon
              icon="solar:alt-arrow-down-broken"
              className="fs-15"
              style={{
                transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Expandable Body with smooth CSS Grid transition */}
      <div
        style={{
          display: 'grid',
          gridTemplateRows: isOpen ? '1fr' : '0fr',
          opacity: isOpen ? 1 : 0,
          transition: 'grid-template-rows 0.35s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.25s ease',
          minWidth: 0,
        }}
      >
        <div style={{ overflow: 'hidden', minHeight: 0, minWidth: 0 }}>
          <div className={`p-3 border-top ${bodyClassName}`}>
            {loading ? (
              <div className="text-center py-4 text-muted">
                <div className="spinner-border spinner-border-sm text-primary me-2" role="status" />
                <span className="fs-13">{loadingText}</span>
              </div>
            ) : (
              children
            )}
          </div>
        </div>
      </div>
    </Card>
  )
}

export default CollapsibleDashboardSection
