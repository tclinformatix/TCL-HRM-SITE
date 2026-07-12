import BaseURL from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

const API_BASE_URL = BaseURL

const getHeaders = () => {
  const token = secureTokenManager.getToken('access_token')
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }
}

export const messFoodingCollectionApi = {
  getUtils: async (params = {}) => {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value) query.set(key, String(value))
    })
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-util/mess-fooding-debited-util/?${query.toString()}`, {
      headers: getHeaders(),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to fetch utility data' }))
      throw new Error(error.error || 'Failed to fetch utility data')
    }
    return response.json()
  },

  list: async (pageSize, page = 1, filters = {}) => {
    const params = new URLSearchParams({
      page_size: String(pageSize),
      page: String(page),
    })

    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, String(value))
    })

    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/list/?${params.toString()}`, {
      headers: getHeaders(),
    })
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to fetch data' }))
      throw new Error(error.error || 'Failed to fetch data')
    }
    return response.json()
  },

  getDetail: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/${pk}/details/`, {
      headers: getHeaders(),
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to fetch details')
    }
    return response.json()
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to create record')
    }
    return response.json()
  },

  update: async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/${pk}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to update record')
    }
    return response.json()
  },

  delete: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/${pk}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to delete record')
    }
    return response.json()
  },

  bulkUpload: async (formData) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/bulk-upload/`, {
      method: 'POST',
      headers: {
        'Authorization': getHeaders().Authorization,
      },
      body: formData,
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to upload file')
    }
    return response.json()
  },

  submitMessFoodingHeader: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/${pk}/submit/`, {
      method: 'PATCH',
      headers: getHeaders(),
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to submit header')
    }
    return response.json()
  },

  finalizeMessFoodingHeader: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/${pk}/finalize/`, {
      method: 'PATCH',
      headers: getHeaders(),
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to finalize header')
    }
    return response.json()
  },

  bulkDownloadTemplate: async (params) => {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value) query.set(key, String(value))
    })
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/bulk-download-template/?${query.toString()}`, {
      headers: getHeaders(),
    })
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to download template' }))
      throw new Error(error.error || error.detail || 'Failed to download template')
    }

    const blob = await response.blob()
    const contentDisposition = response.headers.get('content-disposition')
    let filename = 'bulk_upload_template.xlsx'
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/)
      if (filenameMatch && filenameMatch[1]) {
        filename = filenameMatch[1].replace(/['"]/g, '').trim()
      }
    }
    if (!filename) filename = 'bulk_upload_template.xlsx'

    return {
 blob,
filename 
}
  },
  
  exportPdf: async (params) => {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value) query.set(key, String(value))
    })
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/export-pdf/?${query.toString()}`, {
      headers: getHeaders(),
    })
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to export PDF' }))
      throw new Error(error.error || error.detail || 'Failed to export PDF')
    }

    const blob = await response.blob()
    const contentDisposition = response.headers.get('content-disposition')
    let filename = 'mess_fooding_collection.pdf'
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/)
      if (filenameMatch && filenameMatch[1]) {
        filename = filenameMatch[1].replace(/['"]/g, '').trim()
      }
    }
    if (!filename) filename = 'mess_fooding_collection.pdf'

    return {
 blob,
filename 
}
  },

  getDisbursementSummary: async (params = {}) => {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value) query.set(key, String(value))
    })
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/summary/?${query.toString()}`, {
      headers: getHeaders(),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to fetch disbursement summary' }))
      throw new Error(error.error || 'Failed to fetch disbursement summary')
    }
    return response.json()
  },
}
