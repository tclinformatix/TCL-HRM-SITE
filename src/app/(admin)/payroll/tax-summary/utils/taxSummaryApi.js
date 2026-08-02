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

const getHeadersForExport = () => {
  const token = secureTokenManager.getToken('access_token')
  return {
    Authorization: `Bearer ${token}`,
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

export const taxSummaryApi = {
  getUtils: async (params = {}) => {
    const queryParams = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.set(key, String(value))
      }
    })
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax/utils/?${queryParams.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  list: async (companyId, pageSize = 20, page = 1, filters = {}) => {
    const params = new URLSearchParams()
    if (companyId) {
      params.set('company_id', String(companyId))
    }
    params.set('page_size', String(pageSize))
    params.set('page', String(page))

    Object.entries(filters || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      if (key === 'company_id') return
      params.set(key, String(value))
    })

    const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax/fetch-all/?${params.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getFiscalYearSummary: async (companyId, params = {}) => {
    const queryParams = new URLSearchParams()
    if (companyId) {
      queryParams.set('company_id', String(companyId))
    }
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.set(key, String(value))
      }
    })

    const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax/fiscal-year-summary/?${queryParams.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getPayrollRunSummary: async (payrollRunPk) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax/${payrollRunPk}/payroll-run-summary/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getEmployeesWithTax: async (payrollRunId) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax/employee-with-tax/?payroll_run_id=${payrollRunId}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getEmployeeTaxDetails: async (payrollRunId, employeeId) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax/employee-tax-details/?payroll_run_id=${payrollRunId}&employee_id=${employeeId}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  exportFiscalYearSummary: async (companyId, params = {}) => {
    const queryParams = new URLSearchParams()
    if (companyId) {
      queryParams.set('company_id', String(companyId))
    }
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.set(key, String(value))
      }
    })

    return fetch(`${API_BASE_URL}/api/service_payroll/tax/export-fiscal-year-summary/?${queryParams.toString()}`, {
      headers: getHeadersForExport(),
    })
  },

  exportPayrollRunSummary: async (payrollRunPk, companyId, params = {}) => {
    const queryParams = new URLSearchParams()
    if (companyId) {
      queryParams.set('company_id', String(companyId))
    }
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.set(key, String(value))
      }
    })

    return fetch(`${API_BASE_URL}/api/service_payroll/tax/${payrollRunPk}/export-payroll-run-summary/?${queryParams.toString()}`, {
      headers: getHeadersForExport(),
    })
  },

  exportEmployeeTaxDetails: async (companyId, params = {}) => {
    const queryParams = new URLSearchParams()
    if (companyId) {
      queryParams.set('company_id', String(companyId))
    }
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.set(key, String(value))
      }
    })

    return fetch(`${API_BASE_URL}/api/service_payroll/tax/export-employee-tax-details/?${queryParams.toString()}`, {
      headers: getHeadersForExport(),
    })
  },
}
