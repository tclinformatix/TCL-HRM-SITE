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
    console.error(error)
    const message = error.error || error.detail || 'API request failed'
    const nonFieldMatch = message.match(/non_field_errors.*?string='([^']+)'/)
    throw new Error(nonFieldMatch ? nonFieldMatch[1] : message)
  }
  if (response.status === 204 || response.headers.get('content-length') === '0') return null
  return response.json()
}

export const assetCategoryApi = {
  getUtils: async (params = {}) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/utils/category/utils/${utilsQueryString(utilsQuery(params))}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  get: async (compId, pageSize, page = 1, search) => {
    const response = await fetch(
      `${API_BASE_URL}/api/asset-management/category/list/?company_id=${compId}&page_size=${pageSize}&page=${page}${search ? `&search=${search}` : ''}`,
      { headers: getHeaders() },
    )
    return handleApiError(response)
  },

  getById: async (categoryId) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/category/${categoryId}/detail`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/category/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  update: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/category/${id}/update/`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/category/${id}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getHistory: async (id = null) => {
    const url = id
      ? `${API_BASE_URL}/api/asset-management/category/${id}/get-asset-category-history/`
      : `${API_BASE_URL}/api/asset-management/category/get-asset-category-model-history/`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiError(response)
  },

  setFieldRequirement: async (categoryId, data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/category/${categoryId}/field-requirement/set/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  updateFieldRequirement: async (categoryId, fieldRequirementId, data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/category/${categoryId}/field-requirement/${fieldRequirementId}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  deleteFieldRequirement: async (categoryId, fieldRequirementId) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/category/${categoryId}/field-requirement/${fieldRequirementId}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getFieldRequirementHistory: async (categoryId, fieldRequirementId) => {
    const response = await fetch(
      `${API_BASE_URL}/api/asset-management/category/${categoryId}/field-requirement/${fieldRequirementId}/get-asset-field-requirement-history/`,
      {
        headers: getHeaders(),
      },
    )
    return handleApiError(response)
  },

  getFieldRequirements: async (categoryId) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/category/${categoryId}/field-requirements/`, { headers: getHeaders() })
    return handleApiError(response)
  },

  getAssetFields: async (categoryId) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/category/${categoryId}/asset-fields/`, { headers: getHeaders() })
    return handleApiError(response)
  },

  getSubCategoriesByCategory: async (companyId, categoryId, { pageSize, page, filters }) => {
    const params = new URLSearchParams({
      page_size: String(pageSize),
      page: String(page),
    })

    Object.entries(filters || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      params.set(key, String(value))
    })
    const response = await fetch(
      `${API_BASE_URL}/api/asset-management/category/${categoryId}/list-sub-categories?${companyId ? `company_id=${companyId}&` : ''}${params.toString()}`,
      { headers: getHeaders() },
    )
    return handleApiError(response)
  },

  getAssetsByCategory: async (companyId, categoryId, { pageSize, page, filters }) => {
    const params = new URLSearchParams({
      page_size: String(pageSize),
      page: String(page),
    })

    Object.entries(filters || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      params.set(key, String(value))
    })
    const response = await fetch(
      `${API_BASE_URL}/api/asset-management/category/${categoryId}/list-asset?${companyId ? `company_id=${companyId}&` : ''}${params.toString()}`,
      { headers: getHeaders() },
    )
    return handleApiError(response)
  },
}
