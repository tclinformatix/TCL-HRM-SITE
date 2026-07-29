'use client'

import { useCallback, useEffect, useState } from 'react'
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

const INVENTORY_BASE = '/inventory-management'

/**
 * Deep-link into the Stock Management → Warehouse Stock Balance list, pre-filtered.
 * The balance tab reads `stock_status` / `warehouse` / `has_stock` straight off the
 * URL (via useModuleFilters), so a status tile can open the exact filtered list.
 */
export const balanceHref = (companyId, { status, warehouse, item, hasStock } = {}) => {
  const p = new URLSearchParams()
  if (companyId) p.set('company', String(companyId))
  p.set('tab', 'balance')
  if (status) p.set('stock_status', status)
  if (warehouse) p.set('warehouse', String(warehouse))
  if (item) p.set('item', String(item))
  if (hasStock) p.set('has_stock', 'true')
  return `${INVENTORY_BASE}/stock-management?${p.toString()}`
}

/** Deep-link into the Stock Management → Inventory Stock Ledger list, pre-filtered. */
export const ledgerHref = (companyId, { item, warehouse } = {}) => {
  const p = new URLSearchParams()
  if (companyId) p.set('company', String(companyId))
  p.set('tab', 'ledger')
  if (item) p.set('item', String(item))
  if (warehouse) p.set('warehouse', String(warehouse))
  return `${INVENTORY_BASE}/stock-management?${p.toString()}`
}

/**
 * Map a ledger movement row to its originating voucher route so movement feeds are
 * clickable. Mirrors the source map used by the Stock Ledger report. Returns null
 * when the row has no linkable source document.
 */
export const movementSourceLink = (m = {}) => {
  if (m.grn) return { label: `GRN ${m.grn_no || ''}`.trim(), href: `${INVENTORY_BASE}/manage-meterials-received/${m.grn}`, variant: 'primary' }
  if (m.material_issue) return { label: `Issue ${m.material_issue_no || ''}`.trim(), href: `${INVENTORY_BASE}/material-issue/${m.material_issue}`, variant: 'danger' }
  if (m.stock_transfer) return { label: `Transfer ${m.stock_transfer_no || ''}`.trim(), href: `${INVENTORY_BASE}/stock-transfer/${m.stock_transfer}`, variant: 'info' }
  if (m.stock_adjustment) return { label: `Adjust ${m.stock_adjustment_no || ''}`.trim(), href: `${INVENTORY_BASE}/stock-adjustment/${m.stock_adjustment}`, variant: 'warning' }
  if (m.opening_stock) return { label: `Opening ${m.opening_stock_no || ''}`.trim(), href: `${INVENTORY_BASE}/opening-stock/${m.opening_stock}`, variant: 'secondary' }
  return null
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
