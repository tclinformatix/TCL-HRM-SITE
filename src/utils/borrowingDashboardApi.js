import { http } from '@/utils/httpClient'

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
  return http.get(path, { params: { company_id: companyId } })
}

export default { getCompanySummary }
