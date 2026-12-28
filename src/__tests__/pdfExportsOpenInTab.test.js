import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/utils/openPdfPreview', () => ({ openPdfPreview: vi.fn() }))
vi.mock('@/utils/secureTokenManager', async (importOriginal) => ({
  ...(await importOriginal()),
  authenticatedFetch: vi.fn(),
}))
vi.mock('@/utils/downloadBlob', async (importOriginal) => {
  const real = await importOriginal()
  return { ...real, saveBlob: vi.fn(), downloadBlobResponse: vi.fn(), default: vi.fn() }
})

import { openPdfPreview } from '@/utils/openPdfPreview'
import { authenticatedFetch } from '@/utils/secureTokenManager'
import BaseURL, { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { resolveExportUrl } from '@/app/api/pdf-preview/pdfPreviewUtils'
import { attendanceRecordApi } from '@/app/(admin)/attendance/record-attendance/utils/attendanceRecordApi'
import { employeeDetailAPI } from '@/app/(admin)/employees/[employeeId]/utils/employeeDetailApi'
import { employeeApi } from '@/app/(admin)/employees/employee-list/utils/employeeApi'
import { myLeaveRequestApi } from '@/app/(admin)/leave-management/my-leave-requests/utils/myLeaveRequestApi'
import { leaveManagementApi } from '@/app/(admin)/leave-management/employee-leave-management/utils/leaveManagementApi'
import { messFoodingManagementApi } from '@/app/(admin)/mess-fooding/mess-fooding-management/utils/messFoodingManagementApi'
import { payrollRunApi } from '@/app/(admin)/payroll/payroll-run-management/utils/payrollRunApi'
import { payrollRecordApi } from '@/app/(admin)/payroll/payroll-record-management/utils/payrollRecordApi'
import { taxSummaryApi } from '@/app/(admin)/payroll/tax-summary/utils/taxSummaryApi'
import { myEarlyPayoutApi } from '@/app/(admin)/salary/my-early-payouts/utils/myEarlyPayoutApi'
import { earlyPayoutApi } from '@/app/(admin)/salary/employee-early-payouts/utils/earlyPayoutApi'
import { reconciliationApi } from '@/app/(admin)/accounting/bank-reconciliation/utils/reconciliationApi'
import { reportApi as movementApi } from '@/app/(admin)/accounting/accounting-reports/utils/reportApi'
import { reportApi as planningApi } from '@/app/(admin)/planning-forecasting/analytics/utils/reportApi'
import { detailsApi } from '@/app/(admin)/requisition-management/requisition-details/[id]/utils/detailsApi'
import { boqLineItemApi } from '@/app/(admin)/project-management/boq-management/boq-items/utils/boqItemApi'
import { budgetApi } from '@/app/(admin)/project-management/budget-management/utils/budgetApi'

const day = { employeeId: 'E1', date: '2026-12-01', companyId: 3 }
const range = { employeeId: 'E1', startDate: '2026-12-01', endDate: '2026-12-09', companyId: 3 }
const ATT = '/api/service_attendance/attendance-records'
const EMP = '/api/employee/employee'
const RUNS = '/api/service_payroll/payroll-runs'
const TAX = '/api/service_payroll/tax'
const payrollRun = { id: 7, run_name: 'July' }

/** [name, call, service, the URL the proxy must end up asking for] */
const CASES = [
  ['attendance employee daily', () => attendanceRecordApi.employeeDailyPdf(day), 'hrm', `${ATT}/employee-daily-pdf/?employee_id=E1&date=2026-12-01&company_id=3`],
  ['attendance employee weekly', () => attendanceRecordApi.employeeWeeklyPdf(day), 'hrm', `${ATT}/employee-weekly-pdf/?employee_id=E1&date=2026-12-01&company_id=3`],
  ['attendance employee monthly', () => attendanceRecordApi.employeeMonthlyPdf(day), 'hrm', `${ATT}/employee-monthly-pdf/?employee_id=E1&date=2026-12-01&company_id=3`],
  ['attendance employee range', () => attendanceRecordApi.employeeCustomRangePdf(range), 'hrm', `${ATT}/employee-custom-range-pdf/?employee_id=E1&start_date=2026-12-01&end_date=2026-12-09&company_id=3`],
  ['attendance company range', () => attendanceRecordApi.companyCustomRangePdf({ ...range, locationId: 2 }), 'hrm', `${ATT}/company-custom-range-pdf/?start_date=2026-12-01&end_date=2026-12-09&company_id=3&location_id=2`],
  ['attendance company daily', () => attendanceRecordApi.companyDailyPdf(day), 'hrm', `${ATT}/company-daily-pdf/?date=2026-12-01&company_id=3`],
  ['attendance company monthly', () => attendanceRecordApi.companyMonthlyPdf(day), 'hrm', `${ATT}/company-monthly-calendar-pdf/?date=2026-12-01&company_id=3`],
  ['attendance company summary', () => attendanceRecordApi.companyMonthlySummaryPdf(day), 'hrm', `${ATT}/company-monthly-summary-pdf/?date=2026-12-01&company_id=3`],
  ['attendance company calendar', () => attendanceRecordApi.companyMonthlyCalendarPdf(day), 'hrm', `${ATT}/company-monthly-calendar-pdf/?date=2026-12-01&company_id=3`],
  ['employee attendance', () => employeeDetailAPI.exportEmployeePdf({ reportType: 'weekly', ...day }), 'hrm', `${EMP}/employee-weekly-pdf/?employee_id=E1&date=2026-12-01&company_id=3`],
  ['employee range', () => employeeDetailAPI.exportEmployeeCustomRange({ ...range, format: 'pdf' }), 'hrm', `${EMP}/employee-custom-range-pdf/?employee_id=E1&start_date=2026-12-01&end_date=2026-12-09&company_id=3`],
  ['employee payroll statement', () => employeeDetailAPI.exportPayrollDoc({ month: 7, year: 2026, company: 3, employeeId: 'E1' }), 'hrm', `${EMP}/export-payroll-doc/?month=7&year=2026&company=3&file_format=pdf&employee_id=E1`],
  ['employee list', () => employeeApi.openReportPdf({ company_id: 3, export_format: 'pdf' }), 'hrm', `${EMP}/export-report/?company_id=3&export_format=pdf`],
  ['my leave request', () => myLeaveRequestApi.exportPdf(5), 'hrm', '/api/service_leave_management/employee-leave-request/5/export/'],
  ['leave request', () => leaveManagementApi.exportPdf(5), 'hrm', '/api/service_leave_management/leave-management/5/download_leave_request_pdf/'],
  ['leave summary', () => leaveManagementApi.downloadLeaveRequestSummary({ company_id: 3, location_ids: [1, 2] }), 'hrm', '/api/service_leave_management/leave-management/download_leave_request_summary/?company_id=3&location_ids=1%2C2'],
  ['mess fooding', () => messFoodingManagementApi.exportPdf(9), 'hrm', '/api/mess-fooding/mess-fooding-header/export-pdf/?mess_fooding_header_id=9'],
  ['mess fooding summary', () => messFoodingManagementApi.exportSummaryPdf({ pay_period_id: 4 }), 'hrm', '/api/mess-fooding/mess-fooding-header/export-summary-pdf/?pay_period_id=4'],
  ['payroll sheet', () => payrollRunApi.exportReport('basic_export', { company: 3, type: 'pdf' }), 'hrm', `${RUNS}/export-payroll/?company=3&type=pdf`],
  ['payroll main report', () => payrollRunApi.exportReport('main_report', { company: 3, type: 'pdf' }), 'hrm', `${RUNS}/export-main-report/?company=3&type=pdf`],
  ['payroll locations', () => payrollRunApi.exportReport('location_reports', { company: 3, type: 'pdf' }), 'hrm', `${RUNS}/export-location-reports/?company=3&type=pdf`],
  ['payroll tax', () => payrollRunApi.exportReport('tax_report', { company: 3, export_format: 'pdf' }), 'hrm', `${RUNS}/get-tax-report-by-location/?company=3&export_format=pdf`],
  ['payroll comparison', () => payrollRunApi.exportCompareRuns(7, [5, 6], 'pdf', false), 'hrm', `${RUNS}/compare-payroll-runs/?base_payroll_run=7&comparison_runs=5%2C6&export_format=pdf&system_generated=false`],
  ['pay period summary', () => payrollRunApi.exportPayPeriodSummary({ company_id: 3, pay_period: 4, type: 'pdf' }), 'hrm', `${RUNS}/export-pay-period-summary/?company=3&pay_period=4&type=pdf`],
  ['record payroll sheet', () => payrollRecordApi.downloadPayrollSheet({ companyId: 3, run: payrollRun, format: 'pdf' }), 'hrm', `${RUNS}/export-payroll/?company=3&payroll_run=7&type=pdf`],
  ['payslips', () => payrollRecordApi.openPayslips({ companyId: 3, run: payrollRun }), 'hrm', `${RUNS}/export-payroll-batch-doc/?company=3&payroll_run_id=7`],
  ['tax fiscal year', () => taxSummaryApi.exportFiscalYearSummary({ company_id: 3 }, 'pdf'), 'hrm', `${TAX}/export-fiscal-year-summary/?company_id=3&export_format=pdf`],
  ['tax payroll run', () => taxSummaryApi.exportPayrollRunSummary(7, 'pdf', true), 'hrm', `${TAX}/7/export-payroll-run-summary/?export_format=pdf&with_employees=true`],
  ['tax employee', () => taxSummaryApi.exportEmployeeTaxDetails(7, 'E1', 'pdf'), 'hrm', `${TAX}/export-employee-tax-details/?payroll_run_id=7&employee_id=E1&export_format=pdf`],
  ['my early payout', () => myEarlyPayoutApi.openPdf(8), 'hrm', '/api/service_payroll/my-payroll-payment-collection/8/application/pdf/'],
  ['early payout', () => earlyPayoutApi.openPdf(8), 'hrm', '/api/service_payroll/payroll-payment-collection/8/application/pdf/'],
  ['bank reconciliation', () => reconciliationApi.statements.export('a1-b2', 'pdf'), 'erp', '/api/accounting/reconciliation/a1-b2/export-statement/'],
  ['account movement', () => movementApi.openMovementPdf({ companyId: 3, accountId: 1 }), 'erp', '/api/accounting/report/movement/export-accounting-movement/?company_reference_id=3&account_id=1&export_type=pdf'],
  ['item history', () => detailsApi.openItemHistoryPdf({ item_id: 1 }), 'erp', '/api/requisition-management/item-requisition-history-export/pdf/?item_id=1'],
  ['planning snapshot', () => planningApi.openPdf(12), 'erp', '/api/project-management/reports/12/export/?export_format=pdf'],
  ['BOQ item', () => boqLineItemApi.openPdf(77), 'erp', '/api/project-management/reports/boq-item-statement/pdf/?boq_item_id=77'],
  ['budget breakdown', () => budgetApi.openPdf(42), 'erp', '/api/project-management/reports/boq-budgeting-header/version-breakdown/pdf/?boq_budgeting_header_id=42'],
]

describe('PDF exports open in a new tab', () => {
  beforeEach(() => vi.clearAllMocks())

  it.each(CASES)('%s', (_name, call, service, url) => {
    call()
    // Synchronously: a tab opened after an await is blocked by the browser.
    expect(openPdfPreview).toHaveBeenCalledTimes(1)
    expect(authenticatedFetch).not.toHaveBeenCalled()
    const { path, query } = openPdfPreview.mock.calls[0][0]
    const search = typeof query === 'object' ? new URLSearchParams(query).toString() : query
    const host = service === 'erp' ? ERP_BASE_URL : BaseURL
    expect(resolveExportUrl({ path, query: search })).toBe(`${host}${url}`)
  })

  it.each([
    ['attendance', () => attendanceRecordApi.employeeDailyExcel(day)],
    ['employee range', () => employeeDetailAPI.exportEmployeeCustomRange({ ...range, format: 'excel' })],
    ['employee payroll statement', () => employeeDetailAPI.exportPayrollDoc({ month: 7, year: 2026, company: 3, employeeId: 'E1', fileFormat: 'excel' })],
    ['payroll sheet', () => payrollRunApi.exportReport('basic_export', { type: 'excel' })],
    ['payroll comparison', () => payrollRunApi.exportCompareRuns(7, [5], 'excel', false)],
    ['pay period summary', () => payrollRunApi.exportPayPeriodSummary({ company: 3, type: 'excel' })],
    ['tax', () => taxSummaryApi.exportPayrollRunSummary(7, 'excel', true)],
  ])('%s Excel is still fetched and downloaded', async (_name, call) => {
    window.URL.createObjectURL = vi.fn(() => 'blob:x')
    window.URL.revokeObjectURL = vi.fn()
    authenticatedFetch.mockResolvedValue(new Response('x'))
    await call()
    expect(authenticatedFetch).toHaveBeenCalledTimes(1)
    expect(openPdfPreview).not.toHaveBeenCalled()
  })
})
