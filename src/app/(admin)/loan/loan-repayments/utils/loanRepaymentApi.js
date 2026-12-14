import { http } from '@/utils/httpClient';
import { LOAN_REPAYMENTS_CONFIG } from '../config/module.config';

const BASE = LOAN_REPAYMENTS_CONFIG.apiBasePath;
const LOAN_BASE = '/api/service_payroll/loan';
const RECOVERABLE_STATUSES = ['DISBURSED', 'ACTIVE'];

const fetchAllRecoverablePages = async (companyId, status) => {
  const items = [];
  const visitedNext = new Set();
  let page = 1;
  while (true) {
    const res = await http.get(`${LOAN_BASE}/fetch/`, {
      params: {
        company_id: companyId,
        status,
        page,
        page_size: 200,
      },
    });
    const pageItems = Array.isArray(res)
      ? res
      : Array.isArray(res?.results)
        ? res.results
        : [];
    items.push(...pageItems);
    if (Array.isArray(res) || !res?.next || pageItems.length === 0) {
      break;
    }
    if (visitedNext.has(res.next)) {
      throw new Error('Pagination cycle detected while loading eligible loans.');
    }
    visitedNext.add(res.next);
    page += 1;
  }
  return items;
};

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
      RECOVERABLE_STATUSES.map((status) => fetchAllRecoverablePages(company.id, status))
    );

    const pageLists = await Promise.all(requests);
    const seen = new Set();
    const loans = [];

    pageLists.forEach((items) => {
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
