import { http, openPdfPreview } from '@/core';
import { MY_PAYROLL_CONFIG } from '../config/module.config';

const BASE = MY_PAYROLL_CONFIG.apiBasePath;

/** The server takes the employee from the login, so nothing here names one. */
export const myPayrollApi = {
  records: (params) => http.get(`${BASE}/`, { params }),

  payslip: (recordId) => http.get(`${BASE}/${recordId}/`),

  openPayslip: (record) =>
    openPdfPreview({
      path: '/api/service_payroll/payroll-runs/export-my-payroll-doc/',
      query: { payroll_run_id: record.run.id, file_format: 'pdf' },
    }),

  openHistory: (filters) =>
    openPdfPreview({ path: `${BASE}/reports/payroll-history/pdf/`, query: filters }),
};

export default myPayrollApi;
