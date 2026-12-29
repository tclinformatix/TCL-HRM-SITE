import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'

const menu = vi.hoisted(() => ({ props: null }))
vi.mock('@/components/ui/RichActionDropdown', () => ({
  default: (received) => { menu.props = received; return null },
}))
vi.mock('@/utils/toast', () => ({ showToast: vi.fn() }))
vi.mock('@/utils/openPdfPreview', () => ({ openPdfPreview: vi.fn() }))
vi.mock('@/utils/downloadBlob', () => ({ default: vi.fn(), downloadBlobResponse: vi.fn() }))
vi.mock('@/utils/secureTokenManager', async (importOriginal) => ({
  ...(await importOriginal()),
  authenticatedFetch: vi.fn(),
}))

import ExportAccountsMenu from '@/app/(admin)/accounting/chart-of-accounts/components/ExportAccountsMenu'
import { COA_PDF_PATH } from '@/app/(admin)/accounting/chart-of-accounts/utils/accountApi'
import { getPathExportUrl, isAllowedPath } from '@/app/api/pdf-preview/pdfPreviewUtils'
import { downloadBlobResponse } from '@/utils/downloadBlob'
import { openPdfPreview } from '@/utils/openPdfPreview'
import { authenticatedFetch } from '@/utils/secureTokenManager'
import { showToast } from '@/utils/toast'

const props = {
  companyId: 'c1',
  accountType: 'EQUITY & LIABILITIES',
  showInactive: true,
  search: ' cash ',
  canExport: true,
  canExportJson: true,
}
const QUERY = 'company_id=c1&account_type=EQUITY+%26+LIABILITIES&show_inactive=true&search=cash'

let root

const show = (extra) => act(() => root.render(createElement(ExportAccountsMenu, { ...props, ...extra })))
const item = (label) => menu.props.items.find((entry) => entry.label === label && entry.visible !== false)
const click = (label) => act(() => item(label).onClick())

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  authenticatedFetch.mockResolvedValue({ ok: true })
  menu.props = null
  root = createRoot(document.createElement('div'))
})
afterEach(() => {
  act(() => root.unmount())
  vi.unstubAllGlobals()
})

describe('chart of accounts PDF preview route', () => {
  it('reaches the ERP with its filters', () => {
    expect(getPathExportUrl(COA_PDF_PATH, QUERY)).toBe(`http://erp.test${COA_PDF_PATH}?${QUERY}`)
  })

  it.each([
    '/api/accounting/account/',
    '/api/accounting/account/get-accounts/',
    '/api/accounting/account/export/json/',
    '/api/accounting/account/export/pdf/extra/',
  ])('still refuses %s', (path) => {
    expect(isAllowedPath(path)).toBe(false)
  })
})

describe('ExportAccountsMenu', () => {
  it('is hidden without the export permission, even with export-json', () => {
    show({ canExport: false })
    expect(menu.props).toBeNull()
  })

  it('offers JSON only with export-json', () => {
    show({ canExportJson: false })
    expect(item('Export PDF')).toBeDefined()
    expect(item('Export Excel')).toBeDefined()
    expect(item('Export JSON')).toBeUndefined()
    show()
    expect(item('Export JSON')).toBeDefined()
  })

  it('opens the PDF with the current filters', async () => {
    show()
    await click('Export PDF')
    expect(openPdfPreview).toHaveBeenCalledWith({ path: COA_PDF_PATH, query: QUERY })
  })

  it.each([['Export Excel', 'excel', 'xlsx'], ['Export JSON', 'json', 'json']])(
    '%s downloads with the current filters', async (label, format, extension) => {
      show()
      await click(label)
      expect(authenticatedFetch.mock.calls[0][0])
        .toBe(`http://erp.test/api/accounting/account/export/${format}/?${QUERY}`)
      expect(downloadBlobResponse)
        .toHaveBeenCalledWith({ ok: true }, `chart-of-accounts.${extension}`)
      expect(menu.props.loading).toBe(false)
    })

  it('shows the server message when a download fails', async () => {
    downloadBlobResponse.mockRejectedValueOnce(new Error('Permission denied'))
    show()
    await click('Export JSON')
    expect(showToast).toHaveBeenCalledWith('Permission denied', 'danger')
  })
})
