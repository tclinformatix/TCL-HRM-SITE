import { http, serializeParams } from '@/utils/httpClient';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import BaseURL from '@/components/utils/BaseURL';
import { getDownloadFilename, downloadBlobResponse } from '@/utils/downloadBlob';
import { EMPLOYEE_LEAVE_MANAGEMENT_CONFIG } from '../config/module.config';

const BASE = EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.apiBasePath;

export const leaveManagementApi = {
  /**
   * Fetch utility dropdown options (companies, status, employees, locations, leave policies)
   */
  getUtils: (params = {}) => {
    const resolvedParams = { ...params };
    if (resolvedParams.companyId) {
      resolvedParams.company_id = resolvedParams.companyId;
      delete resolvedParams.companyId;
    }
    return http.get(`${BASE}/utils/`, { params: resolvedParams });
  },

  /**
   * Fetch paginated list of leave requests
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

    const resolvedParams = { ...paramsObj };
    if (resolvedParams.companyId) {
      resolvedParams.company_id = resolvedParams.companyId;
      delete resolvedParams.companyId;
    }
    if (resolvedParams.pageSize) {
      resolvedParams.page_size = resolvedParams.pageSize;
      delete resolvedParams.pageSize;
    }
    if (resolvedParams.location_id && !resolvedParams.location_ids) {
      resolvedParams.location_ids = resolvedParams.location_id;
    }

    return http.get(`${BASE}/fetch/`, { params: resolvedParams });
  },

  /**
   * Fetch eligible leave policies for creating a leave request
   */
  getEligibleLeavePolicies: (params = {}) => {
    const resolvedParams = { ...params };
    if (resolvedParams.companyId) {
      resolvedParams.company_id = resolvedParams.companyId;
      delete resolvedParams.companyId;
    }
    if (resolvedParams.employeeId) {
      resolvedParams.employee_id = resolvedParams.employeeId;
      delete resolvedParams.employeeId;
    }
    return http.get(`${BASE}/eligible-leave-policies/`, { params: resolvedParams });
  },

  /**
   * Fetch leave policy breakdown for an employee
   */
  getLeavePolicyBreakdown: (params = {}) =>
    http.get(`${BASE}/leave-policy-breakdown/`, { params }),

  /**
   * Preview what a leave over this date range would charge, per balance year
   */
  getLeaveRequestPreview: (params = {}) =>
    http.get(`${BASE}/leave-request-preview/`, { params }),

  /**
   * Fetch single leave request detail
   */
  getById: (id, options = {}) => http.get(`${BASE}/${id}/detail/`, options),

  /**
   * Create a new leave request (accepts JSON or FormData)
   */
  create: (data) => http.post(`${BASE}/create/`, data),

  /**
   * Update an existing leave request (accepts JSON or FormData)
   */
  update: (id, data) => http.patch(`${BASE}/${id}/update/`, data),

  /**
   * Cancel a pending leave request
   */
  cancel: (id) => http.patch(`${BASE}/${id}/cancel/`),

  /**
   * Delete a leave request (standard contract fallback)
   */
  delete: (id) => http.delete(`${BASE}/${id}/`),

  /**
   * Fetch other leave requests of the same employee
   */
  getLeaveHistory: (id, { year, page = 1, pageSize = 10 } = {}) =>
    http.get(`${BASE}/${id}/leave-history/`, {
      params: { year, page, page_size: pageSize },
    }),

  /**
   * Fetch current-year availability for each active leave type
   */
  getLeaveAvailability: (id) => http.get(`${BASE}/${id}/leave-availability/`),

  /**
   * Signatory approval
   */
  approve: (id, comments = 'Approved') => {
    const text = typeof comments === 'string' ? comments.trim() || 'Approved' : 'Approved';
    const payload =
      typeof comments === 'object' && comments !== null
        ? comments
        : { comments: text, comment: text, remarks: text };
    return http.post(`${BASE}/${id}/approve/`, payload);
  },

  /**
   * Signatory rejection
   */
  reject: (id, comments = '') => {
    const text = typeof comments === 'string' ? comments.trim() : '';
    const payload =
      typeof comments === 'object' && comments !== null
        ? comments
        : { comments: text, comment: text, remarks: text };
    return http.post(`${BASE}/${id}/reject/`, payload);
  },

  /**
   * Admin/HR override approve
   */
  overrideApprove: (id, comments = 'Approved') => {
    const text = typeof comments === 'string' ? comments.trim() || 'Approved' : 'Approved';
    const payload =
      typeof comments === 'object' && comments !== null
        ? comments
        : { comments: text, comment: text, remarks: text };
    return http.post(`${BASE}/${id}/override-approve/`, payload);
  },

  /**
   * Admin/HR override reject
   */
  overrideReject: (id, comments = '') => {
    const text = typeof comments === 'string' ? comments.trim() : '';
    const payload =
      typeof comments === 'object' && comments !== null
        ? comments
        : { comments: text, comment: text, remarks: text };
    return http.post(`${BASE}/${id}/override-reject/`, payload);
  },

  /**
   * Bulk approve or reject leave requests
   */
  bulkAction: ({ action, leave_request_ids, comments = '' }) => {
    const payload = {
      action,
      leave_request_ids: leave_request_ids.map(Number),
      ...(comments ? { comments: comments.trim() } : {}),
    };
    return http.post(`${BASE}/bulk-action/`, payload);
  },

  /**
   * Fetch supporting document blob through the authenticated preview endpoint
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
   * Download / Export leave request PDF document
   */
  exportPdf: async (id) => {
    const fullUrl = `${BaseURL}${BASE}/${id}/download_leave_request_pdf/`;
    const response = await authenticatedFetch(fullUrl);
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || error.detail || 'Failed to export leave request to PDF.');
    }
    return {
      blob: await response.blob(),
      filename: getDownloadFilename(response, `leave_request_${id}.pdf`),
    };
  },

  export: (idOrParams) => {
    if (typeof idOrParams === 'number' || (typeof idOrParams === 'string' && !isNaN(Number(idOrParams)))) {
      return leaveManagementApi.exportPdf(idOrParams);
    }
    return leaveManagementApi.downloadLeaveRequestSummary(idOrParams);
  },

  /**
   * Download leave request summary PDF report
   */
  downloadLeaveRequestSummary: async ({
    company_id,
    selected_date,
    start_date,
    end_date,
    leave_status,
    location_ids,
  } = {}) => {
    const resolvedParams = {
      company_id,
      selected_date,
      start_date,
      end_date,
      leave_status,
      location_ids: Array.isArray(location_ids) ? location_ids.join(',') : location_ids,
    };
    const fullUrl = `${BaseURL}${BASE}/download_leave_request_summary/`;
    const response = await authenticatedFetch(`${fullUrl}${serializeParams(resolvedParams)}`);
    return downloadBlobResponse(response, 'leave_request_summary.pdf');
  },

  /**
   * Record History & Model History audit logs
   */
  getHistory: (id = null) =>
    http.get(id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`),
};

export default leaveManagementApi;
