'use client'

import React, { useState } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const isCompactNumericValue = (value) => {
  if (typeof value === 'number') return true
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > 15) return false
  return /^[\d৳$€£¥%.,+\-/: ]+(\s*(days?|mins?|hrs?|hours?|times?|months?))?$/i.test(trimmed)
}

/**
 * KpiTile — one at-a-glance figure in a details page's stats strip.
 *
 * Theme-safe by construction: the background is `--bs-tertiary-bg` and the accent
 * is `--bs-{variant}`, both of which the theme redefines, so a tile needs no
 * dark-mode override and cannot end up with dark text on a dark card.
 *
 * Short numeric/date/currency figures use responsive monospace; longer prose labels
 * and names use crisp UI sans-serif with tabular numerals so values never overflow
 * card bounds on narrow mobile viewports.
 */
const KpiTile = ({ label, value, icon, variant = 'primary', sub, onClick, title, className = '' }) => {
  const [isHovered, setIsHovered] = useState(false)
  const useMono = isCompactNumericValue(value)

  return (
    <div
      className={`rounded-3 h-100 border kpi-tile kpi-tile-animated ${onClick ? 'cursor-pointer' : ''} ${className}`.trim()}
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
      <div className="kpi-tile-header">
        <span className="kpi-tile-label text-muted fw-semibold text-uppercase">
          {label}
        </span>
        {icon && (
          <IconifyIcon
            icon={icon}
            className={`kpi-tile-icon text-${variant}`}
            style={{
              transition: 'transform 0.22s ease, opacity 0.22s ease',
              transform: isHovered ? 'scale(1.12)' : 'scale(1)',
              opacity: isHovered ? 1 : 0.85,
            }}
          />
        )}
      </div>
      <div className="mt-2 min-w-0">
        <h4 className={`kpi-tile-value mb-0 fw-bold ${useMono ? 'kpi-tile-value-mono' : ''} text-${variant}`.trim()}>
          {value}
        </h4>
        {sub && <small className="kpi-tile-sub text-muted d-block mt-1">{sub}</small>}
      </div>
    </div>
  )
}

export default KpiTile
