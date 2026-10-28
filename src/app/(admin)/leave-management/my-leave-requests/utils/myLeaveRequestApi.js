import { http } from '@/utils/httpClient';
import { saveBlob } from '@/utils/downloadBlob';
import { MY_LEAVE_REQUESTS_CONFIG } from '../config/module.config';

const BASE = MY_LEAVE_REQUESTS_CONFIG.apiBasePath;

const normalizeParams = (params = {}) => {
  if (!params || typeof params !== 'object') return {};
  const resolved = { ...params };
  if (resolved.companyId) {
    resolved.company_id = resolved.companyId;
    delete resolved.companyId;
  }
  if (resolved.pageSize) {
    resolved.page_size = resolved.pageSize;
    delete resolved.pageSize;
  }
  return resolved;
};

/**
 * Standardized REST API client for My Leave Requests module.
 * Fully compliant with @/utils/httpClient standards.
 */
export const myLeaveRequestApi = {
  /**
   * Fetch utility dropdown options (companies, leave policies, status list)
   */
  getUtils: (params = {}) => http.get(`${BASE}/utils/`, { params: normalizeParams(params) }),

  /**
   * Fetch paginated list of employee's own leave requests
   */
  get: (companyIdOrParams = {}, page = 1, pageSize = 20, search = '', filters = {}) => {
    let paramsObj = {};
    if (typeof companyIdOrParams === 'object' && companyIdOrParams !== null) {
      paramsObj = { ...companyIdOrParams };
    } else {
      paramsObj = {
        company_id: companyIdOrParams,
        page,
        page_size: pageSize,
        search,
        ...filters,
      };
    }
    return http.get(`${BASE}/fetch/`, { params: normalizeParams(paramsObj) });
  },

  /**
   * Fetch single leave request detail
   */
  getById: (id, options = {}) => http.get(`${BASE}/${id}/detail/`, options),

  /**
   * Create a new leave request (JSON or FormData)
   */
  create: (data, options) =>
    options ? http.post(`${BASE}/create/`, data, options) : http.post(`${BASE}/create/`, data),

  /**
   * Update an existing leave request (JSON or FormData)
   */
  update: (id, data, options) =>
    options ? http.patch(`${BASE}/${id}/update/`, data, options) : http.patch(`${BASE}/${id}/update/`, data),

  /**
   * Cancel an existing pending leave request
   */
  cancel: (id, options) =>
    options ? http.patch(`${BASE}/${id}/cancel/`, {}, options) : http.patch(`${BASE}/${id}/cancel/`),

  /**
   * Delete leave request (contract parity)
   */
  delete: (id, options) =>
    options ? http.delete(`${BASE}/${id}/`, options) : http.delete(`${BASE}/${id}/`),

  /**
   * Fetch leave policy breakdown for an employee/company
   */
  getLeavePolicyBreakdown: (params = {}) =>
    http.get(`${BASE}/leave-policy-breakdown/`, { params: normalizeParams(params) }),

  /**
   * Preview cross-year leave balance deductions for date range
   */
  getLeaveRequestPreview: (params = {}) =>
    http.get(`${BASE}/leave-request-preview/`, { params: normalizeParams(params) }),

  /**
   * Fetch leave balance summary for the employee
   */
  getLeaveBalance: (params = {}) =>
    http.get(`${BASE}/leave-balance/`, { params: normalizeParams(params) }),

  /**
   * Export individual leave request as PDF
   */
  exportPdf: async (id) => {
    const blob = await http.blob(`${BASE}/${id}/export/`);
    saveBlob(blob, `leave_request_${id}.pdf`);
    return blob;
  },

  /**
   * Canonical export method
   */
  export: (id) => myLeaveRequestApi.exportPdf(id),

  /**
   * Record History & Model History audit logs
   */
  getHistory: (id = null) => {
    const url = id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`;
    return http.get(url);
  },
};

export default myLeaveRequestApi;
