'use client'

import { memo, useState } from 'react'
import { Dropdown, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useLayoutContext } from '@/context/useLayoutContext'

/**
 * A highly reusable, premium Action Dropdown component with 
 * customizable items, descriptions/subtitles, icons, active state badges, and disabled states.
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
  menuHeader,
  id = 'rich-actions-dropdown',
  title,
  toggleAs,
  style,
  className,
}) => {
  const { theme } = useLayoutContext()
  const isDark = theme === 'dark'
  const [isOpen, setIsOpen] = useState(false)

  const visibleItems = items.filter((item) => item.visible !== false)

  if (visibleItems.length === 0) return null

  const hasSubtitles = items.some((item) => !!item.subtitle)
  const renderCircle = showIconCircle !== undefined ? showIconCircle : hasSubtitles

  const calculatedMenuWidth = menuWidth || (renderCircle ? '300px' : '230px')

  return (
    <Dropdown 
      title={title} 
      className="w-100 w-sm-auto"
      onToggle={(nextShow) => setIsOpen(nextShow)}
    >
      <Dropdown.Toggle
        as={toggleAs}
        variant={variant}
        size={size}
        id={id}
        className={`arrow-none d-inline-flex align-items-center justify-content-between text-nowrap gap-2 w-100 w-sm-auto fw-semibold rounded-2 ${className || ''}`}
        style={{
          padding: '6px 14px',
          fontSize: '0.82rem',
          letterSpacing: '-0.1px',
          boxShadow: isDark ? '0 1px 3px rgba(0,0,0,0.4)' : '0 1px 3px rgba(30, 58, 138, 0.08)',
          transition: 'all 0.2s ease',
          ...style
        }}
        disabled={disabled || loading}
      >
        <div className="d-flex align-items-center" style={{ gap: '8px' }}>
          {loading ? (
            <Spinner animation="border" size="sm" />
          ) : icon ? (
            <IconifyIcon icon={icon} className="fs-16 flex-shrink-0" />
          ) : null}
          <span>{label}</span>
        </div>
        {!loading && (
          <IconifyIcon 
            icon="solar:alt-arrow-down-bold" 
            className="fs-12 opacity-75 ms-1" 
            style={{
              transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s ease'
            }}
          />
        )}
      </Dropdown.Toggle>

      <Dropdown.Menu 
        className="border shadow-lg p-1.5" 
        align={align} 
        style={{ 
          minWidth: calculatedMenuWidth, 
          zIndex: 1055,
          borderRadius: '12px',
          borderColor: isDark ? '#334155' : '#e2e8f0',
          background: isDark ? '#1e293b' : '#ffffff',
          boxShadow: isDark 
            ? '0 12px 30px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.08)' 
            : '0 12px 30px rgba(15, 23, 42, 0.12), 0 0 0 1px rgba(0, 0, 0, 0.04)',
          overflow: 'hidden'
        }}
      >
        {menuHeader && (
          <div 
            className="px-3 py-1.5 text-uppercase fw-bold" 
            style={{ 
              fontSize: '0.65rem', 
              letterSpacing: '0.6px',
              color: isDark ? '#94a3b8' : '#64748b',
              borderBottom: isDark ? '1px solid #334155' : '1px solid #f1f5f9',
              marginBottom: '4px'
            }}
          >
            {menuHeader}
          </div>
        )}

        {visibleItems.map((item, idx) => {
          const {
            label,
            subtitle,
            icon,
            iconVariant = 'primary',
            active = false,
            onClick,
            disabled = false,
            disabledReason,
          } = item

          if (disabled) {
            return (
              <div
                key={idx}
                title={disabledReason}
                className="d-flex align-items-center rounded-2 py-2 px-2.5 w-100 mb-0.5"
                style={{ cursor: 'not-allowed', userSelect: 'none', opacity: 0.45 }}
              >
                {icon && (
                  <div 
                    className="d-flex align-items-center justify-content-center rounded-2 me-3" 
                    style={{ 
                      width: '30px', 
                      height: '30px', 
                      flexShrink: 0,
                      background: isDark ? '#334155' : '#f1f5f9'
                    }}
                  >
                    <IconifyIcon icon={icon} className="text-secondary fs-16" />
                  </div>
                )}
                <div className="d-flex flex-column text-start">
                  <span className="fw-medium text-muted fs-13">{label}</span>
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
              className="d-flex align-items-center justify-content-between rounded-2 py-2 px-2.5 mb-0.5"
              style={{
                transition: 'all 0.15s ease',
                background: active 
                  ? (isDark ? 'rgba(59, 130, 246, 0.18)' : '#eff6ff') 
                  : 'transparent',
                color: active 
                  ? (isDark ? '#93c5fd' : '#1d4ed8') 
                  : (isDark ? '#cbd5e1' : '#334155'),
              }}
            >
              <div className="d-flex align-items-center flex-grow-1 overflow-hidden" style={{ gap: '14px' }}>
                {icon && (
                  <div 
                    className="d-flex align-items-center justify-content-center rounded-2" 
                    style={{ 
                      width: '30px', 
                      height: '30px', 
                      flexShrink: 0,
                      background: active 
                        ? (isDark ? 'rgba(59, 130, 246, 0.25)' : '#dbeafe')
                        : (isDark ? '#334155' : '#f1f5f9'),
                      color: active 
                        ? (isDark ? '#60a5fa' : '#2563eb')
                        : (isDark ? '#94a3b8' : '#64748b')
                    }}
                  >
                    <IconifyIcon icon={icon} className="fs-16" />
                  </div>
                )}
                <div className="d-flex flex-column text-start overflow-hidden">
                  <span 
                    className="fs-13 text-truncate"
                    style={{ 
                      fontWeight: active ? 700 : 500,
                      color: active ? (isDark ? '#93c5fd' : '#1e3a8a') : 'inherit'
                    }}
                  >
                    {label}
                  </span>
                  {subtitle && (
                    <small 
                      className="fs-11 text-truncate"
                      style={{ color: isDark ? '#94a3b8' : '#64748b' }}
                    >
                      {subtitle}
                    </small>
                  )}
                </div>
              </div>

              {active && (
                <IconifyIcon 
                  icon="solar:check-circle-bold" 
                  className="fs-16 ms-2 flex-shrink-0" 
                  style={{ color: isDark ? '#60a5fa' : '#2563eb' }}
                />
              )}
            </Dropdown.Item>
          )
        })}
      </Dropdown.Menu>
    </Dropdown>
  )
})

RichActionDropdown.displayName = 'RichActionDropdown'

export default RichActionDropdown
