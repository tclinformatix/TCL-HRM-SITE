import { describe, expect, it } from 'vitest'
import {
  ageingRows, amount, customerLink, customerRows, overdueRows, overdueShare, plural, reportLink, revenueTrend,
} from '@/components/dashboard/workspace/sales/salesAnalytics'

describe('amount', () => {
  it('reads wire decimal strings and keeps blanks distinct from zero', () => {
    expect(amount('1150.00')).toBe(1150)
    expect(amount('0.00')).toBe(0)
    expect(amount('')).toBeNull()
    expect(amount(null)).toBeNull()
    expect(amount('n/a')).toBeNull()
  })
})

describe('revenueTrend', () => {
  it('stacks the three sources and drops a source that is zero every month', () => {
    const { categories, series } = revenueTrend([
      { month: '2026-10-01', sales: '100.00', construction: '0.00', other: '0.00' },
      { month: '2026-11-01', sales: '250.00', construction: '0.00', other: '-5.00' },
    ])
    expect(categories).toEqual(['Oct 26', 'Nov 26'])
    expect(series.map((s) => s.name)).toEqual(['Sales documents', 'Other journals'])
    expect(series[0].data).toEqual([100, 250])
    expect(series[1].data).toEqual([0, -5])
  })
  it('is empty without buckets', () => {
    expect(revenueTrend()).toEqual({ categories: [], series: [] })
  })
})

describe('customerRows', () => {
  it('bars net sales and says what each customer owes', () => {
    const rows = customerRows([
      { customer_id: 'a', customer_name: 'Roads', net_sales: '1000.00', share: '80.00', open: '650.00', overdue: '50.00' },
      { customer_id: 'b', customer_name: 'Bridges', net_sales: '250.00', share: '20.00', open: '0.00', overdue: '0.00' },
    ], (n) => n.toFixed(0))
    expect(rows[0]).toMatchObject({
 key: 'a',
value: 1000,
sub: '80.00% of sales · owes 650 · 50 overdue',
                                    href: '/sales-management/customers/a',
color: '#f59e0b' 
})
    expect(rows[1]).toMatchObject({ sub: '20.00% of sales · nothing owed', color: undefined })
  })
})

describe('ageing and links', () => {
  it('colours only the current bucket as not overdue', () => {
    expect(ageingRows([{ key: 'current', label: 'Current', amount: '650.00' },
                       { key: 'd1_30', label: '1–30 days', amount: '10.00' }]).map((r) => [r.value, r.color]))
      .toEqual([[650, '#10b981'], [10, '#ef4444']])
  })
  it('lists overdue customers with their oldest item', () => {
    expect(overdueRows([{ customer_id: 'a', customer_name: 'Roads', overdue: '50.00', oldest_overdue_days: 45 }]))
      .toEqual([{
        key: 'a', label: 'Roads', value: 50, sub: 'oldest 45 days', color: '#ef4444', href: '/sales-management/customers/a',
      }])
  })
  it('works out the overdue share, or null when nothing is open', () => {
    expect(overdueShare('650.00', '65.00')).toBe(10)
    expect(overdueShare('0.00', '0.00')).toBeNull()
    expect(overdueShare('100', undefined)).toBe(0)
  })
  it('deep-links the report hub and the customer', () => {
    expect(reportLink('ar-ageing', 'c 1')).toBe('/sales-management/sales-reports?report=ar-ageing&company=c%201')
    expect(reportLink('dso')).toBe('/sales-management/sales-reports?report=dso')
    expect(customerLink('x/y')).toBe('/sales-management/customers/x%2Fy')
  })
})

describe('plural', () => {
  it('reads "1 invoice" but "0 invoices" and "1,200 invoices"', () => {
    expect(plural(1, 'invoice')).toBe('1 invoice')
    expect(plural(0, 'invoice')).toBe('0 invoices')
    expect(plural(1200, 'open order')).toBe('1,200 open orders')
  })
})
