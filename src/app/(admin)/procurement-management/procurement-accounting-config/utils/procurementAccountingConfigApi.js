import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'
import { utilsQuery, utilsQueryString } from '@/utils/utilsFetcher'

const API_BASE_URL = ERP_BASE_URL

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
    let message = error.error || error.detail

    if (!message && typeof error === 'object' && error !== null) {
      const messages = []
      Object.entries(error).forEach(([key, val]) => {
        const fieldName = key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        if (Array.isArray(val)) {
          messages.push(`${fieldName}: ${val.join(', ')}`)
        } else if (typeof val === 'string') {
          messages.push(`${fieldName}: ${val}`)
        } else {
          messages.push(`${fieldName}: ${JSON.stringify(val)}`)
        }
      })
      if (messages.length > 0) {
        message = messages.join(' | ')
      }
    }

    if (!message) {
      message = 'API request failed'
    }

    const nonFieldMatch = String(message).match(/non_field_errors.*?string='([^']+)'/)
    throw new Error(nonFieldMatch ? nonFieldMatch[1] : message)
  }

  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return null
  }

  return response.json()
}

export const procurementAccountingConfigApi = {
  /** MetadataBuilder utils: `{ static: 'true' }`, or `{ accounts|journal: 'true', company_id, <key>_page, <key>_search }`. */
  getUtils: async (params = {}) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/procurement-accounting-config/utils/${utilsQueryString(utilsQuery(params))}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getCompanies: async () => procurementAccountingConfigApi.getUtils({ static: 'true' }),

  getConfig: async (companyId) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/procurement-accounting-config/get-config/?company_id=${companyId}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  setConfig: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/procurement-accounting-config/set-config/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  getModelHistory: async () => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/procurement-accounting-config/get-procurement-accounting-config-model-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },
}
