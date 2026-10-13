'use client';

import React from 'react';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

/**
 * AppBadge — Universal theme-aware badge for light and dark modes.
 *
 * Guarantees optimal contrast in both themes:
 * - Light Mode: Deep, high-contrast text on subtle pastel background + tinted border.
 * - Dark Mode: Bright, luminous, high-contrast text on dark translucent background + tinted border.
 *
 * @param {object} props
 * @param {'primary'|'secondary'|'success'|'danger'|'warning'|'info'|'dark'|'light'|'purple'} [props.variant='primary']
 * @param {'sm'|'md'|'lg'} [props.size='md']
 * @param {boolean} [props.pill=false]
 * @param {boolean} [props.dot=false]
 * @param {string|number} [props.gap='2px'] - Subtle gap between icon/dot and label text
 * @param {string|React.ReactNode} [props.icon]
 * @param {React.ReactNode} [props.children]
 * @param {any} [props.value]
 * @param {string} [props.className]
 * @param {object} [props.style]
 * @param {Function} [props.onClick]
 */
export default function AppBadge({
  variant = 'primary',
  size = 'md',
  pill = false,
  dot = false,
  gap = '2px',
  icon,
  children,
  value,
  className = '',
  style,
  onClick,
  ...props
}) {
  const content = value !== undefined ? value : children;
  if (content === undefined || content === null || content === '') {
    return null;
  }

  const isClickable = typeof onClick === 'function';

  // Standardized ERP sizing
  const sizeClasses = {
    sm: 'fs-11 px-2 py-0.5',
    md: 'fs-12 px-2.5 py-1',
    lg: 'fs-13 px-3 py-1.5',
  }[size] || 'fs-12 px-2.5 py-1';

  const shapeClass = pill ? 'rounded-pill' : 'rounded';

  return (
    <span
      className={`badge badge-soft-${variant} border border-${variant} border-opacity-25 d-inline-flex align-items-center justify-content-center fw-semibold ${sizeClasses} ${shapeClass} ${isClickable ? 'cursor-pointer' : ''} ${className}`.trim()}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        verticalAlign: 'middle',
        letterSpacing: '0.2px',
        lineHeight: 1,
        gap: typeof gap === 'number' ? `${gap}px` : gap,
        ...style,
      }}
      onClick={onClick}
      {...props}
    >
      {dot && (
        <span
          className={`bg-${variant} rounded-circle flex-shrink-0 d-inline-block`}
          style={{
            width: size === 'sm' ? '5px' : '6px',
            height: size === 'sm' ? '5px' : '6px',
            opacity: 0.9,
          }}
        />
      )}
      {icon && (
        <span
          className="d-inline-flex align-items-center justify-content-center flex-shrink-0"
          style={{ lineHeight: 1 }}
        >
          {typeof icon === 'string' ? (
            <IconifyIcon
              icon={icon}
              style={{
                fontSize: size === 'sm' ? '12px' : '13px',
                display: 'block',
              }}
            />
          ) : (
            icon
          )}
        </span>
      )}
      <span className="d-inline-flex align-items-center" style={{ lineHeight: 1 }}>
        {content}
      </span>
    </span>
  );
}

export { AppBadge };
