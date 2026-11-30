import { http, normalizeParams } from '@/utils/httpClient';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import BaseURL from '@/components/utils/BaseURL';
import { getDownloadFilename, downloadBlobResponse } from '@/utils/downloadBlob';
import { MY_LEAVE_REQUESTS_CONFIG } from '../config/module.config';

const BASE = MY_LEAVE_REQUESTS_CONFIG.apiBasePath;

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
   * Fetch leave policy breakdown for an employee/company
   */
  getLeavePolicyBreakdown: (params = {}) => {
    const resolved = normalizeParams(params);
    const policyId = resolved.leave_policy_id || resolved.leave_policy;
    if (policyId) {
      resolved.leave_policy_id = policyId;
      resolved.leave_policy = policyId;
    }
    return http.get(`${BASE}/leave-policy-breakdown/`, { params: resolved });
  },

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
   * Fetch supporting document blob through authenticated preview endpoint
   */
  getDocumentBlob: async (id, documentId, fallbackName = 'document') => {
    const fullUrl = `${BaseURL}${BASE}/${id}/documents/${documentId}/preview/`;
    const response = await authenticatedFetch(fullUrl);
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || error.detail || 'Failed to load document.');
    }
    return {
      blob: await response.blob(),
      filename: getDownloadFilename(response, fallbackName),
    };
  },

  /**
   * Export individual leave request as PDF (supports Content-Disposition & HTTP 202 queued responses)
   */
  exportPdf: async (id) => {
    const fullUrl = `${BaseURL}${BASE}/${id}/export/`;
    const response = await authenticatedFetch(fullUrl);
    return downloadBlobResponse(response, `leave_request_${id}.pdf`);
  },

  /**
   * Canonical export method
   */
  export: (id) => myLeaveRequestApi.exportPdf(id),

  /**
   * Record History audit logs
   */
  getHistory: (id = null) => {
    const url = id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`;
    return http.get(url);
  },

  /**
   * Model-level Feature Audit History logs (wired by useCrudList / CrudListPage)
   */
  getModelHistory: () => http.get(`${BASE}/model-history/`),
};

export default myLeaveRequestApi;
