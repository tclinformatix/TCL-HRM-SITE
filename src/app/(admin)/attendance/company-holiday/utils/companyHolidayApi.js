import BaseURL from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

const API_BASE_URL = BaseURL
const getHeaders = () => {
  const token = secureTokenManager.getToken('access_token')
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  }
}

export const companyHolidayApi = {
  getUtils: async (params = {}) => {
    const query = new URLSearchParams()
    if (params.static) query.append('static', params.static)
    if (params.location) query.append('location', params.location)
    if (params.company_id) query.append('company_id', params.company_id)

    const response = await fetch(`${API_BASE_URL}/api/service_attendance/company-holiday/utils/?${query}`, {
      headers: getHeaders()
    })
    if (!response.ok) throw new Error('Failed to fetch company holiday utils')
    return response.json()
  },

  list: async (params = {}) => {
    const query = new URLSearchParams()
    if (params.companyId) query.append('company_id', params.companyId)
    if (params.location_id) query.append('location_id', params.location_id)
    if (params.search) query.append('search', params.search)
    if (params.page) query.append('page', params.page)
    if (params.pageSize) query.append('page_size', params.pageSize)

    const response = await fetch(`${API_BASE_URL}/api/service_attendance/company-holiday/fetch-all/?${query}`, {
      headers: getHeaders()
    })
    if (!response.ok) throw new Error('Failed to fetch company holidays')
    return response.json()
  },

  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/company-holiday/${id}/delete/`, {
      method: 'DELETE',
      headers: getHeaders()
    })
    if (!response.ok) {
      const data = await response.json()
      throw new Error(data.error || 'Failed to delete company holiday')
    }
    return response.json()
  },

  getHistory: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/company-holiday/${id}/history/`, {
      headers: getHeaders()
    })
    if (!response.ok) throw new Error('Failed to fetch history')
    return response.json()
  },

  getModelHistory: async () => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/company-holiday/model-history/`, {
      headers: getHeaders()
    })
    if (!response.ok) throw new Error('Failed to fetch model history')
    return response.json()
  },

  details: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/company-holiday/${id}/details/`, {
      headers: getHeaders()
    })
    if (!response.ok) throw new Error('Failed to fetch holiday details')
    return response.json()
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/company-holiday/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    })
    if (!response.ok) {
      const err = await response.json()
      throw new Error(err.error || 'Failed to create company holiday')
    }
    return response.json()
  },

  update: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/company-holiday/${id}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data)
    })
    if (!response.ok) {
      const err = await response.json()
      throw new Error(err.error || 'Failed to update company holiday')
    }
    return response.json()
  }
}

export default companyHolidayApi
