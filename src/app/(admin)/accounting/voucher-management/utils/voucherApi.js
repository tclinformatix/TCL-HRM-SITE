import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

const API_BASE_URL = ERP_BASE_URL

/**
 * Build request headers for authenticated JSON API calls.
 */
const getHeaders = () => {
  const token = secureTokenManager.getToken('access_token')
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }
}

/**
 * Normalize API responses and throw on non-2xx.
 */
const handleApiError = async (response) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }))
    throw new Error(error.error || error.detail || 'API request failed')
  }
  return response.json()
}

// ==================== UTILS / LOOKUPS ====================

export const voucherUtilsApi = {
  /**
   * Fetch shared journal-entry lookups (e.g., statuses, companies).
   */
  getJournalUtils: async () => {
    const response = await fetch(`${API_BASE_URL}/api/accounting/accounting-utils/journal-entries/utils/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Fetch company-scoped lookups (e.g., journals, periods, currencies).
   */
  getCompanyCurrencies: async (companyId) => {
    const response = await fetch(
      `${API_BASE_URL}/api/accounting/accounting-utils/journal-entries/utils/?company_id=${companyId}`,
      {
        headers: getHeaders(),
      },
    )
    return handleApiError(response)
  },

  getCOAUtis: async (params = {}) => {
    const queryParams = new URLSearchParams()
    if (params.coa_entity_type) queryParams.append('coa_entity_type', params.coa_entity_type)
    const response = await fetch(
      `${API_BASE_URL}/api/accounting/accounting-utils/coa-entity/utils/${
        queryParams.toString() ? '?' + queryParams.toString() : ''
      }`,
      {
        headers: getHeaders(),
      },
    )
    return handleApiError(response)
  },
}

// ============================ voucher management ====================================

export const voucherApi = {
  pdfPreviewSource: 'voucher',

  /**
   * Fetch a paginated list of voucher management.
   */
  getAll: async (companyId, params = {}) => {
    params = params || {}
    const queryParams = new URLSearchParams()
    if (companyId) queryParams.append('company_id', companyId)
    if (params.search) queryParams.append('search', params.search)
    if (params.journal_id) queryParams.append('journal_id', params.journal_id)
    // One value or a comma-separated list — the backend splits on the comma and filters with
    // `status__in`, so "everything I can act on" is one request rather than one per status.
    // An array arrives when the multi-select hands one over directly.
    if (params.status) {
      queryParams.append('status', Array.isArray(params.status) ? params.status.join(',') : params.status)
    }
    if (params.is_system_generated) queryParams.append('is_system_generated', params.is_system_generated)
    if (params.ordering) queryParams.append('ordering', params.ordering)
    if (params.pageNo && params.pageNo != 0) queryParams.append('page', params.pageNo)
    if (params.pageSize) queryParams.append('page_size', params.pageSize)
    if (params.start_date) queryParams.append('start_date', params.start_date)
    if (params.end_date) queryParams.append('end_date', params.end_date)

    const url = `${API_BASE_URL}/api/accounting/journal-entry/fetch-journal-entries/${
      queryParams.toString() ? '?' + queryParams.toString() : ''
    }`
    const response = await fetch(url, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * What this user may do to a voucher in this company.
   *
   * There is no separate "post" permission — `voucher-management.submit` covers raising a
   * voucher, and a voucher reaches POSTED when its last signatory approves it. So posting
   * power is being a signatory on the company's voucher chain, which only the backend can
   * answer.
   */
  getWorkflowRole: async (companyId) => {
    const response = await fetch(
      `${API_BASE_URL}/api/accounting/journal-entry/voucher-workflow-role/?company_id=${companyId}`,
      { headers: getHeaders() },
    )
    return handleApiError(response)
  },

  /**
   * Post a SUBMITTED voucher directly. Only accepted where the company has no signatory
   * chain for vouchers — with a chain, the approvers post it and this is refused.
   */
  postJournal: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${id}/post-journal-entry/`, {
      method: 'POST',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Fetch a single voucher management by id.
   */
  get: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${id}/fetch-journal-entry/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Fetch journal-entry history.
   */
  getHistory: async (id = null) => {
    const url = id
      ? `${API_BASE_URL}/api/accounting/journal-entry/${id}/fetch-journal-entry-history/`
      : `${API_BASE_URL}/api/accounting/journal-entry/fetch-journal-entry-model-history/`

    const respo = await fetch(url, {
      headers: getHeaders(),
    })
    return handleApiError(respo)
  },

  /**
   * Fetch voucher lines for an entry.
   */
  getLines: async (entryId) => {
    const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${entryId}/fetch-journal-lines/`, {
      headers: getHeaders(),
    })
    const data = await handleApiError(response)
    return data.lines || []
  },

  /**
   * Create a new voucher management.
   */
  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/create-journal-entry/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  /**
   * Partially update an existing voucher management.
   */
  update: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${id}/update-journal-entry/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  /**
   * Delete a voucher management.
   */
  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${id}/delete-journal-entry/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Submit/post a voucher management (e.g., DRAFT → POSTED).
   */
  submitJournal: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${id}/submit-journal-entry/`, {
      method: 'POST',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Resubmit a voucher management (typically after rejection).
   */
  resubmit: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${id}/resubmit-journal-entry/`, {
      method: 'POST',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Revise a submitted voucher before approving it — only the signatory whose approval is
   * pending (`entry.can_revise`). `{ header, lines, reason }`; see ReviseVoucherModal.
   */
  revise: async (id, payload) => {
    const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${id}/revise/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    })
    return handleApiError(response)
  },

  /**
   * Reverse a voucher management.
   */
  reverse: async (id, data) => {
    const payload =
      typeof data === 'string'
        ? {
            reversal_date: new Date().toLocaleDateString('en-CA'),
            reason: data,
          }
        : data
    const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${id}/reverse-journal-entry/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    })
    return handleApiError(response)
  },

  /**
   * Archive a voucher management.
   */
  archive: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${id}/archive-journal-entry/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },



  getNextVouCode: async (typeId, date) => {
    const respo = await fetch(
      `${API_BASE_URL}/api/accounting/journal-entry/get-next-journal-doc-no/?journal_pk=${typeId}&tx_date=${date}`,
      {
        headers: getHeaders(),
      },
    )
    return handleApiError(respo)
  },

  getExport: async (entryId) => {
    const respo = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${entryId}/export-journal-entry/`, {
      headers: getHeaders(),
    })
    if (respo && respo.status === 200) return await respo.blob()
    return handleApiError(respo)
  },

  /**
   * Export a voucher as an Excel workbook (gated by voucher-management `excel_export`).
   */
  exportExcel: async (entryId) => {
    const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${entryId}/excel-export-journal-entry/`, {
      headers: getHeaders(),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.error || error.detail || 'Failed to export voucher to Excel.')
    }
    return response.blob()
  },
}

// ==================== voucher line ====================

export const voucherLineApi = {
  /**
   * Fetch lines for a voucher entry.
   */
  get: async (entryId) => {
    const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${entryId}/fetch-journal-lines/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Add a new line to a voucher.
   */
  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/add-journal-line/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  /**
   * Partially update a voucher line.
   */
  update: async (lineId, data) => {
    const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${lineId}/update-journal-line/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  /**
   * Delete a voucher line.
   */
  delete: async (lineId) => {
    const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${lineId}/delete-journal-line/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Fetch journal-line lookups for a company.
   */
  getUtils: async (compId, params = {}) => {
    const queryParams = new URLSearchParams({
      company_id: compId,
      ...params,
    })
    const respo = await fetch(
      `${API_BASE_URL}/api/accounting/accounting-utils/journal-lines/utils/?${queryParams.toString()}`,
      {
        headers: getHeaders(),
      },
    )
    return handleApiError(respo)
  },

  /**
   * Fetch subsidiary (sub-ledger / party) entities for a company — used to tag a
   * journal line to a supplier / customer / employee / project.
   */
  getSubsidiaries: async (compId, params = {}) => {
    const queryParams = new URLSearchParams({ company_id: compId, page_size: 200, is_active: true, ...params })
    const respo = await fetch(
      `${API_BASE_URL}/api/accounting/subsidiary-entity/fetch-entities/?${queryParams.toString()}`,
      {
        headers: getHeaders(),
      },
    )
    return handleApiError(respo)
  },

  /**
   * Download the template for bulk uploading journal lines.
   */
  downloadTemplate: async (entryId) => {
    const response = await fetch(
      `${API_BASE_URL}/api/accounting/journal-entry/download-journal-line-template/?journal_entry_id=${entryId}`,
      {
        headers: getHeaders(),
      },
    )
    if (response.ok) return await response.blob()
    return handleApiError(response)
  },

  /**
   * Bulk upload journal lines from an Excel file.
   */
  bulkUpload: async (formData) => {
    const token = secureTokenManager.getToken('access_token')
    const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/bulk-upload-journal-line/`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    })
    return handleApiError(response)
  },
}
