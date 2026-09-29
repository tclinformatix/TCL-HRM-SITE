/**
 * API client factory for the bulk upload endpoints.
 *
 * A factory rather than a singleton because each feature owns its own route
 * prefix on the backend — `/api/inventory-management/uom/bulk`,
 * `…/receiving/grn/bulk`, and so on. That split exists so every endpoint can be
 * gated by a real static `@require_hrm_permission`, and it means the client needs
 * to be told which prefix it is talking to:
 *
 *     export const uomBulkApi = createBulkApi('/api/inventory-management/uom/bulk')
 *
 * Headers follow the house convention from `unit-of-measurement/utils/uomApi.js`,
 * including attaching `err.status` so `ModuleStateGuard` keeps working. Multipart
 * requests deliberately send ONLY Authorization — setting Content-Type by hand
 * strips the boundary the browser would otherwise add, and the upload silently
 * arrives empty.
 */
import BaseURL, { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { downloadBlobResponse } from '@/utils/downloadBlob'
import { secureTokenManager } from '@/utils/secureTokenManager'

const jsonHeaders = () => ({
  Authorization: `Bearer ${secureTokenManager.getToken('access_token')}`,
  'Content-Type': 'application/json',
})

/** Multipart: no Content-Type, so the browser supplies the boundary. */
const authOnlyHeaders = () => ({
  Authorization: `Bearer ${secureTokenManager.getToken('access_token')}`,
})

const handleApiError = async (response) => {
  if (!response.ok) {
    const body = await response.json().catch(() => ({ error: 'Unknown error occurred' }))
    const message = body.error || body.detail || 'API request failed'
    const nonFieldMatch = String(message).match(/non_field_errors.*?string='([^']+)'/)
    const error = new Error(nonFieldMatch ? nonFieldMatch[1] : message)
    error.status = response.status
    error.body = body
    throw error
  }
  if (response.status === 204 || response.headers.get('content-length') === '0') return null
  return response.json()
}

const query = (params = {}) => {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    search.set(key, String(value))
  })
  const text = search.toString()
  return text ? `?${text}` : ''
}

/** Formats as the backend names them, mapped to the url segment they live under. */
export const BULK_FORMATS = {
  xlsx: { segment: 'excel', label: 'Excel', extension: '.xlsx', accept: '.xlsx' },
  csv: { segment: 'csv', label: 'CSV', extension: '.zip / .csv', accept: '.csv,.zip' },
  json: { segment: 'json', label: 'JSON', extension: '.json', accept: '.json' },
}

export const createBulkApi = (basePath, baseUrl = ERP_BASE_URL) => {
  const url = (suffix) => `${baseUrl}${basePath}${suffix}`
  const segment = (format) => (BULK_FORMATS[format] || BULK_FORMATS.xlsx).segment

  return {
    basePath,

    /** Specs for this feature + which formats this user may use, with reasons. */
    options: async (companyId) => {
      const response = await fetch(url(`/options/${query({ company_id: companyId })}`), {
        headers: jsonHeaders(),
      })
      return handleApiError(response)
    },

    /** Streams the template to disk; resolves with the filename used. */
    downloadTemplate: async (format, companyId, params = {}) => {
      const response = await fetch(
        url(`/template/${segment(format)}/${query({ company_id: companyId, ...params })}`),
        { headers: authOnlyHeaders() },
      )
      return downloadBlobResponse(response, `bulk-upload-template${BULK_FORMATS[format]?.extension || ''}`)
    },

    /** Returns 202 with the created job — validation runs in the background. */
    upload: async (format, { file, companyId, spec, strictMode = false, params }) => {
      const form = new FormData()
      form.append('file', file)
      form.append('company_id', companyId)
      if (spec) form.append('spec', spec)
      if (strictMode) form.append('strict_mode', 'true')
      if (params) form.append('params', JSON.stringify(params))

      const response = await fetch(url(`/upload/${segment(format)}/`), {
        method: 'POST',
        headers: authOnlyHeaders(),
        body: form,
      })
      return handleApiError(response)
    },

    /** Light polling payload. Safe to call every couple of seconds. */
    status: async (jobId) => {
      const response = await fetch(url(`/${jobId}/status/`), { headers: jsonHeaders() })
      return handleApiError(response)
    },

    /** Paginated row results. `state` is one of invalid | valid | committed | failed. */
    rows: async (jobId, { state = 'invalid', page = 1, pageSize = 25, search = '' } = {}) => {
      const response = await fetch(
        url(`/${jobId}/rows/${query({ state, page, page_size: pageSize, search })}`),
        { headers: jsonHeaders() },
      )
      return handleApiError(response)
    },

    /**
     * The rejected rows, with the spec's columns and its reference lists.
     *
     * What makes correcting them possible rather than just visible: the same
     * schema the JSON template publishes, and the same company data that backs
     * the Excel dropdowns. See `bulk_operations/fixing.py`.
     */
    fixForm: async (jobId) => {
      const response = await fetch(url(`/${jobId}/fix/`), { headers: jsonHeaders() })
      return handleApiError(response)
    },

    /**
     * Send corrected rows. Starts a **new** job that inherits this one's spec,
     * company and params — none of which are sent from here, because
     * correcting a row is not choosing a different place to put it.
     */
    submitFix: async (jobId, rows) => {
      // A separate path from the GET, not the same one with another method:
      // DRF routes actions by `url_path`, so two declaring `fix` collide and
      // only the first is registered.
      const response = await fetch(url(`/${jobId}/fix/submit/`), {
        method: 'POST',
        headers: jsonHeaders(),
        body: JSON.stringify({ rows }),
      })
      return handleApiError(response)
    },

    /** Import the validated rows. `skipInvalid: false` is strict mode. */
    commit: async (jobId, { skipInvalid = true } = {}) => {
      const response = await fetch(url(`/${jobId}/commit/`), {
        method: 'POST',
        headers: jsonHeaders(),
        body: JSON.stringify({ skip_invalid: skipInvalid }),
      })
      return handleApiError(response)
    },

    cancel: async (jobId) => {
      const response = await fetch(url(`/${jobId}/cancel/`), {
        method: 'POST',
        headers: jsonHeaders(),
      })
      return handleApiError(response)
    },

    /** The failed rows, shaped so they can be fixed and re-uploaded. */
    downloadErrorReport: async (jobId, format) => {
      const response = await fetch(url(`/${jobId}/error-report/${query({ format })}`), {
        headers: authOnlyHeaders(),
      })
      return downloadBlobResponse(response, 'bulk-upload-errors.xlsx')
    },

    history: async (companyId, { page = 1, pageSize = 20, spec, kind } = {}) => {
      const response = await fetch(
        url(`/history/${query({ company_id: companyId, page, page_size: pageSize, spec, kind })}`),
        { headers: jsonHeaders() },
      )
      return handleApiError(response)
    },

    /** Bulk-submit existing draft documents (GRN / QC / Material Issue only). */
    bulkSubmit: async ({ companyId, spec, ids }) => {
      const response = await fetch(url('/bulk-submit/'), {
        method: 'POST',
        headers: jsonHeaders(),
        body: JSON.stringify({ company_id: companyId, spec, ids }),
      })
      return handleApiError(response)
    },
  }
}

export default createBulkApi
