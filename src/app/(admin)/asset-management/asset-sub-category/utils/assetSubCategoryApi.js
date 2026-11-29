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
    const message = error.error || error.detail || 'API request failed'
    const nonFieldMatch = String(message).match(/non_field_errors.*?string='([^']+)'/)
    throw new Error(nonFieldMatch ? nonFieldMatch[1] : message)
  }

  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return null
  }

  return response.json()
}

export const assetSubCategoryApi = {
  getUtils: async (params = {}) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/utils/sub-category/utils/${utilsQueryString(utilsQuery(params))}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getCategories: async (companyId, pageSize = 200, page = 1, search) => {
    const response = await fetch(
      `${API_BASE_URL}/api/asset-management/category/list/?company_id=${companyId}&page_size=${pageSize}&page=${page}${search ? `&search=${search}` : ''}`,
      { headers: getHeaders() },
    )
    return handleApiError(response)
  },

  get: async (companyId, pageSize, page = 1, search, categoryId) => {
    let url = `${API_BASE_URL}/api/asset-management/sub-category/list/?company_id=${companyId}&page_size=${pageSize}&page=${page}`
    if (search) url += `&search=${search}`
    if (categoryId) url += `&category_id=${categoryId}`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiError(response)
  },

  getByCategory: async (companyId, categoryId) => {
    const params = new URLSearchParams({
      company_id: String(companyId),
      category_id: String(categoryId),
    })
    const response = await fetch(`${API_BASE_URL}/api/asset-management/sub-category/list/?${params.toString()}`, { headers: getHeaders() })
    return handleApiError(response)
  },

  getEmployees: async (companyId) => {
    const url = companyId
      ? `${API_BASE_URL}/api/employee/employees/fetch-all/?company_id=${companyId}`
      : `${API_BASE_URL}/api/employee/employees/fetch-all/`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiError(response)
  },

  getById: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/sub-category/${id}/detail/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getHistory: async (id = null) => {
    const url = id
      ? `${API_BASE_URL}/api/asset-management/sub-category/${id}/get-asset-sub-category-history/`
      : `${API_BASE_URL}/api/asset-management/sub-category/get-asset-sub-category-model-history/`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiError(response)
  },

  getFieldRequirementHistory: async (requirementId) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/sub-category/${requirementId}/get-asset-field-requirement-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/sub-category/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  update: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/sub-category/${id}/update/`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/sub-category/${id}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  setFieldRequirement: async (subCategoryId, data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/sub-category/${subCategoryId}/field-requirement/set/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  updateFieldRequirement: async (subCategoryId, fieldRequirementId, data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/asset-management/sub-category/${subCategoryId}/field-requirement/${fieldRequirementId}/update/`,
      {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify(data),
      },
    )
    return handleApiError(response)
  },

  deleteFieldRequirement: async (subCategoryId, fieldRequirementId) => {
    const response = await fetch(
      `${API_BASE_URL}/api/asset-management/sub-category/${subCategoryId}/field-requirement/${fieldRequirementId}/delete/`,
      {
        method: 'DELETE',
        headers: getHeaders(),
      },
    )
    return handleApiError(response)
  },
  getAssetsBySubCategory: async (companyId, subCategoryId, { pageSize, page, filters }) => {
    const params = new URLSearchParams({
      page_size: String(pageSize),
      page: String(page),
    })

    Object.entries(filters || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      params.set(key, String(value))
    })
    const response = await fetch(
      `${API_BASE_URL}/api/asset-management/sub-category/${subCategoryId}/list-asset?${companyId ? `company_id=${companyId}&` : ''}${params.toString()}`,
      { headers: getHeaders() },
    )
    return handleApiError(response)
  },
}
