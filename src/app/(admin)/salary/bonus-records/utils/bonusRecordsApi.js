import { http } from '@/utils/httpClient';
import BaseURL from '@/components/utils/BaseURL';
import { createBulkApi } from '@/components/bulk/bulkUploadApi';
import { BONUS_RECORD_CONFIG } from '../config/module.config';

const BASE = BONUS_RECORD_CONFIG.apiBasePath;

export const bonusRecordsBulkApi = createBulkApi(
  '/api/service_payroll/bonus-records/bulk',
  BaseURL
);

export const bonusRecordsApi = {
  /**
   * Fetch utility datasets for company, status choices, and cascading dropdowns
   * GET /api/service_payroll/bonus-records/utils/
   */
  getUtils: (params = {}) => {
    const resolvedParams = { ...params };
    if (params.companyId) resolvedParams.company_id = params.companyId;
    if (params.company) resolvedParams.company_id = params.company;
    if (params.employeeId) resolvedParams.employee_id = params.employeeId;
    if (params.bonusTypeId) resolvedParams.bonus_type_id = params.bonusTypeId;
    if (params.payPeriodId) resolvedParams.pay_period_id = params.payPeriodId;
    return http.get(`${BASE}/utils/`, { params: resolvedParams });
  },

  /**
   * Fetch paginated bonus records list.
   * GET /api/service_payroll/bonus-records/fetch-all/?company_id=...
   */
  get: ({
    companyId,
    company_id,
    page = 1,
    pageSize = 20,
    page_size,
    search,
    status,
    employee_id,
    bonus_type_id,
    pay_period_id,
    bonus_date_from,
    bonus_date_to,
    filters = {},
    ...rest
  } = {}) => {
    const resolvedCompanyId = companyId || company_id || filters?.company_id || filters?.company;
    const resolvedPageSize = pageSize || page_size || filters?.page_size;
    const resolvedSearch = search !== undefined ? search : filters?.search;
    const resolvedStatus = status || filters?.status;

    const params = {
      ...(resolvedCompanyId ? { company_id: resolvedCompanyId } : {}),
      ...(resolvedSearch && String(resolvedSearch).trim() ? { search: String(resolvedSearch).trim() } : {}),
      ...(resolvedStatus && resolvedStatus !== 'ALL' ? { status: resolvedStatus } : {}),
      ...(employee_id || filters?.employee_id ? { employee_id: employee_id || filters?.employee_id } : {}),
      ...(bonus_type_id || filters?.bonus_type_id ? { bonus_type_id: bonus_type_id || filters?.bonus_type_id } : {}),
      ...(pay_period_id || filters?.pay_period_id ? { pay_period_id: pay_period_id || filters?.pay_period_id } : {}),
      ...(bonus_date_from || filters?.bonus_date_from ? { bonus_date_from: bonus_date_from || filters?.bonus_date_from } : {}),
      ...(bonus_date_to || filters?.bonus_date_to ? { bonus_date_to: bonus_date_to || filters?.bonus_date_to } : {}),
      ...(page ? { page } : {}),
      ...(resolvedPageSize ? { page_size: resolvedPageSize } : {}),
      ...rest,
    };

    return http.get(`${BASE}/fetch-all/`, { params });
  },

  /**
   * Fetch single bonus record details by PK.
   * GET /api/service_payroll/bonus-records/{id}/details/
   */
  getById: (id, params = {}) => {
    const resolvedParams = { ...params };
    if (params.companyId) resolvedParams.company_id = params.companyId;
    return http.get(`${BASE}/${id}/details/`, { params: resolvedParams });
  },

  /**
   * Create a new bonus record.
   * POST /api/service_payroll/bonus-records/create/
   */
  create: (payload) => http.post(`${BASE}/create/`, payload),

  /**
   * Update an existing bonus record.
   * PATCH /api/service_payroll/bonus-records/{id}/update/
   */
  update: (id, payload) => http.patch(`${BASE}/${id}/update/`, payload),

  /**
   * Delete a bonus record.
   * DELETE /api/service_payroll/bonus-records/{id}/delete/
   */
  delete: (id) => http.delete(`${BASE}/${id}/delete/`),

  /**
   * Approve a bonus record.
   * POST /api/service_payroll/bonus-records/{id}/approve/
   */
  approve: (id, remarks = '') => {
    const payload = remarks ? { remarks: String(remarks).trim() } : {};
    return http.post(`${BASE}/${id}/approve/`, payload);
  },

  /**
   * Reject a bonus record.
   * POST /api/service_payroll/bonus-records/{id}/reject/
   */
  reject: (id, remarks = '') => {
    const payload = { remarks: String(remarks || '').trim() };
    return http.post(`${BASE}/${id}/reject/`, payload);
  },

  /**
   * Mark a bonus record as paid.
   * POST /api/service_payroll/bonus-records/{id}/mark-as-paid/
   */
  markAsPaid: (id) => http.post(`${BASE}/${id}/mark-as-paid/`, {}),

  /**
   * Approve or reject many pending bonus records at once.
   * POST /api/service_payroll/bonus-records/bulk-action/
   */
  bulkAction: ({ action, bonus_record_ids = [], remarks = '' }) => {
    const payload = {
      action,
      bonus_record_ids: bonus_record_ids.map(Number),
      ...(remarks && String(remarks).trim() ? { remarks: String(remarks).trim() } : {}),
    };
    return http.post(`${BASE}/bulk-action/`, payload);
  },

  /**
   * Fetch the calculated bonus amount and breakdown
   * GET /api/service_payroll/bonus-records/calculate-amount/?employee_id=...&bonus_type_id=...
   */
  fetchBonusAmount: (employeeId, bonusTypeId) => {
    if (!employeeId || !bonusTypeId) return Promise.resolve(null);
    return http.get(`${BASE}/calculate-amount/`, {
      params: {
        employee_id: employeeId,
        bonus_type_id: bonusTypeId,
      },
    });
  },

  /**
   * Fetch audit log history for a single bonus record or model.
   * GET /api/service_payroll/bonus-records/{id}/history/
   */
  getHistory: (id = null) => {
    const url = id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`;
    return http.get(url);
  },

  /**
   * Fetch model-level audit history.
   * GET /api/service_payroll/bonus-records/model-history/
   */
  getModelHistory: (params = {}) => http.get(`${BASE}/model-history/`, { params }),
};

export default bonusRecordsApi;
