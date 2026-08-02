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

const downloadFile = async (response, defaultFilename) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Export failed' }))
    throw new Error(error.error || error.detail || 'Export failed')
  }

  const blob = await response.blob()
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url

  // Try to parse filename from Content-Disposition header
  const disposition = response.headers.get('content-disposition')
  let filename = defaultFilename
  if (disposition && disposition.indexOf('attachment') !== -1) {
    const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/
    const matches = filenameRegex.exec(disposition)
    if (matches != null && matches[1]) {
      filename = matches[1].replace(/['"]/g, '')
    }
  }

  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.URL.revokeObjectURL(url)
}

export const taxSummaryApi = {
  getUtils: async (params = {}) => {
    const queryParams = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '' && value !== 'undefined' && value !== 'null') {
        queryParams.set(key, String(value))
      }
    })
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax/utils/?${queryParams.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  list: async (params = {}) => {
    console.log('[taxSummaryApi.list] Called with params:', params)
    const queryParams = new URLSearchParams()
    const cleanParams = {}
    
    Object.entries(params).forEach(([key, value]) => {
      let paramKey = key
      if (key === 'companyId') paramKey = 'company_id'
      if (key === 'pageSize') paramKey = 'page_size'
      
      if (value !== undefined && value !== null && value !== '' && value !== 'undefined' && value !== 'null') {
        cleanParams[paramKey] = String(value)
      }
    })

    if (!cleanParams.company_id) {
      console.warn('[taxSummaryApi.list] Ignored call: company_id is required but missing or invalid.')
      return { results: [], count: 0 }
    }

    Object.entries(cleanParams).forEach(([key, value]) => {
      queryParams.set(key, value)
    })

    const fetchUrl = `${API_BASE_URL}/api/service_payroll/tax/fetch-all/?${queryParams.toString()}`
    console.log('[taxSummaryApi.list] Fetching URL:', fetchUrl)
    const response = await fetch(fetchUrl, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getFiscalYearSummary: async (params = {}) => {
    const queryParams = new URLSearchParams()
    const cleanParams = {}
    
    Object.entries(params).forEach(([key, value]) => {
      let paramKey = key
      if (key === 'companyId') paramKey = 'company_id'
      
      if (value !== undefined && value !== null && value !== '' && value !== 'undefined' && value !== 'null') {
        cleanParams[paramKey] = String(value)
      }
    })

    if (!cleanParams.company_id) {
      console.warn('[taxSummaryApi.getFiscalYearSummary] Ignored call: company_id is required but missing or invalid.')
      return null
    }

    Object.entries(cleanParams).forEach(([key, value]) => {
      queryParams.set(key, value)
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

  exportFiscalYearSummary: async (params = {}, format) => {
    const queryParams = new URLSearchParams()
    const cleanParams = {}
    
    Object.entries(params).forEach(([key, value]) => {
      let paramKey = key
      if (key === 'companyId') paramKey = 'company_id'
      
      if (value !== undefined && value !== null && value !== '' && value !== 'undefined' && value !== 'null') {
        cleanParams[paramKey] = String(value)
      }
    })

    if (!cleanParams.company_id) {
      console.warn('[taxSummaryApi.exportFiscalYearSummary] Ignored call: company_id is required.')
      throw new Error('Company ID is required')
    }

    Object.entries(cleanParams).forEach(([key, value]) => {
      queryParams.set(key, value)
    })

    if (format) {
      queryParams.set('export_format', String(format))
    }

    const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax/export-fiscal-year-summary/?${queryParams.toString()}`, {
      headers: getHeadersForExport(),
    })
    const ext = format === 'excel' ? 'xlsx' : 'pdf'
    return downloadFile(response, `fiscal_year_tax_summary.${ext}`)
  },

  exportPayrollRunSummary: async (payrollRunPk, format, withEmployees) => {
    const queryParams = new URLSearchParams()
    if (format) {
      queryParams.set('export_format', String(format))
    }
    if (withEmployees !== undefined) {
      queryParams.set('with_employees', String(withEmployees))
    }

    const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax/${payrollRunPk}/export-payroll-run-summary/?${queryParams.toString()}`, {
      headers: getHeadersForExport(),
    })
    const ext = format === 'excel' ? 'xlsx' : 'pdf'
    return downloadFile(response, `payroll_run_tax_summary_${payrollRunPk}.${ext}`)
  },

  exportEmployeeTaxDetails: async (payrollRunId, employeeId, format) => {
    const queryParams = new URLSearchParams()
    if (payrollRunId) {
      queryParams.set('payroll_run_id', String(payrollRunId))
    }
    if (employeeId) {
      queryParams.set('employee_id', String(employeeId))
    }
    if (format) {
      queryParams.set('export_format', String(format))
    }

    const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax/export-employee-tax-details/?${queryParams.toString()}`, {
      headers: getHeadersForExport(),
    })
    const ext = format === 'excel' ? 'xlsx' : 'pdf'
    return downloadFile(response, `employee_tax_details_${employeeId}.${ext}`)
  },
}
