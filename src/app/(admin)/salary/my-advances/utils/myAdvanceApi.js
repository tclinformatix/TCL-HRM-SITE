import { http } from '@/utils/httpClient';
import { MY_ADVANCES_CONFIG } from '../config/module.config';

const BASE = MY_ADVANCES_CONFIG.apiBasePath;

export const myAdvanceApi = {
  /**
   * Fetch employee dropdown utils (pay periods, company defaults)
   */
  getUtils: (params = {}) => {
    const resolvedParams = { pay_period: 'true', ...params };
    if (params.companyId) resolvedParams.company_id = params.companyId;
    return http.get(`${BASE}/fetch-employee-utils/`, { params: resolvedParams });
  },

  /**
   * Fetch full employee borrower portfolio (active, pending, history, summary, next_deduction)
   */
  getPortfolio: () => http.get(`${BASE}/my-portfolio/`),

  /**
   * Fetch list of employee salary advances
   */
  get: ({
    companyId,
    company_id,
    status,
    start_date,
    startDate,
    end_date,
    endDate,
    search,
    page = 1,
    pageSize,
    page_size,
    ...rest
  } = {}) => {
    const params = {
      company_id: companyId || company_id,
      status,
      start_date: start_date || startDate,
      end_date: end_date || endDate,
      search,
      page,
      page_size: page_size || pageSize,
      ...rest,
    };
    return http.get(`${BASE}/fetch-employee-salary-advance/`, { params });
  },

  /**
   * Fetch detailed record for a specific advance request
   */
  getById: (id, options = {}) => {
    return http.get(`${BASE}/${id}/fetch_advance/`, options);
  },

  /**
   * Create a new employee advance request
   */
  create: (payload) => http.post(`${BASE}/create/`, payload),

  /**
   * Update an existing pending/draft advance request
   */
  update: (id, payload) => http.patch(`${BASE}/${id}/update/`, payload),

  /**
   * Delete an un-submitted or draft advance request
   */
  delete: (id) => http.delete(`${BASE}/${id}/delete/`),

  /**
   * Submit an advance request for managerial approval
   */
  submit: (id) => http.post(`${BASE}/${id}/submit/`),
};

export default myAdvanceApi;
