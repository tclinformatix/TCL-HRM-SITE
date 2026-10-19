'use client'

import React from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const TableSearch = React.forwardRef(({
  value,
  onChange,
  placeholder = 'Search...',
  disabled = false,
  width = 320,
  height,
  bgClass = 'bg-light', // Kept for interface compatibility
  className = '',
  size = 'md',
  type = 'search',
  style,
  ...props
}, ref) => {
  const isSm = size === 'sm';
  const isLg = size === 'lg';

  const resolvedHeight = height !== undefined
    ? (typeof height === 'number' ? `${height}px` : height)
    : (isSm ? '32px' : isLg ? '44px' : '38px');

  const resolvedPadding = isSm ? '0 10px' : isLg ? '0 14px' : '0 12px';

  return (
    <div
      ref={ref}
      style={{
        width: typeof width === 'number' ? `${width}px` : width,
        maxWidth: '100%',
        height: resolvedHeight,
        minHeight: resolvedHeight,
        padding: resolvedPadding,
        boxSizing: 'border-box',
        display: 'inline-flex',
        alignItems: 'center',
        ...style,
      }}
      className={`table-search-box ${isSm ? 'table-search-box-sm' : isLg ? 'table-search-box-lg' : ''} ${className}`}
      {...props}
    >
      <IconifyIcon
        icon="solar:magnifer-linear"
        className="table-search-icon text-muted"
        style={{
          fontSize: isSm ? '15px' : isLg ? '18px' : '16px',
          marginRight: isSm ? '6px' : '8px',
          flexShrink: 0,
        }}
      />
      <input
        type={type}
        className="table-search-input"
        placeholder={placeholder}
        value={value || ''}
        onChange={(e) => onChange?.(e.target.value)}
        disabled={disabled}
        style={{
          height: '100%',
          lineHeight: 1,
          boxSizing: 'border-box',
          fontSize: isSm ? '11.5px' : isLg ? '14px' : undefined,
        }}
      />
      {value && (
        <button
          type="button"
          className="table-search-clear"
          onClick={() => onChange?.('')}
          aria-label="Clear search"
        >
          <IconifyIcon icon="solar:close-circle-bold-duotone" className={isSm ? 'fs-14' : 'fs-16'} />
        </button>
      )}
    </div>
  )
})

TableSearch.displayName = 'TableSearch'

export default TableSearch

