import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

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
    const err = new Error(nonFieldMatch ? nonFieldMatch[1] : message)
    err.status = response.status
    throw err
  }
  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return null
  }
  return response.json()
}

export const warehouseDashboardApi = {
  // Company-wide inventory overview (rendered above the warehouse list)
  getCompanySummary: async (companyId) => {
    const params = new URLSearchParams({ company_id: companyId })
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/inventory-dashboard/company-summary/?${params.toString()}`,
      { headers: getHeaders() }
    )
    return handleApiError(response)
  },

  // Single-warehouse decision panel
  getWarehouseSummary: async (companyId, warehouseId) => {
    const params = new URLSearchParams({ company_id: companyId, warehouse_id: warehouseId })
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/inventory-dashboard/warehouse-summary/?${params.toString()}`,
      { headers: getHeaders() }
    )
    return handleApiError(response)
  },
}
