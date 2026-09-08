'use client'

import { useCallback, useEffect, useState } from 'react'
import { formatNumber } from '@/utils/numberFormatter'

/**
 * Shared dashboard kit — theming, formatting and collapse state.
 *
 * Promoted out of `inventory-management/warehouse-management/components/dashboard`
 * once a second module (HRM loan / salary advance) needed the same tiles and
 * charts. Only the domain-neutral parts live here; the inventory helpers keep
 * their own deep-link builders, stock-status palette and 3-decimal money, and
 * re-export these.
 */

export const CHART_FONT_FAMILY = 'Outfit, Inter, sans-serif'

/**
 * Money formatter factory. Decimal places are a domain decision, not a global
 * one — ERP inventory values stock in base units to 3dp, HRM pays salaries to
 * 2dp — so each caller builds the formatter it needs rather than inheriting
 * whichever module happened to be promoted first.
 */
export const moneyFormatter = (decimals = 2) => (value) =>
  formatNumber(Number(value || 0), {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })

/** Money at 2 decimals — the default for everything outside inventory. */
export const fmtAmount = moneyFormatter(2)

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

/** Percentage with one decimal; `null`/`undefined` reads as unknown, not zero. */
export const fmtPercent = (value) =>
  value === null || value === undefined ? '—' : `${Number(value).toFixed(1)}%`

/**
 * Decimal hours as hours and minutes — `7.5` reads as `7h 30m`.
 *
 * Working time is stored as a decimal because that is what arithmetic wants, but
 * nobody schedules a shift in hundredths of an hour: "0.7h" makes a reader do the
 * conversion in their head, and "0.69h" looks like a rounding artefact rather than
 * the 41 minutes it is. Under an hour drops the leading `0h` entirely.
 *
 * `null`/`undefined` reads as unknown; a real zero reads as `0m`.
 */
export const fmtDuration = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  const totalMinutes = Math.round(Number(value) * 60)
  if (!Number.isFinite(totalMinutes)) return '—'
  const sign = totalMinutes < 0 ? '-' : ''
  const abs = Math.abs(totalMinutes)
  const hours = Math.floor(abs / 60)
  const minutes = abs % 60
  if (!hours) return `${sign}${minutes}m`
  if (!minutes) return `${sign}${hours}h`
  return `${sign}${hours}h ${minutes}m`
}

/** Whole minutes as hours and minutes — the same rendering, from a minute count. */
export const fmtMinutes = (value) =>
  value === null || value === undefined ? '—' : fmtDuration(Number(value) / 60)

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
    cardBg: isDark ? '#1C252E' : '#ffffff',
    textColor: isDark ? '#e2e8f0' : '#111827',
    labelColor: isDark ? '#94a3b8' : '#4b5563',
    gridColor: isDark ? 'rgba(255, 255, 255, 0.07)' : '#f3f4f6',
    borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#e5e7eb',
  }
}

/**
 * Collapse state that survives navigation/reload via localStorage. Keeps heavy
 * dashboards from permanently burying the primary list — once a user sets their
 * preference it sticks. `defaultOpen` seeds first-ever render only.
 */
export const usePersistedCollapse = (storageKey, defaultOpen = true) => {
  const [open, setOpen] = useState(defaultOpen)
  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const saved = window.localStorage.getItem(storageKey)
      if (saved !== null) setOpen(saved === '1')
    } catch { /* ignore storage errors */ }
  }, [storageKey])
  const toggle = useCallback(() => {
    setOpen((prev) => {
      const next = !prev
      try { window.localStorage.setItem(storageKey, next ? '1' : '0') } catch { /* ignore */ }
      return next
    })
  }, [storageKey])
  return [open, toggle]
}
