import { describe, expect, it, vi } from 'vitest'

vi.mock('@/utils/numberFormatter', () => ({ formatMoney: (n) => n.toFixed(2) }))

const {
  allocatable, sumOf, labelOf, DELIVERY_STATUSES, INVOICE_STATUSES, INVOICE_SOURCES, PAYMENT_STATUSES, CERTIFICATE_TYPES,
} = await import('@/components/sales/salesHelpers')

describe('allocatable', () => {
  it('is capped by both the open item and the free receipt money', () => {
    expect(allocatable('2300', '1000')).toBe(1000)
    expect(allocatable(500, '1000.50')).toBe(500)
  })
  it('never goes below zero or chokes on blanks', () => {
    expect(allocatable(undefined, 100)).toBe(0)
    expect(allocatable(-5, 100)).toBe(0)
    expect(allocatable('', '')).toBe(0)
  })
})

describe('sumOf', () => {
  it('adds a column and rounds to cents', () => {
    expect(sumOf([{ amount: '0.1' }, { amount: '0.2' }], 'amount')).toBe(0.3)
    expect(sumOf([{ open: 1150 }, { open: '350.005' }, {}], 'open')).toBe(1500.01)
    expect(sumOf([], 'x')).toBe(0)
  })
})

describe('phase 3 status lists mirror the ERP choices', () => {
  it('labels every backend value', () => {
    expect(DELIVERY_STATUSES.map((s) => s.value)).toEqual(['DRAFT', 'DISPATCHED', 'DELIVERED', 'CANCELLED', 'REVERSED'])
    expect(INVOICE_STATUSES.map((s) => s.value)).toEqual(['DRAFT', 'PENDING_APPROVAL', 'REJECTED', 'POSTED', 'REVERSED', 'CANCELLED'])
    expect(INVOICE_SOURCES.map((s) => s.value)).toEqual(['DELIVERY', 'CONSOLIDATED', 'ORDER', 'MILESTONE', 'DIRECT'])
    expect(PAYMENT_STATUSES.map((s) => s.value)).toEqual(['UNPAID', 'PARTIALLY_PAID', 'PAID'])
    expect(CERTIFICATE_TYPES.map((s) => s.value)).toEqual(['VDS', 'AIT'])
    expect(labelOf(INVOICE_SOURCES, 'MILESTONE')).toBe('Milestone (% of order)')
    expect(labelOf(INVOICE_SOURCES, 'UNKNOWN')).toBe('UNKNOWN')
  })
})
