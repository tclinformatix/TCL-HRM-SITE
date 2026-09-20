import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'
import { getDownloadFilename } from '@/utils/downloadBlob'

const API_BASE_URL = ERP_BASE_URL

const getHeaders = () => {
  const token = secureTokenManager.getToken('access_token')
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }
}

const handleApiResponse = async (response) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }))
    throw new Error(error.error || error.detail || 'API request failed')
  }
  return response.json()
}

/** Read through useDashboardQuery (service 'erp') so it is cached and de-duplicated. */
export const SUMMARIZER_ANALYTICS_ENDPOINT = '/api/requisition-management/daily-requisition-summary-header/analytics/'

const EXPORT_PATHS = {
  'top-sheet': '/api/requisition-management/daily-site-requisition-top-sheet-export/',
  'daily-site': '/api/requisition-management/daily-site-requisition-export/',
}

const FILE_EXTENSIONS = { pdf: 'pdf', image: 'png', excel: 'xlsx' }

/** "A4 landscape; font=8.5; scale=0.82" -> { page: 'A4 landscape', font: 8.5, scale: 0.82 } */
export const parseExportPageFit = (header) => {
  if (!header) return null
  const [page, ...pairs] = header.split(';').map((part) => part.trim())
  const values = Object.fromEntries(pairs.map((pair) => pair.split('=')))
  return { page, font: Number(values.font), scale: Number(values.scale) }
}

export const summarizerApi = {
  // ─── TOP SHEET (HEADERS) ENDPOINTS ──────────────────────────────────────────

  /**
   * Fetch company list and other details
   * GET /api/requisition-management/requisition-management-utils/summary-header/informations/utils/
   */
  getSummaryHeaderUtils: async (companyId = null) => {
    let url = `${API_BASE_URL}/api/requisition-management/requisition-management-utils/summary-header/informations/utils/`
    if (companyId) {
      url += `?company_id=${companyId}`
    }
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiResponse(response)
  },

  /**
   * Fetch top sheet daily requisition summaries
   * GET /api/requisition-management/daily-requisition-summary-header/list/
   */
  getSummaryHeaders: async (params = {}) => {
    const query = new URLSearchParams()
    if (params.company_id) query.append('company_id', params.company_id)
    if (params.project_id) query.append('project_id', params.project_id)
    if (params.date) query.append('date', params.date)
    if (params.search) query.append('search', params.search)
    if (params.page) query.append('page', params.page)
    if (params.page_size) query.append('page_size', params.page_size)

    const url = `${API_BASE_URL}/api/requisition-management/daily-requisition-summary-header/list/?${query.toString()}`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiResponse(response)
  },

  /**
   * Get detail for a specific daily summary header
   * GET /api/requisition-management/daily-requisition-summary-header/{header-pk}/details/
   */
  getHeaderDetails: async (pk) => {
    const url = `${API_BASE_URL}/api/requisition-management/daily-requisition-summary-header/${pk}/details/`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiResponse(response)
  },

  /**
   * Update particulars/remarks for a daily summary header row (in-row)
   * PATCH /api/requisition-management/daily-requisition-summary-header/{header-pk}/update/
   */
  updateHeader: async (pk, data) => {
    const url = `${API_BASE_URL}/api/requisition-management/daily-requisition-summary-header/${pk}/update/`
    const response = await fetch(url, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiResponse(response)
  },

  /**
   * Check status of daily summary preparation
   * GET /api/requisition-management/daily-requisition-summary-header/summarize-status/
   */
  getSummarizeStatus: async (date) => {
    const query = new URLSearchParams()
    if (date) query.append('date', date)
    const url = `${API_BASE_URL}/api/requisition-management/daily-requisition-summary-header/summarize-status/?${query.toString()}`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiResponse(response)
  },

  /**
   * Trigger daily summary generation. Unchanged projects are reused unless `force`;
   * `headerIds` limits the run to those rows (retry one project).
   * POST /api/requisition-management/daily-requisition-summary-header/summarize/
   */
  summarize: async (date, { force = false, headerIds = null } = {}) => {
    const url = `${API_BASE_URL}/api/requisition-management/daily-requisition-summary-header/summarize/`
    const response = await fetch(url, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ date, force, ...(headerIds?.length ? { header_ids: headerIds } : {}) }),
    })
    return handleApiResponse(response)
  },

  /**
   * Get single header's change logs/history
   * GET /api/requisition-management/daily-requisition-summary-header/{header-pk}/history/
   */
  getHeaderHistory: async (pk) => {
    const url = `${API_BASE_URL}/api/requisition-management/daily-requisition-summary-header/${pk}/history/`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiResponse(response)
  },

  /**
   * Get whole model's change log/history
   * GET /api/requisition-management/daily-requisition-summary-header/model-history/
   */
  getHeaderModelHistory: async (params = {}) => {
    const query = new URLSearchParams()
    if (params.page) query.append('page', params.page)
    if (params.page_size) query.append('page_size', params.page_size)
    if (params.search) query.append('search', params.search)
    if (params.user) query.append('user', params.user)
    if (params.action) query.append('action', params.action)
    if (params.start_date) query.append('start_date', params.start_date)
    if (params.end_date) query.append('end_date', params.end_date)
    if (params.expand) query.append('expand', params.expand)

    const url = `${API_BASE_URL}/api/requisition-management/daily-requisition-summary-header/model-history/?${query.toString()}`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiResponse(response)
  },

  // ─── DAILY SITE REQUISITIONS (LINE ITEMS) ENDPOINTS ───────────────────────

  /**
   * Fetch line items lookup options
   * GET /api/requisition-management/requisition-management-utils/summary-lines/informations/utils/
   */
  getLineItemUtils: async (companyId, projectCode = null, requisitionId = null) => {
    const query = new URLSearchParams()
    if (companyId) query.append('company_id', companyId)
    if (projectCode) query.append('project_code', projectCode)
    if (requisitionId) query.append('requisition_id', requisitionId)

    const url = `${API_BASE_URL}/api/requisition-management/requisition-management-utils/summary-lines/informations/utils/?${query.toString()}`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiResponse(response)
  },

  /**
   * Fetch daily site requisitions line items (grouped)
   * GET /api/requisition-management/daily-requisition-summary-line-item/list/
   */
  getLineItems: async (params = {}) => {
    const query = new URLSearchParams()
    if (params.company_id) query.append('company_id', params.company_id)
    if (params.summary_header_id) query.append('summary_header_id', params.summary_header_id) // header_id
    if (params.header_type) query.append('header_type', params.header_type)
    if (params.date) query.append('date', params.date)
    if (params.project_id) query.append('project_id', params.project_id)
    if (params.search) query.append('search', params.search)
    if (params.page) query.append('page', params.page)
    if (params.page_size) query.append('page_size', params.page_size)

    const url = `${API_BASE_URL}/api/requisition-management/daily-requisition-summary-line-item/list/?${query.toString()}`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiResponse(response)
  },

  /**
   * Create daily requisition line item
   * POST /api/requisition-management/daily-requisition-summary-line-item/create/
   */
  createLineItem: async (data) => {
    const url = `${API_BASE_URL}/api/requisition-management/daily-requisition-summary-line-item/create/`
    const response = await fetch(url, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiResponse(response)
  },

  /**
   * Fetch line item details
   * GET /api/requisition-management/daily-requisition-summary-line-item/{summay-line-pk}/details/
   */
  getLineItemDetails: async (pk) => {
    const url = `${API_BASE_URL}/api/requisition-management/daily-requisition-summary-line-item/${pk}/details/`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiResponse(response)
  },

  /**
   * Update line item
   * PATCH /api/requisition-management/daily-requisition-summary-line-item/{summary-line-pk}/update/
   */
  updateLineItem: async (pk, data) => {
    const url = `${API_BASE_URL}/api/requisition-management/daily-requisition-summary-line-item/${pk}/update/`
    const response = await fetch(url, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiResponse(response)
  },

  /**
   * Delete line item
   * DELETE /api/requisition-management/daily-requisition-summary-line-item/{summary-line-pk}/delete/
   */
  deleteLineItem: async (pk) => {
    const url = `${API_BASE_URL}/api/requisition-management/daily-requisition-summary-line-item/${pk}/delete/`
    const response = await fetch(url, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }))
      throw new Error(error.error || error.detail || 'Failed to delete line item')
    }
    return true
  },

  /**
   * Delete several line items at once. All or nothing: if any id is missing or outside
   * the user's access, nothing is deleted and the error names those ids.
   * POST /api/requisition-management/daily-requisition-summary-line-item/bulk-delete/
   */
  bulkDeleteLineItems: async (ids) => {
    const url = `${API_BASE_URL}/api/requisition-management/daily-requisition-summary-line-item/bulk-delete/`
    const response = await fetch(url, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ ids }),
    })
    return handleApiResponse(response)
  },

  /**
   * Get single line item's history
   * GET /api/requisition-management/daily-requisition-summary-line-item/{summary-line-pk}/history/
   */
  getLineItemHistory: async (pk) => {
    const url = `${API_BASE_URL}/api/requisition-management/daily-requisition-summary-line-item/${pk}/history/`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiResponse(response)
  },

  /**
   * Get daily site requisitions model-level history
   * GET /api/requisition-management/daily-requisition-summary-line-item/model-history/
   */
  getLineItemModelHistory: async (params = {}) => {
    const query = new URLSearchParams()
    if (params.page) query.append('page', params.page)
    if (params.page_size) query.append('page_size', params.page_size)
    if (params.search) query.append('search', params.search)
    if (params.user) query.append('user', params.user)
    if (params.action) query.append('action', params.action)
    if (params.start_date) query.append('start_date', params.start_date)
    if (params.end_date) query.append('end_date', params.end_date)
    if (params.expand) query.append('expand', params.expand)

    const url = `${API_BASE_URL}/api/requisition-management/daily-requisition-summary-line-item/model-history/?${query.toString()}`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiResponse(response)
  },

  // ─── EXPORTS (PDF / PNG / EXCEL) ───────────────────────────────────────────

  /**
   * Fetch a one-page export as a blob.
   * kind: 'top-sheet' | 'daily-site'; format: 'pdf' | 'image' | 'excel'
   * Returns { blob, fileName, pageFit } — pageFit is the backend's X-Page-Fit header,
   * e.g. "A4 landscape; font=8.5; scale=1.0".
   */
  exportReport: async (kind, format, { date, projectCode, download = false } = {}) => {
    const query = new URLSearchParams()
    if (date) query.append('date', date)
    if (projectCode) query.append('project_code', projectCode)
    if (download) query.append('download', '1')

    const url = `${API_BASE_URL}${EXPORT_PATHS[kind]}${format}/?${query.toString()}`
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${secureTokenManager.getToken('access_token')}` },
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.error || `Failed to export ${format.toUpperCase()}`)
    }
    const blob = await response.blob()
    if (!blob.size) throw new Error(`The ${format.toUpperCase()} came back empty. Please try again.`)
    return {
      blob,
      fileName: getDownloadFilename(response, `${kind === 'top-sheet' ? 'Top-Sheet' : 'Daily-Site-Requisition'}_${date}.${FILE_EXTENSIONS[format]}`),
      pageFit: parseExportPageFit(response.headers.get('X-Page-Fit')),
    }
  },
}
