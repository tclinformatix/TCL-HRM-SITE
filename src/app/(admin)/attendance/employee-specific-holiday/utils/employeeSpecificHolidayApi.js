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

export const employeeSpecificHolidayApi = {
  getUtils: async (params = {}) => {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        query.append(key, val)
      }
    })

    const response = await fetch(`${API_BASE_URL}/api/service_attendance/employee-specific-holiday/utils/?${query}`, {
      headers: getHeaders()
    })
    if (!response.ok) throw new Error('Failed to fetch employee specific holiday utils')
    return response.json()
  },

  list: async (params = {}) => {
    const query = new URLSearchParams()
    if (params.companyId) query.append('company_id', params.companyId)
    if (params.employee_id) query.append('employee_id', params.employee_id)
    if (params.location_id) query.append('location_id', params.location_id)
    if (params.department_id) query.append('department_id', params.department_id)
    if (params.designation_id) query.append('designation_id', params.designation_id)
    if (params.day) query.append('day', params.day)
    if (params.search) query.append('search', params.search)
    if (params.page) query.append('page', params.page)
    if (params.pageSize) query.append('page_size', params.pageSize)

    const response = await fetch(`${API_BASE_URL}/api/service_attendance/employee-specific-holiday/fetch-employee-specific-holidays/?${query}`, {
      headers: getHeaders()
    })
    if (!response.ok) throw new Error('Failed to fetch employee specific holidays')
    return response.json()
  },

  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/employee-specific-holiday/${id}/delete-employee-specific-holidays/`, {
      method: 'DELETE',
      headers: getHeaders()
    })
    if (!response.ok) {
      const data = await response.json()
      throw new Error(data.error || 'Failed to delete employee specific holiday')
    }
    return response.json()
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/employee-specific-holiday/create-employee-specific-holidays/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    })
    const resData = await response.json()
    if (!response.ok || resData.error) {
      throw new Error(resData.error ? (typeof resData.error === 'object' ? JSON.stringify(resData.error) : resData.error) : 'Failed to create employee specific holiday')
    }
    return resData
  },

  update: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/employee-specific-holiday/${id}/update-employee-specific-holidays/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data)
    })
    const resData = await response.json()
    if (!response.ok || resData.error) {
      throw new Error(resData.error ? (typeof resData.error === 'object' ? JSON.stringify(resData.error) : resData.error) : 'Failed to update employee specific holiday')
    }
    return resData
  },

  bulkUpdate: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/employee-specific-holiday/bulk-update/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    })
    if (!response.ok) {
      const err = await response.json()
      throw new Error(err.error || 'Failed to perform bulk update')
    }
    return response.json()
  },

  getHistory: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/employee-specific-holiday/${id}/history/`, {
      headers: getHeaders()
    })
    if (!response.ok) throw new Error('Failed to fetch history')
    return response.json()
  },

  getModelHistory: async () => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/employee-specific-holiday/model-history/`, {
      headers: getHeaders()
    })
    if (!response.ok) throw new Error('Failed to fetch model history')
    return response.json()
  }
}

export default employeeSpecificHolidayApi
