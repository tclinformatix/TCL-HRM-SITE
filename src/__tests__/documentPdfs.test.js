import { describe, expect, it, vi } from 'vitest'

vi.mock('@/components/ui/AppButton', () => ({ default: () => null }))
vi.mock('@/utils/toast', () => ({ showToast: vi.fn() }))
import { getExportUrl, getPathExportUrl, isAllowedPath } from '@/app/api/pdf-preview/pdfPreviewUtils'
import { PDF_SOURCES, STATEMENT_PDF_PATH } from '@/components/sales/salesHelpers'

/** X-07: every sales / production document PDF reaches the ERP through the preview proxy, and nothing else does. */
describe('sales and production document PDFs', () => {
  it.each([
    ['quotation', 'q-1', '/api/sales/quotations/q-1/pdf/'],
    ['salesOrder', 'so-1', '/api/sales/sales-orders/so-1/pdf/'],
    ['proforma', 'so-1', '/api/sales/sales-orders/so-1/proforma-pdf/'],
    ['challan', 'd-1', '/api/sales/deliveries/d-1/pdf/'],
    ['mushak', 'i-1', '/api/sales/invoices/i-1/pdf/'],
    ['creditNote', 'cn-1', '/api/sales/credit-notes/cn-1/pdf/'],
    ['dunningLetter', 'l-1', '/api/sales/receivables/dunning/l-1/letter-pdf/'],
    ['productionOrder', 'p-1', '/api/production/production-orders/p-1/pdf/'],
  ])('%s → ERP %s', (key, id, path) => {
    expect(getExportUrl(PDF_SOURCES[key], id)).toBe(`http://erp.test${path}`)
  })

  it('encodes the id so it cannot change the route', () => {
    expect(getExportUrl(PDF_SOURCES.quotation, '../x?y')).toBe('http://erp.test/api/sales/quotations/..%2Fx%3Fy/pdf/')
    expect(getExportUrl(PDF_SOURCES.quotation, '')).toBeNull()
  })

  it('allows the statement PDF on ERP with its query', () => {
    expect(isAllowedPath(STATEMENT_PDF_PATH)).toBe(true)
    expect(getPathExportUrl(STATEMENT_PDF_PATH, 'customer=c1&date_from=2026-11-01'))
      .toBe('http://erp.test/api/sales/receivables/statement/pdf/?customer=c1&date_from=2026-11-01')
  })

  it.each([
    '/api/sales/receivables/',
    '/api/sales/receivables/statement/',
    '/api/sales/receivables/statement/pdf/extra/',
    '/api/sales/receivables/dunning/1/letter-pdf/',
    '/api/sales/receivables/statement/pdf/../../customers/',
    '//evil.test/api/sales/receivables/statement/pdf/',
  ])('rejects %s as a free path', (path) => {
    expect(isAllowedPath(path)).toBe(false)
  })
})

describe('pdfButton', () => {
  it('is a plain element whose onClick and icon the details header can fold into its menu', async () => {
    const { pdfButton } = await import('@/components/sales/PdfButton')
    const el = pdfButton({ key: 'proforma', source: PDF_SOURCES.proforma, id: 'so-1', label: 'Proforma' })
    expect(el.key).toBe('proforma')
    expect(typeof el.props.onClick).toBe('function')
    expect(el.props.icon).toBe('solar:printer-minimalistic-broken')
    expect(el.props.children.props.children).toBe('Proforma')
  })
})
