import { describe, expect, it, vi } from 'vitest'

vi.mock('@/utils/numberFormatter', () => ({ formatMoney: (n) => n.toFixed(2) }))
vi.mock('@/utils/openPdfPreview', () => ({ openPdfPreview: vi.fn() }))
const { openPdfPreview } = await import('@/utils/openPdfPreview')

const {
  allocatable, sumOf, labelOf, DELIVERY_STATUSES, INVOICE_STATUSES, INVOICE_SOURCES, PAYMENT_STATUSES, CERTIFICATE_TYPES,
  creditSources, returnCap, RETURN_STATUSES, CREDIT_NOTE_REASONS, DEBIT_NOTE_REASONS, WRITE_OFF_REASONS, OPEN_ITEM_KINDS,
} = await import('@/components/sales/salesHelpers')
const helpers = await import('@/components/sales/salesHelpers')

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

describe('creditSources', () => {
  it('lists credit notes before receipts, keyed by kind so ids never clash', () => {
    const sources = creditSources(
      [{ id: '1', receipt_no: 'RCP-1', receipt_type: 'CUSTOMER', currency: 'BDT', free: '500' }],
      [{ id: '1', note_no: 'CN-1', currency: 'BDT', free: '100' }],
    )
    expect(sources.map((s) => [s.key, s.kind, s.number])).toEqual([['n:1', 'credit_note', 'CN-1'], ['r:1', 'receipt', 'RCP-1']])
    expect(sources[0].label).toBe('CN-1 · credit note · free 100.00 BDT')
    expect(sources[1].label).toBe('RCP-1 · customer · free 500.00 BDT')
    expect(creditSources()).toEqual([])
  })
})

describe('returns, notes and write-offs', () => {
  it('caps a return at what is left and never below zero', () => {
    expect(returnCap({ returnable: '3' })).toBe(3)
    expect(returnCap({ returnable: '-1' })).toBe(0)
    expect(returnCap(undefined)).toBe(0)
  })

  it('mirrors the server choices', () => {
    expect(RETURN_STATUSES.map((s) => s.value)).toEqual(['DRAFT', 'RECEIVED', 'REVERSED', 'CANCELLED'])
    expect(CREDIT_NOTE_REASONS.map((s) => s.value)).toEqual(['RETURN', 'PRICE_ADJUSTMENT', 'REBATE', 'OTHER'])
    expect(DEBIT_NOTE_REASONS.map((s) => s.value)).toEqual(['PRICE_ADJUSTMENT', 'ADDITIONAL_CHARGE', 'OTHER'])
    expect(WRITE_OFF_REASONS.map((s) => s.value)).toEqual(['BAD_DEBT', 'SMALL_BALANCE'])
    expect(OPEN_ITEM_KINDS.debit_note).toBe('debit note')
  })
})

describe('receivables and revenue helpers', () => {
  it('monthEnd gives the last day of a month input', () => {
    expect(helpers.monthEnd('2026-02')).toBe('2026-02-28')
    expect(helpers.monthEnd('2028-02')).toBe('2028-02-29')
    expect(helpers.monthEnd('2026-11')).toBe('2026-11-30')
    expect(helpers.monthEnd('2026-12')).toBe('2026-12-31')
    expect(helpers.monthEnd('')).toBe('')
    expect(helpers.monthEnd('2026-1')).toBe('')
  })

  it('monthStart is the first of the given (or current) month', () => {
    expect(helpers.monthStart('2026-11-04')).toBe('2026-11-01')
    expect(helpers.monthStart()).toBe(`${helpers.isoToday().slice(0, 7)}-01`)
  })

  it('lists mirror the ERP choices', () => {
    expect(helpers.DUNNING_LEVELS.map((l) => l.value)).toEqual(['1', '2', '3'])
    expect(helpers.RUN_TYPES.map((t) => t.value)).toEqual(['DEFERRED_RELEASE', 'ACCRUAL'])
    expect(helpers.SCHEDULE_STATUSES.map((t) => t.value)).toEqual(['ACTIVE', 'COMPLETED', 'CANCELLED'])
    expect(helpers.LEDGER_GROUPS.map((g) => g.value)).toEqual(['source', 'account', 'customer', 'month', 'cost_center', 'project'])
  })

  it('openDocumentPdf opens the preview and reports a failure instead of throwing', () => {
    openPdfPreview.mockImplementationOnce(() => {})
    const onError = vi.fn()
    helpers.openDocumentPdf({ source: helpers.PDF_SOURCES.quotation, id: 'q1' }, onError)
    expect(openPdfPreview).toHaveBeenLastCalledWith({ source: 'sales-quotation', id: 'q1' })
    expect(onError).not.toHaveBeenCalled()
    openPdfPreview.mockImplementationOnce(() => { throw new Error('Authentication token is unavailable.') })
    helpers.openDocumentPdf({ path: helpers.STATEMENT_PDF_PATH, query: {} }, onError)
    expect(onError).toHaveBeenCalledWith('Authentication token is unavailable.')
    openPdfPreview.mockImplementationOnce(() => { throw new Error('') })
    helpers.openDocumentPdf({ source: 'x', id: 1 }, onError)
    expect(onError).toHaveBeenLastCalledWith('Could not open the PDF.')
    openPdfPreview.mockImplementationOnce(() => { throw new Error('ignored') })
    expect(() => helpers.openDocumentPdf({ source: 'x', id: 1 })).not.toThrow()
  })
})
