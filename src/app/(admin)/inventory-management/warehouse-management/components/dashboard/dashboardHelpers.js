'use client'

import { useEffect, useState } from 'react'
import { formatNumber } from '@/utils/numberFormatter'

export const CHART_FONT_FAMILY = 'Outfit, Inter, sans-serif'

/**
 * Canonical stock-status colors, shared across every inventory chart/tile so the
 * green/amber/red language reads the same everywhere (matches StockAnalyticsTab).
 */
export const STATUS_COLORS = {
  AVAILABLE: '#10b981',
  QUARANTINE: '#f59e0b',
  REJECTED: '#ef4444',
}

export const STATUS_META = {
  AVAILABLE: { label: 'Available', variant: 'success', icon: 'solar:check-circle-broken' },
  QUARANTINE: { label: 'Quarantine (QC Hold)', variant: 'warning', icon: 'solar:hourglass-broken' },
  REJECTED: { label: 'Rejected', variant: 'danger', icon: 'solar:close-circle-broken' },
}

/** Money — 3 decimals to match the ledger's base-unit valuation. */
export const fmtMoney = (value) =>
  formatNumber(Number(value || 0), { minimumFractionDigits: 3, maximumFractionDigits: 3 })

/** Compact number for axis labels / chart data labels (1.2k, 3.4M). */
export const fmtCompact = (value) =>
  new Intl.NumberFormat('en-US', { notation: 'compact', compactDisplay: 'short', maximumFractionDigits: 1 })
    .format(Number(value || 0))

/** Plain integer with grouping (counts). */
export const fmtInt = (value) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Number(value || 0))

/** Quantity — up to 3 decimals, trimmed. */
export const fmtQty = (value) =>
  formatNumber(Number(value || 0), { minimumFractionDigits: 0, maximumFractionDigits: 3 })

/**
 * Tracks the active Bootstrap theme (light/dark) by observing `data-bs-theme`
 * on <html>. Every chart re-themes when the user toggles the mode.
 */
export const useThemeMode = () => {
  const [theme, setTheme] = useState('light')
  useEffect(() => {
    if (typeof window === 'undefined') return
    const getTheme = () => document.documentElement.getAttribute('data-bs-theme') || 'light'
    setTheme(getTheme())
    const observer = new MutationObserver(() => setTheme(getTheme()))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-bs-theme'] })
    return () => observer.disconnect()
  }, [])
  return theme
}

/** Palette derived from the active theme — passed into chart configs and card shells. */
export const useChartTheme = () => {
  const theme = useThemeMode()
  const isDark = theme === 'dark'
  return {
    isDark,
    cardBg: isDark ? '#111827' : '#ffffff',
    textColor: isDark ? '#f3f4f6' : '#111827',
    labelColor: isDark ? '#9ca3af' : '#4b5563',
    gridColor: isDark ? '#374151' : '#f3f4f6',
    borderColor: isDark ? '#1f2937' : '#e5e7eb',
  }
}
