import { http } from '@/utils/httpClient';
import { LOAN_REPAYMENTS_CONFIG } from '../config/module.config';

const BASE = LOAN_REPAYMENTS_CONFIG.apiBasePath;
const LOAN_BASE = '/api/service_payroll/loan';
const RECOVERABLE_STATUSES = ['DISBURSED', 'ACTIVE'];

const normalizeEligibleLoan = (loan = {}) => ({
  ...loan,
  employee_name:
    loan.employee_name ||
    loan.employee_details?.employee_full_name ||
    loan.employee_full_name ||
    '',
  employee_id:
    loan.employee_id ||
    loan.employee_details?.employee_id ||
    '',
});

export const loanRepaymentApi = {
  get: (params = {}) => http.get(`${BASE}/fetch-all/`, { params }),

  create: (payload) => http.post(`${BASE}/create/`, payload),

  /**
   * Fetches recoverable (DISBURSED / ACTIVE) loans with a positive remaining balance
   * across all companies accessible to the signed-in user.
   */
  getApprovedLoans: async () => {
    const utils = await http.get(`${LOAN_BASE}/utils/`, {
      params: { static: true },
    });
    const companies = Array.isArray(utils?.companies) ? utils.companies : [];
    if (companies.length === 0) return [];

    const requests = companies.flatMap((company) =>
      RECOVERABLE_STATUSES.map((status) =>
        http.get(`${LOAN_BASE}/fetch/`, {
          params: {
            company_id: company.id,
            status,
            page: 1,
            page_size: 200,
          },
        })
      )
    );

    const responses = await Promise.all(requests);
    const seen = new Set();
    const loans = [];

    responses.forEach((res) => {
      const items = Array.isArray(res)
        ? res
        : Array.isArray(res?.results)
          ? res.results
          : [];
      items.forEach((item) => {
        if (!item || item.id == null || seen.has(item.id)) return;
        seen.add(item.id);
        if (Number(item.remaining_balance) > 0) {
          loans.push(normalizeEligibleLoan(item));
        }
      });
    });

    return loans;
  },

  getPayPeriods: () => http.get('/api/service_payroll/pay-periods/fetch-all/'),
};

export default loanRepaymentApi;
