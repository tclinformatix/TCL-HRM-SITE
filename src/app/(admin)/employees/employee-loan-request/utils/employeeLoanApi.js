import { createCrudApi } from '@/core';

export const employeeLoanApi = createCrudApi('/api/service_payroll/loan/employee', {
  listPath: '/fetch-employee-loan/',
  detailPath: '/details/',
  defaultPageSize: 10,
  paramKeyMap: { employeeId: 'employee_id' },
  transformListParams: (params) => ({ page: 1, ...params }),
  custom: ({ base, http }) => ({
    /**
     * The borrower's own amortization table — same payload the management
     * endpoint returns, behind the same ownership check as `getById`.
     */
    getInstallmentSchedule: (id) => http.get(`${base}/${id}/installment-schedule/`),

    /**
     * Full portfolio for the signed-in borrower in one call. Drives /loan/my-loans.
     */
    getPortfolio: () => http.get(`${base}/my-portfolio/`),

    submitApproval: (id) => http.post(`${base}/${id}/submit/`),

    getSuggestiveRecovery: (loanType) =>
      http.get(`${base}/suggestive-recovery/`, {
        params: { loan_type: String(loanType) },
      }),
  }),
});

export default employeeLoanApi;
