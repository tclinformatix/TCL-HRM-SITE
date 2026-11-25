import { describe, expect, it } from 'vitest'
import {
  itemRows, productionTrend, reportLink, varianceTone, workCenterRows,
} from '@/components/dashboard/workspace/production/productionAnalytics'
import { DEFAULT_WORKING_DAYS, WEEKDAYS, toggleWorkingDay, weeklyHours } from '@/components/production/productionHelpers'

describe('productionTrend', () => {
  it('puts output in columns and variance on its own axis', () => {
    const { categories, series } = productionTrend([
      { month: '2026-10-01', output: '0.00', variance: '0.00' },
      { month: '2026-11-01', output: '1200.96', variance: '24.80' },
    ])
    expect(categories).toEqual(['Oct 26', 'Nov 26'])
    expect(series.map((s) => [s.name, s.type, Boolean(s.opposite)])).toEqual([
      ['Output at standard', 'column', false], ['Variance (closed orders)', 'line', true]])
    expect(series[0].data).toEqual([0, 1200.96])
  })

  it('drops a variance line that is zero every month', () => {
    const { series } = productionTrend([{ month: '2026-11-01', output: '10.00', variance: '0.00' }])
    expect(series.map((s) => s.name)).toEqual(['Output at standard'])
    expect(productionTrend([]).series).toEqual([])
  })
})

describe('itemRows and workCenterRows', () => {
  it('describes unit cost and yield, and flags adverse variance', () => {
    const [row] = itemRows([{
 item_id: 'i1',
item_name: 'Concrete',
uom: 'm3',
quantity: '18.000',
      output_value: '1173.96',
std_unit_cost: '65.22',
actual_unit_cost: '67.70',
variance: '24.80',
      yield_percent: '90.0' 
}], (v) => v.toFixed(2))
    expect(row).toMatchObject({ key: 'i1', label: 'Concrete', value: 1173.96, color: '#f59e0b' })
    expect(row.sub).toBe('18 m3 · 67.70 / unit vs 65.22 std · yield 90.0%')
    const [open] = itemRows([{
 item_id: 'i2',
item_name: 'Mortar',
quantity: '2',
output_value: '5',
      std_unit_cost: null,
actual_unit_cost: null,
variance: null,
yield_percent: null 
}])
    expect(open.sub).toContain('no order closed yet')
    expect(open.sub).toContain('yield —')
    expect(open.color).toBeUndefined()
  })

  it('colours utilisation by load and marks hours read from output', () => {
    const rows = workCenterRows([
      {
 id: 'a',
name: 'Plant',
utilisation_percent: '0.9',
used_hours: '2.00',
available_hours: '208.00',
        working_days: 'Sat–Thu',
hours_from_output: false 
},
      {
 id: 'b',
name: 'Mixer',
utilisation_percent: '120.0',
used_hours: '4.00',
available_hours: '3.33',
        working_days: 'Every day',
hours_from_output: true 
},
      {
 id: 'c',
name: 'Line',
utilisation_percent: null,
used_hours: '0',
available_hours: '0',
        working_days: 'Mon',
hours_from_output: false 
},
    ])
    expect(rows.map((r) => [r.value, r.color])).toEqual([[0.9, '#10b981'], [120, '#ef4444'], [0, '#10b981']])
    expect(rows[1].sub).toBe('4 of 3.33 h (from output) · Every day')
  })
})

describe('links, tones and working days', () => {
  it('links into the production hub', () => {
    expect(reportLink('wip-balance', 'c 1')).toBe('/production-management/production-reports?report=wip-balance&company=c%201')
    expect(reportLink('production-yield')).toBe('/production-management/production-reports?report=production-yield')
  })

  it('tones variance: adverse red, favourable green, none neutral', () => {
    expect([varianceTone('24.80'), varianceTone('-7.20'), varianceTone('0.00'), varianceTone(null)])
      .toEqual(['danger', 'success', 'secondary', 'secondary'])
  })

  it('toggles weekdays and counts the week', () => {
    expect(WEEKDAYS.map((d) => d.label)).toEqual(['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'])
    expect(toggleWorkingDay(DEFAULT_WORKING_DAYS, 4)).toEqual([0, 1, 2, 3, 4, 5, 6])
    expect(toggleWorkingDay([5, 0], 5)).toEqual([0])
    expect(toggleWorkingDay([6], 1)).toEqual([1, 6])
    expect(weeklyHours('8', DEFAULT_WORKING_DAYS)).toBe(48)
    expect(weeklyHours('7.5', [])).toBe(0)
  })
})
