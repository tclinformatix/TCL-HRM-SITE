import BaseURL from '@/components/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

const API_BASE_URL = BaseURL

const getHeaders = () => {
  const token = secureTokenManager.getToken('access_token')
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }
}

export const hrLeaveRequestsApi = {
  // Retrieve dropdown options/utilities from utils endpoint
  getUtils: async (params = {}) => {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value) query.set(key, String(value))
    })
    const response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/utils/?${query.toString()}`, {
      headers: getHeaders(),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to fetch utilities' }))
      throw new Error(error.error || 'Failed to fetch utilities')
    }
    return response.json()
  },

  // Paginated list of leave requests with filter parameters
  list: async (pageSize, page = 1, filters = {}) => {
    const params = new URLSearchParams({
      page_size: String(pageSize),
      page: String(page),
    })

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.set(key, String(value))
      }
    })

    const response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/fetch-all/?${params.toString()}`, {
      headers: getHeaders(),
    })
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to fetch leave requests' }))
      throw new Error(error.error || 'Failed to fetch leave requests')
    }
    return response.json()
  },

  // Get individual leave request details
  getDetail: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/${pk}/fetch-request/`, {
      headers: getHeaders(),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to fetch leave request details' }))
      throw new Error(error.error || 'Failed to fetch leave request details')
    }
    return response.json()
  },

  // Create a new leave request
  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to create leave request' }))
      throw new Error(error.error || 'Failed to create leave request')
    }
    return response.json()
  },

  // Update an existing leave request
  update: async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/${pk}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to update leave request' }))
      throw new Error(error.error || 'Failed to update leave request')
    }
    return response.json()
  },

  // Delete a leave request
  delete: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/${pk}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to delete leave request' }))
      throw new Error(error.error || 'Failed to delete leave request')
    }
    return response.json()
  },

  // Approve a leave request
  approve: async (pk, data = {}) => {
    const response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/${pk}/approve/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to approve leave request' }))
      throw new Error(error.error || 'Failed to approve leave request')
    }
    return response.json()
  },

  // Reject a leave request
  reject: async (pk, data = {}) => {
    const response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/${pk}/reject/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to reject leave request' }))
      throw new Error(error.error || 'Failed to reject leave request')
    }
    return response.json()
  },

  // Fetch holidays for a company
  fetchHolidays: async (companyId) => {
    const response = await fetch(`${API_BASE_URL}/api/business_company/holidays/company/${companyId}/holidays/`, {
      headers: getHeaders(),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to fetch holidays' }))
      throw new Error(error.error || 'Failed to fetch holidays')
    }
    return response.json()
  },


  // Fetch all employees
  fetchEmployees: async () => {
    const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
      headers: getHeaders(),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to fetch employees' }))
      throw new Error(error.error || 'Failed to fetch employees')
    }
    return response.json()
  },

  // Fetch all leave policies
  fetchLeavePolicies: async () => {
    const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/fetch-all/`, {
      headers: getHeaders(),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to fetch leave policies' }))
      throw new Error(error.error || 'Failed to fetch leave policies')
    }
    return response.json()
  },

  // Fetch individual leave policy details
  fetchLeavePolicyDetails: async (policyId) => {
    const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/${policyId}/fetch-policy/`, {
      headers: getHeaders(),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to fetch leave policy details' }))
      throw new Error(error.error || 'Failed to fetch leave policy details')
    }
    return response.json()
  },

  // Fetch earned leave eligibility for an employee
  fetchEarnedLeaveEligibility: async (employeeId) => {
    const response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/fetch-employee-earned-leave-eligibility/?employee_id=${employeeId}`, {
      headers: getHeaders(),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to fetch earned leave eligibility' }))
      throw new Error(error.error || 'Failed to fetch earned leave eligibility')
    }
    return response.json()
  },

  // Download bulk leave summary PDF
  downloadBulkPDF: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_leave_management/reports/download-bulk-leave-pdf/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to download bulk PDF' }))
      throw new Error(error.error || error.detail || 'Failed to download bulk PDF')
    }
    return response.blob()
  },

  // Download individual leave request PDF
  downloadRequestPDF: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_leave_management/reports/download-request-pdf/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to download individual request PDF' }))
      throw new Error(error.error || error.detail || 'Failed to download individual request PDF')
    }
    return response.blob()
  },
}
