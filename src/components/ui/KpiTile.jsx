'use client'

import React, { useState } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * KpiTile — one at-a-glance figure in a details page's stats strip.
 *
 * Theme-safe by construction: the background is `--bs-tertiary-bg` and the accent
 * is `--bs-{variant}`, both of which the theme redefines, so a tile needs no
 * dark-mode override and cannot end up with dark text on a dark card.
 *
 * `value` is rendered monospace so a column of figures aligns on the decimal
 * point; pass a string that is already formatted.
 */
const KpiTile = ({ label, value, icon, variant = 'primary', sub, onClick, title, className = '' }) => {
  const [isHovered, setIsHovered] = useState(false)

  return (
    <div
      className={`rounded-3 p-3 h-100 border kpi-tile-animated ${onClick ? 'cursor-pointer' : ''} ${className}`}
      role={onClick ? 'button' : undefined}
      title={title}
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        background: 'var(--bs-tertiary-bg)',
        borderLeft: `3px solid var(--bs-${variant})`,
        transition: 'transform 0.22s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.22s cubic-bezier(0.4, 0, 0.2, 1)',
        transform: isHovered ? 'translateY(-2px)' : 'translateY(0)',
        boxShadow: isHovered
          ? '0 6px 18px -4px rgba(0, 0, 0, 0.18), 0 2px 6px -1px rgba(0, 0, 0, 0.08)'
          : '0 1px 2px rgba(0, 0, 0, 0.02)',
      }}>
      <div className="d-flex align-items-center justify-content-between gap-2">
        <span
          className="text-muted fs-11 fw-semibold text-uppercase text-truncate"
          style={{ letterSpacing: '0.05em' }}>
          {label}
        </span>
        {icon && (
          <IconifyIcon
            icon={icon}
            className={`text-${variant} fs-18 flex-shrink-0`}
            style={{
              transition: 'transform 0.22s ease, opacity 0.22s ease',
              transform: isHovered ? 'scale(1.12)' : 'scale(1)',
              opacity: isHovered ? 1 : 0.85,
            }}
          />
        )}
      </div>
      <h4 className={`mb-0 mt-1 fw-bold font-monospace fs-18 text-${variant}`}>
        {value}
      </h4>
      {sub && <small className="text-muted d-block text-truncate mt-1">{sub}</small>}
    </div>
  )
}

export default KpiTile

