import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/components/reports/ReportSectionChart', () => ({ default: () => null, chartCanPlot: () => false }))

import ReportPreview from '@/components/reports/ReportPreview'

const section = (extra = {}) => ({
  kind: 'table',
  header: 'Detail',
  columns: [
    { key: 'name', label: 'Name' },
    { key: 'amount', label: 'Amount', fmt: 'money', align: 'right' },
  ],
  rows: [{ name: 'A', amount: '10.25' }, { name: 'B', amount: '10.25' }],
  totals: { amount: 'sum' },
  ...extra,
})

const footer = (preview) => {
  const host = document.createElement('div')
  host.innerHTML = renderToStaticMarkup(<ReportPreview preview={preview} />)
  return host.querySelector('tfoot')?.textContent
}

describe('report preview totals', () => {
  it('shows the whole report total on a page of it', () => {
    expect(footer({
      page: 1, total_pages: 4, total_count: 7, page_size: 2,
      sections: [section({ resolved_totals: { amount: '71.75' } })],
    })).toBe('Total71.750')
  })

  it('adds up the rows when all of them are here', () => {
    expect(footer({ sections: [section()] })).toBe('Total20.500')
  })

  it('has no total row when the report has no totals', () => {
    expect(footer({
      page: 1, total_pages: 1, sections: [section({ totals: {}, resolved_totals: {} })],
    })).toBeUndefined()
  })
})

describe('report preview decimals', () => {
  it('prints as many as the service says, in rows and totals', () => {
    const host = document.createElement('div')
    host.innerHTML = renderToStaticMarkup(
      <ReportPreview preview={{ decimals: { money: 2, number: 2 }, sections: [section()] }} />)
    expect(host.querySelector('tbody').textContent).toContain('10.25')
    expect(host.querySelector('tbody').textContent).not.toContain('10.250')
    expect(host.querySelector('tfoot').textContent).toBe('Total20.50')
  })

  it('keeps three for a service that says nothing', () => {
    expect(footer({ sections: [section()] })).toBe('Total20.500')
  })
})

describe('report preview row numbers', () => {
  const serials = (preview) => {
    const host = document.createElement('div')
    host.innerHTML = renderToStaticMarkup(<ReportPreview preview={preview} />)
    return [...host.querySelectorAll('tbody td:first-child:not([colspan])')].map((td) => td.textContent)
  }

  it('carries on from the pages before', () => {
    expect(serials({
      page: 2, total_pages: 2, total_count: 27, page_size: 25, sections: [section()],
    })).toEqual(['26', '27'])
  })

  it('starts again at each group, on any page', () => {
    const group = (label) => ({ __kind__: '__group__', __label__: label, __level__: 0 })
    const [a, b] = section().rows
    expect(serials({
      page: 2, total_pages: 2, total_count: 60, page_size: 25,
      sections: [section({ grouped: true, rows: [group('X'), a, b, group('Y'), a] })],
    })).toEqual(['1', '2', '1'])
  })
})
