import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { createBulkApi } from '@/components/bulk/bulkUploadApi'
import { secureTokenManager } from '@/utils/secureTokenManager'

const API_BASE_URL = ERP_BASE_URL

export const qcBulkApi = createBulkApi('/api/inventory-management/quality-control/qc/bulk')

//: The one QC file shape — results against receipt lines awaiting inspection.
export const QC_BULK_SPEC = 'qc-results'

const getHeaders = () => {
  const token = secureTokenManager.getToken('access_token')
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }
}

const handleApiError = async (response) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }))
    const message = error.error || error.detail || 'API request failed'
    const nonFieldMatch = String(message).match(/non_field_errors.*?string='([^']+)'/)
    const err = new Error(nonFieldMatch ? nonFieldMatch[1] : message)
    err.status = response.status
    throw err
  }

  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return null
  }

  return response.json()
}

/** The name the backend put on the export, so a download keeps it. */
const getDownloadFilename = (response) => {
  const contentDisposition = response.headers.get('content-disposition') || ''
  const encodedMatch = contentDisposition.match(/filename\*\s*=\s*UTF-8''([^;]+)/i)
  if (encodedMatch?.[1]) {
    try {
      return decodeURIComponent(encodedMatch[1].trim().replace(/^['"]|['"]$/g, ''))
    } catch {
      return encodedMatch[1].trim().replace(/^['"]|['"]$/g, '')
    }
  }

  const filenameMatch = contentDisposition.match(/filename\s*=\s*(?:"([^"]+)"|([^;]+))/i)
  return (filenameMatch?.[1] || filenameMatch?.[2] || '').trim()
}

export const qcApi = {
  /**
   * Opens the receipt through the Next `/api/pdf-preview` proxy rather than a blob
   * URL, so the new tab has a real URL and the viewer's Download button saves the
   * backend's filename instead of a UUID. `DetailsActionsRenderer` picks this up
   * when given `exportPdfInNewTab`.
   */
  pdfPreviewSource: 'qc-inspection',

  /**
   * Export a QC inspection as a PDF report.
   *
   * Kept alongside `pdfPreviewSource` for callers that need the bytes themselves
   * (a direct download, or a preview opened outside DetailsActionsRenderer).
   */
  exportPdf: async (pk) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/quality-control/qc-export/pdf/?qc_id=${pk}`,
      { headers: { Authorization: `Bearer ${secureTokenManager.getToken('access_token')}` } }
    )
    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.error || error.detail || 'Failed to export the QC inspection report to PDF.')
    }
    return {
      blob: await response.blob(),
      filename: getDownloadFilename(response),
    }
  },

  getUtils: async (companyId = '') => {
    const params = new URLSearchParams()
    if (companyId) {
      params.set('company_id', companyId)
    }
    const query = params.toString()
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/quality-control/qc/utils/${query ? `?${query}` : ''}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  list: async (companyId, pageSize = 20, page = 1, filters = {}) => {
    const params = new URLSearchParams({
      company_id: companyId,
      page_size: String(pageSize),
      page: String(page),
    })

    Object.entries(filters || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      params.set(key, String(value))
    })

    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/quality-control/qc/fetch/?${params.toString()}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  create: async (grnId) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/quality-control/qc/create-from-grn/`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ grn_id: grnId }),
      }
    )
    return handleApiError(response)
  },

  getDetails: async (pk) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/quality-control/qc/${pk}/detail/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  recordResult: async (pk, data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/quality-control/qc/${pk}/record-result/`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      }
    )
    return handleApiError(response)
  },

  submitApproval: async (pk) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/quality-control/qc/${pk}/submit-approval/`,
      {
        method: 'POST',
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getHistory: async (pk) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/quality-control/qc/${pk}/get-qc-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getModelHistory: async () => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/quality-control/qc/get-qc-model-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getLineHistory: async (linePk) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/quality-control/qc/${linePk}/get-line-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getLineModelHistory: async () => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/quality-control/qc/get-line-model-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },
}
