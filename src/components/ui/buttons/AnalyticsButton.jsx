'use client'

import React from 'react'
import AppButton from '@/components/ui/AppButton'

/**
 * AnalyticsButton
 * 
 * Reusable standardized button for toggling analytics/statistics dashboards
 * across filter panels in the ERP.
 * Standardizes styling, icon, label, and pill shape for a consistent modern aesthetic.
 */
const AnalyticsButton = ({
  show = false,
  onClick,
  label,
  icon,
  variant,
  pill = true,
  size = 'sm',
  className = '',
  style,
  ...props
}) => {
  const effectiveLabel = label || (show ? 'Hide Analytics' : 'Show Analytics')
  const effectiveIcon = icon || (show ? 'solar:chart-2-bold' : 'solar:chart-2-broken')
  const effectiveVariant = variant || (show ? 'primary' : 'outline-primary')

  return (
    <AppButton
      pill={pill}
      variant={effectiveVariant}
      size={size}
      icon={effectiveIcon}
      onClick={onClick}
      className={`d-inline-flex align-items-center gap-1.5 shadow-sm transition-all text-nowrap ${
        show ? 'shadow-primary' : ''
      } ${className}`}
      style={{ height: '34px', fontSize: '12px', fontWeight: '600', ...style }}
      aria-expanded={show}
      title={show ? 'Click to hide analytics' : 'Click to show analytics'}
      {...props}
    >
      {effectiveLabel}
    </AppButton>
  )
}

export default AnalyticsButton
