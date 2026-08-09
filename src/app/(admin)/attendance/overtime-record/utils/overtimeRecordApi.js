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

export const overtimeRecordApi = {
  getUtils: async (params = {}) => {
    const query = new URLSearchParams()
    if (params.static) query.append('static', params.static)
    if (params.company_id) query.append('company_id', params.company_id)
    if (params.overtime_type) query.append('overtime_type', params.overtime_type)
    if (params.employee) query.append('employee', params.employee)
    if (params.pay_period) query.append('pay_period', params.pay_period)
    if (params.employees_page) query.append('employees_page', params.employees_page)
    if (params.payperiods_page) query.append('payperiods_page', params.payperiods_page)
    if (params.employee_search) query.append('employee_search', params.employee_search)

    const response = await fetch(`${API_BASE_URL}/api/service_attendance/overtime-record/utils/?${query}`, {
      headers: getHeaders()
    })
    if (!response.ok) throw new Error('Failed to fetch overtime record utils')
    return response.json()
  },

  list: async (params = {}) => {
    const query = new URLSearchParams()
    if (params.companyId) query.append('company_id', params.companyId)
    if (params.overtime_type_id) query.append('overtime_type_id', params.overtime_type_id)
    if (params.status) query.append('status', params.status)
    if (params.employee_id) query.append('employee_id', params.employee_id)
    if (params.search) query.append('search', params.search)
    if (params.page) query.append('page', params.page)
    if (params.pageSize) query.append('page_size', params.pageSize)

    const response = await fetch(`${API_BASE_URL}/api/service_attendance/overtime-record/fetch-all/?${query}`, {
      headers: getHeaders()
    })
    if (!response.ok) throw new Error('Failed to fetch overtime records')
    return response.json()
  },

  getById: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/overtime-record/${id}/detail/`, {
      headers: getHeaders()
    })
    if (!response.ok) throw new Error('Failed to fetch overtime record details')
    return response.json()
  },

  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/overtime-record/${id}/delete/`, {
      method: 'DELETE',
      headers: getHeaders()
    })
    if (!response.ok) {
      const data = await response.json()
      throw new Error(data.error || 'Failed to delete overtime record')
    }
    return response.json()
  },

  getHistory: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/overtime-record/${id}/history/`, {
      headers: getHeaders()
    })
    if (!response.ok) throw new Error('Failed to fetch history')
    return response.json()
  },

  getModelHistory: async () => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/overtime-record/model-history/`, {
      headers: getHeaders()
    })
    if (!response.ok) throw new Error('Failed to fetch model history')
    return response.json()
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/overtime-record/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    })
    if (!response.ok) {
      const err = await response.json()
      throw new Error(err.error || 'Failed to create overtime record')
    }
    return response.json()
  },

  update: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/overtime-record/${id}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data)
    })
    if (!response.ok) {
      const err = await response.json()
      throw new Error(err.error || 'Failed to update overtime record')
    }
    return response.json()
  },

  approveReject: async (id, status, remarks = '') => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/overtime-record/${id}/approve/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ status, remarks })
    })
    if (!response.ok) {
      const err = await response.json()
      throw new Error(err.error || `Failed to ${status.toLowerCase()} overtime record`)
    }
    return response.json()
  }
}

export default overtimeRecordApi
