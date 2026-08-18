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
  ...props
}, ref) => {
  return (
    <div
      style={{
        width: '100%',
        maxWidth: typeof width === 'number' ? `${width}px` : width,
      }}
      ref={ref}
      className={`table-search-box ${className}`}
      {...props}
    >
      <IconifyIcon
        icon="solar:magnifer-linear"
        className="table-search-icon text-muted"
      />
      <input
        type="text"
        className="table-search-input"
        placeholder={placeholder}
        value={value || ''}
        onChange={(e) => onChange?.(e.target.value)}
        disabled={disabled}
      />
      {value && (
        <button
          type="button"
          className="table-search-clear"
          onClick={() => onChange?.('')}
          aria-label="Clear search"
        >
          <IconifyIcon icon="solar:close-circle-bold-duotone" className="fs-16" />
        </button>
      )}
    </div>
  )
})

TableSearch.displayName = 'TableSearch'

export default TableSearch

