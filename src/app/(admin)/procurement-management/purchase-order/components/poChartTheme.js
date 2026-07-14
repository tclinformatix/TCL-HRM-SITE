'use client'

import { useEffect, useState } from 'react'

/**
 * Shared ApexCharts theming for the purchase-order insight charts.
 *
 * Mirrors the house recipe already used by inventory-management's StockAnalyticsTab
 * (Outfit font, muted grid, no toolbar, rounded bars) so the PO charts read as part
 * of the same system rather than a new visual language.
 */

export const CHART_FONT_FAMILY = 'Outfit, Inter, sans-serif'

export const CHART_COLORS = {
  primary: '#4f46e5',
  indigo: '#6366f1',
  purple: '#8b5cf6',
  success: '#10b981',
  warning: '#f59e0b',
  danger: '#ef4444',
  secondary: '#64748b',
  // Neutral fill for the reference/baseline series, so the series that matters carries
  // the only saturated colour on the chart.
  muted: '#cbd5e1',
}

/** Tracks the Bootstrap theme so charts follow the app's light/dark toggle. */
export const useThemeMode = () => {
  const [isDark, setIsDark] = useState(false)

  useEffect(() => {
    const read = () => document.documentElement.getAttribute('data-bs-theme') === 'dark'
    setIsDark(read())

    const observer = new MutationObserver(() => setIsDark(read()))
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-bs-theme'],
    })
    return () => observer.disconnect()
  }, [])

  return isDark
}

export const chartTheme = (isDark) => {
  const labelColor = isDark ? '#9ca3af' : '#4b5563'
  const gridColor = isDark ? '#374151' : '#f3f4f6'

  return {
    fontFamily: CHART_FONT_FAMILY,
    labelColor,
    gridColor,
    base: {
      chart: {
        fontFamily: CHART_FONT_FAMILY,
        background: 'transparent',
        toolbar: { show: false },
      },
      theme: { mode: isDark ? 'dark' : 'light' },
    },
    grid: {
      borderColor: gridColor,
      strokeDashArray: 4,
      xaxis: { lines: { show: false } },
    },
    axis: {
      labels: {
        style: {
          colors: labelColor,
          fontFamily: CHART_FONT_FAMILY,
          fontSize: '11px',
        },
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
  }
}
