import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/utils/toast', () => ({ showToast: vi.fn() }))
vi.mock('@/utils/secureTokenManager', () => ({
  secureTokenManager: { getToken: vi.fn() },
  refreshAccessToken: vi.fn(),
}))
vi.mock('@/utils/downloadBlob', () => ({ saveBlob: vi.fn() }))

import { GET } from '@/app/api/pdf-preview/[ticket]/[filename]/route'
import { POST } from '@/app/api/pdf-preview/route'
import { isAllowedPath } from '@/app/api/pdf-preview/pdfPreviewUtils'
import { saveBlob } from '@/utils/downloadBlob'
import { openPdfBlob } from '@/utils/openPdfBlob'
import { openPdfPreview } from '@/utils/openPdfPreview'
import { refreshAccessToken, secureTokenManager } from '@/utils/secureTokenManager'
import { showToast } from '@/utils/toast'

const PATH = '/api/service_payroll/payroll-runs/export-payroll/'

const post = (query = 'company=3', path = PATH) => {
  const form = new FormData()
  form.set('path', path)
  form.set('query', query)
  form.set('token', 'tok')
  return POST({ url: 'http://localhost/api/pdf-preview', formData: async () => form })
}

const get = (response) => {
  const [, ticket, filename] = response.headers.get('Location').match(/pdf-preview\/([^/]+)\/(.+)$/)
  const [name, value] = response.headers.get('Set-Cookie').split(';')[0].split(/=(.*)/s)
  return GET(
    { headers: new Headers(), cookies: { get: (key) => (key === name ? { value } : undefined) } },
    { params: { ticket, filename } },
  )
}

const pdf = () =>
  new Response('%PDF', {
    headers: { 'content-type': 'application/pdf', 'content-disposition': 'attachment; filename="pay.pdf"' },
  })
const json = (body, status) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('PDF preview proxy', () => {
  it('shows an attachment inline, under the name the backend gave it', async () => {
    const fetchMock = vi.fn(async () => pdf())
    vi.stubGlobal('fetch', fetchMock)
    const shown = await get(await post())
    expect(shown.status).toBe(200)
    expect(shown.headers.get('Content-Disposition')).toBe('inline; filename="pay.pdf"')
    expect(fetchMock.mock.calls[1][0]).toBe(fetchMock.mock.calls[0][0])
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe('Bearer tok')
  })

  it('carries hundreds of employee ids through the cookie', async () => {
    const fetchMock = vi.fn(async () => pdf())
    vi.stubGlobal('fetch', fetchMock)
    const ids = Array.from({ length: 700 }, (_, i) => 1000 + i * 3).join(',')
    const query = new URLSearchParams({ company: '3', employee_ids: ids }).toString()
    expect(query.length).toBeGreaterThan(4096)
    expect((await get(await post(query))).status).toBe(200)
    expect(new URL(fetchMock.mock.calls[1][0]).searchParams.get('employee_ids')).toBe(ids)
  })

  it('refuses a request too long for the cookie before running the export', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const noise = Array.from({ length: 200 }, () => crypto.randomUUID()).join(',')
    const response = await post(`employee_ids=${noise}`)
    expect(response.status).toBe(413)
    expect(await response.text()).toContain('Too many individual records')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([
    ['an error', json({ error: 'No records <b>found</b>' }, 404), 404, 'No records &#60;b&#62;found&#60;/b&#62;'],
    ['a JSON error sent as 200', json({ error: 'Company Id is required' }, 200), 422, 'Company Id is required'],
    ['a queued report', json({ detail: 'Queued for you' }, 202), 200, 'Queued for you'],
    ['a server error page', new Response('<h1>Traceback</h1>', { status: 500 }), 500, 'could not create this PDF (500)'],
  ])('explains %s on a readable page', async (_name, upstream, status, message) => {
    vi.stubGlobal('fetch', vi.fn(async () => upstream))
    const response = await post()
    const html = await response.text()
    expect(response.status).toBe(status)
    expect(response.headers.get('Content-Type')).toContain('text/html')
    expect(html).toContain(message)
    expect(html).not.toContain('Traceback')
  })

  it.each([
    '/api/service_payroll/payroll-runs/',
    '/api/service_payroll/payroll-runs/7/details/',
    '/api/service_payroll/payroll-runs/export-payroll/extra/',
    '/api/service_payroll/tax/fetch-all/',
    '/api/service_payroll/payroll-payment-collection/8/fetch/',
    '/api/employee/employee/fetch-employees/',
    '/api/employee/employee/employee-daily-report/',
    '/api/service_attendance/attendance-records/list-attendance-records/',
    '/api/service_leave_management/leave-management/5/approve/',
    '/api/mess-fooding/mess-fooding-header/list/',
    '/api/accounting/reconciliation/5/get-statement/',
  ])('still refuses %s', (path) => {
    expect(isAllowedPath(path)).toBe(false)
  })
})

describe('openPdfPreview', () => {
  let tab
  let submit
  beforeEach(() => {
    vi.clearAllMocks()
    tab = { close: vi.fn() }
    vi.spyOn(window, 'open').mockReturnValue(tab)
    submit = vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(() => {})
  })

  it('submits at once with a valid token', () => {
    secureTokenManager.getToken.mockReturnValue('tok')
    openPdfPreview({ path: PATH })
    expect(submit).toHaveBeenCalledTimes(1)
    expect(refreshAccessToken).not.toHaveBeenCalled()
  })

  it('opens the tab first, then renews an expired token and submits', async () => {
    secureTokenManager.getToken.mockReturnValueOnce(null).mockReturnValue('new')
    refreshAccessToken.mockResolvedValue(true)
    openPdfPreview({ path: PATH })
    expect(window.open).toHaveBeenCalledTimes(1)
    expect(submit).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
    expect(tab.close).not.toHaveBeenCalled()
  })

  it('closes the tab and says so when the token cannot be renewed', async () => {
    secureTokenManager.getToken.mockReturnValue(null)
    refreshAccessToken.mockResolvedValue(false)
    openPdfPreview({ path: PATH })
    await vi.waitFor(() => expect(tab.close).toHaveBeenCalled())
    expect(submit).not.toHaveBeenCalled()
    expect(showToast).toHaveBeenCalledWith(expect.stringContaining('session'), 'danger')
  })
})

describe('openPdfBlob', () => {
  const blob = new Blob(['%PDF'], { type: 'application/pdf' })
  let tab
  beforeEach(() => {
    vi.clearAllMocks()
    tab = { close: vi.fn() }
    vi.spyOn(window, 'open').mockReturnValue(tab)
    window.URL.createObjectURL = vi.fn(() => 'blob:x')
  })

  it('opens the tab before the PDF is ready', async () => {
    const done = openPdfBlob(async () => blob)
    expect(window.open).toHaveBeenCalledTimes(1)
    expect(await done).toBe(true)
    expect(tab.location).toBe('blob:x')
  })

  it('opens nothing for a source that showed its own preview', async () => {
    expect(await openPdfBlob(() => undefined)).toBe(false)
    expect(window.open).not.toHaveBeenCalled()
  })

  it('closes the tab when building the PDF fails', async () => {
    await expect(openPdfBlob(async () => { throw new Error('no') })).rejects.toThrow('no')
    expect(tab.close).toHaveBeenCalled()
  })

  it('downloads instead when the browser blocks the tab', async () => {
    window.open.mockReturnValue(null)
    await openPdfBlob(blob, { filename: 'a.pdf' })
    expect(saveBlob).toHaveBeenCalledWith(expect.any(Blob), 'a.pdf')
  })
})
