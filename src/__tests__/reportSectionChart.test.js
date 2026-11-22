import { describe, expect, it } from 'vitest'
import { chartCanPlot } from '@/components/reports/ReportSectionChart'

const section = (kind, values) => ({
  chart: { kind, label_column: 'label', value_column: 'net' },
  rows: values.map((net, i) => ({ label: `P${i}`, net, cumulative_pct: 0 })),
})

describe('chartCanPlot', () => {
  it('needs two points for a line', () => {
    expect(chartCanPlot(section('line', [8340]))).toBe(false)
    expect(chartCanPlot(section('line', [8340, 0]))).toBe(true)
  })

  it('needs two non-zero bars for a pareto', () => {
    expect(chartCanPlot(section('pareto', [5, 0]))).toBe(false)
    expect(chartCanPlot(section('pareto', [5, 3]))).toBe(true)
  })

  it('leaves other kinds to the caller', () => {
    expect(chartCanPlot(section('bar', [1]))).toBe(true)
  })
})
