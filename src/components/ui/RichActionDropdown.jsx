'use client'

import { memo, useState, useRef, useCallback, useEffect } from 'react'
import { Dropdown, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useLayoutContext } from '@/context/useLayoutContext'

function getItemThemeColors(variant, isDark, active, disabled) {
  if (disabled) {
    return {
      badgeBg: isDark ? 'rgba(51, 65, 85, 0.5)' : '#f1f5f9',
      iconColor: isDark ? '#64748b' : '#94a3b8',
    }
  }
  if (active) {
    return {
      badgeBg: isDark ? 'rgba(59, 130, 246, 0.25)' : '#dbeafe',
      iconColor: isDark ? '#60a5fa' : '#2563eb',
    }
  }
  switch (variant) {
    case 'primary':
      return {
        badgeBg: isDark ? 'rgba(59, 130, 246, 0.16)' : '#eff6ff',
        iconColor: isDark ? '#60a5fa' : '#2563eb',
      }
    case 'success':
      return {
        badgeBg: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ecfdf5',
        iconColor: isDark ? '#34d399' : '#059669',
      }
    case 'warning':
      return {
        badgeBg: isDark ? 'rgba(245, 158, 11, 0.16)' : '#fffbeb',
        iconColor: isDark ? '#fbbf24' : '#d97706',
      }
    case 'danger':
      return {
        badgeBg: isDark ? 'rgba(239, 68, 68, 0.16)' : '#fef2f2',
        iconColor: isDark ? '#f87171' : '#dc2626',
      }
    case 'info':
      return {
        badgeBg: isDark ? 'rgba(6, 182, 212, 0.16)' : '#ecfeff',
        iconColor: isDark ? '#22d3ee' : '#0891b2',
      }
    case 'secondary':
    default:
      return {
        badgeBg: isDark ? 'rgba(100, 116, 139, 0.16)' : '#f1f5f9',
        iconColor: isDark ? '#94a3b8' : '#475569',
      }
  }
}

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
  const [hoveredIdx, setHoveredIdx] = useState(null)
  const closeTimeoutRef = useRef(null)

  const clearCloseTimeout = useCallback(() => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current)
      closeTimeoutRef.current = null
    }
  }, [])

  const handleMouseEnter = useCallback(() => {
    clearCloseTimeout()
    setIsOpen(true)
  }, [clearCloseTimeout])

  const handleMouseLeave = useCallback(() => {
    clearCloseTimeout()
    closeTimeoutRef.current = setTimeout(() => {
      setIsOpen(false)
    }, 220)
  }, [clearCloseTimeout])

  useEffect(() => {
    return () => {
      clearCloseTimeout()
    }
  }, [clearCloseTimeout])

  const visibleItems = items.filter((item) => item.visible !== false)

  if (visibleItems.length === 0) return null

  const hasSubtitles = items.some((item) => !!item.subtitle || !!item.disabledReason)
  const renderCircle = showIconCircle !== undefined ? showIconCircle : hasSubtitles

  const calculatedMenuWidth = menuWidth || (renderCircle ? '290px' : '230px')

  return (
    <Dropdown 
      title={title} 
      className="w-100 w-sm-auto"
      show={isOpen}
      onToggle={(nextShow) => {
        clearCloseTimeout()
        setIsOpen(nextShow)
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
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
        className="border shadow-lg" 
        align={align} 
        style={{ 
          minWidth: calculatedMenuWidth, 
          zIndex: 1065,
          borderRadius: '12px',
          padding: '6px',
          borderColor: isDark ? 'rgba(51, 65, 85, 0.85)' : 'rgba(226, 232, 240, 0.9)',
          background: isDark ? 'rgba(30, 41, 59, 0.96)' : 'rgba(255, 255, 255, 0.98)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          boxShadow: isDark 
            ? '0 20px 45px -4px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.08)' 
            : '0 20px 45px -4px rgba(15, 23, 42, 0.14), 0 0 0 1px rgba(0, 0, 0, 0.05)',
          overflow: 'hidden'
        }}
      >
        {/* Invisible safe hover bridge between button and menu */}
        <div
          style={{
            position: 'absolute',
            top: '-10px',
            left: 0,
            right: 0,
            height: '10px',
            pointerEvents: 'auto',
          }}
        />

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
            disabled: itemDisabled = false,
            disabledReason,
          } = item

          const isItemDisabled = itemDisabled || disabled
          const themeColors = getItemThemeColors(iconVariant, isDark, active, isItemDisabled)
          const isHovered = hoveredIdx === idx

          let itemBg = 'transparent'
          if (active) {
            itemBg = isDark ? 'rgba(59, 130, 246, 0.18)' : '#eff6ff'
          } else if (isHovered && !isItemDisabled) {
            itemBg = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(96, 74, 227, 0.07)'
          }

          let labelColor = isDark ? '#f1f5f9' : '#0f172a'
          if (isItemDisabled) {
            labelColor = isDark ? '#94a3b8' : '#64748b'
          } else if (active) {
            labelColor = isDark ? '#93c5fd' : '#1e3a8a'
          }

          return (
            <Dropdown.Item
              key={idx}
              onClick={(e) => {
                clearCloseTimeout()
                setIsOpen(false)
                if (isItemDisabled) {
                  e.stopPropagation()
                } else {
                  onClick?.(e)
                }
              }}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              disabled={isItemDisabled}
              className="d-flex align-items-center justify-content-between rounded-2 mb-1"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '8px 12px',
                minHeight: '44px',
                transition: 'background-color 0.15s ease, transform 0.15s ease',
                transform: isHovered && !isItemDisabled ? 'translateX(2px)' : 'translateX(0)',
                backgroundColor: itemBg,
                cursor: isItemDisabled ? 'not-allowed' : 'pointer',
                opacity: isItemDisabled ? 0.65 : 1,
              }}
            >
              <div className="d-flex align-items-center flex-grow-1 overflow-hidden" style={{ gap: '12px' }}>
                {icon && (
                  <div 
                    className="d-flex align-items-center justify-content-center flex-shrink-0" 
                    style={{ 
                      width: '32px', 
                      height: '32px', 
                      borderRadius: '8px',
                      backgroundColor: themeColors.badgeBg,
                      color: themeColors.iconColor,
                      transition: 'transform 0.15s ease',
                      transform: isHovered && !isItemDisabled ? 'scale(1.08)' : 'scale(1)',
                    }}
                  >
                    <IconifyIcon icon={icon} className="fs-16" />
                  </div>
                )}
                <div className="d-flex flex-column text-start overflow-hidden" style={{ minWidth: 0 }}>
                  <span 
                    className="fs-13 text-truncate"
                    style={{ 
                      fontWeight: active ? 700 : 600,
                      color: labelColor,
                      lineHeight: 1.3,
                    }}
                  >
                    {label}
                  </span>
                  {(disabledReason || subtitle) && (
                    <small 
                      className="fs-11 text-truncate mt-0.5"
                      style={{ 
                        color: isItemDisabled && disabledReason 
                          ? '#ef4444' 
                          : (isDark ? '#94a3b8' : '#64748b'),
                        lineHeight: 1.3,
                      }}
                    >
                      {isItemDisabled && disabledReason ? disabledReason : subtitle}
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
