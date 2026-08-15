import BaseURL from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

/**
 * borrowingDashboardApi — the one call behind the loan and salary-advance
 * dashboards.
 *
 * `/loan/loan-analytics` made seven separate requests and computed its own
 * arrears figures client-side, which could disagree with the reports. This hits
 * a single endpoint built on the same `reports/base/recovery` maths the arrears
 * and exposure reports use, so the dashboard and the report agree by
 * construction.
 */

export const DASHBOARD_PATHS = {
  LOAN: '/api/service_payroll/loan/dashboard/company-summary/',
  SALARY_ADVANCE: '/api/service_payroll/salary-advances/dashboard/company-summary/',
}

export const getCompanySummary = async (module, companyId) => {
  const path = DASHBOARD_PATHS[module]
  if (!path || !companyId) return null
  const response = await fetch(`${BaseURL}${path}?company_id=${companyId}`, {
    headers: {
      Authorization: `Bearer ${secureTokenManager.getToken('access_token')}`,
      'Content-Type': 'application/json',
    },
  })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    const error = new Error(body.error || body.detail || 'Failed to load the dashboard.')
    error.status = response.status
    throw error
  }
  return response.json()
}

export default { getCompanySummary }
