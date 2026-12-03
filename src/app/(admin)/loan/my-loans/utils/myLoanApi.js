import { createCrudApi } from '@/core';
import { MY_LOANS_CONFIG } from '../config/module.config';

export const myLoanApi = createCrudApi(MY_LOANS_CONFIG.apiBasePath, {
  listPath: '/fetch-employee-loan/',
  detailPath: '/details/',
  custom: ({ base, http }) => ({
    getPortfolio: () => http.get(`${base}/my-portfolio/`),
    getInstallmentSchedule: (id) => http.get(`${base}/${id}/installment-schedule/`),
    submitApproval: (id) => http.post(`${base}/${id}/submit/`),
    submit: (id) => http.post(`${base}/${id}/submit/`),
    getSuggestiveRecovery: (loanType) =>
      http.get(`${base}/suggestive-recovery/`, { params: { loan_type: loanType } }),
  }),
});

export const employeeLoanApi = myLoanApi;
export default myLoanApi;
