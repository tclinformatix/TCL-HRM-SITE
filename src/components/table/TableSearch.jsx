'use client'

import React from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const TableSearch = React.forwardRef(({
  value,
  onChange,
  placeholder = 'Search...',
  disabled = false,
  width = 320,
  bgClass = 'bg-light', // Kept for interface compatibility
  className = '',
  size = 'md',
  type = 'search',
  ...props
}, ref) => {
  const isSm = size === 'sm';
  return (
    <div
      style={{
        width: typeof width === 'number' ? `${width}px` : width,
        maxWidth: '100%',
        ...(isSm ? { height: '32px', minHeight: '32px', padding: '0 10px' } : {}),
      }}
      ref={ref}
      className={`table-search-box ${className}`}
      {...props}
    >
      <IconifyIcon
        icon="solar:magnifer-linear"
        className="table-search-icon text-muted"
        style={isSm ? { fontSize: '14px', marginRight: '6px' } : undefined}
      />
      <input
        type={type}
        className="table-search-input"
        placeholder={placeholder}
        value={value || ''}
        onChange={(e) => onChange?.(e.target.value)}
        disabled={disabled}
        style={isSm ? { fontSize: '12px' } : undefined}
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

