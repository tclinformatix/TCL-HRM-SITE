import { createCrudApi } from '@/core';
import { serializeParams } from '@/utils/httpClient';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import BaseURL from '@/components/utils/BaseURL';
import { getDownloadFilename, downloadBlobResponse } from '@/utils/downloadBlob';
import { EMPLOYEE_LEAVE_MANAGEMENT_CONFIG } from '../config/module.config';

export const leaveManagementApi = createCrudApi(EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.apiBasePath, {
  listPath: '/fetch/',
  detailPath: '/detail/',
  includeDelete: false,
  defaultPageSize: 20,
  transformListParams: (resolvedParams) => {
    if (resolvedParams.location_id && !resolvedParams.location_ids) {
      const next = { ...resolvedParams, location_ids: resolvedParams.location_id };
      delete next.location_id;
      return next;
    }
    return resolvedParams;
  },
  custom: ({ base, http, normalizeParams }) => {
    const exportPdf = async (id) => {
      const fullUrl = `${BaseURL}${base}/${id}/download_leave_request_pdf/`;
      const response = await authenticatedFetch(fullUrl);
      return downloadBlobResponse(response, `leave_request_${id}.pdf`);
    };

    const downloadLeaveRequestSummary = async ({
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
      const fullUrl = `${BaseURL}${base}/download_leave_request_summary/`;
      const response = await authenticatedFetch(`${fullUrl}${serializeParams(resolvedParams)}`);
      return downloadBlobResponse(response, 'leave_request_summary.pdf');
    };

    return {
      getEligibleLeavePolicies: (params = {}) =>
        http.get(`${base}/eligible-leave-policies/`, { params: normalizeParams(params) }),

      getLeavePolicyBreakdown: (params = {}) =>
        http.get(`${base}/leave-policy-breakdown/`, { params: normalizeParams(params) }),

      getLeaveRequestPreview: (params = {}) =>
        http.get(`${base}/leave-request-preview/`, { params: normalizeParams(params) }),

      cancel: (id) => http.patch(`${base}/${id}/cancel/`),

      getLeaveHistory: (id, { year, page = 1, pageSize = 10 } = {}) =>
        http.get(`${base}/${id}/leave-history/`, {
          params: { year, page, page_size: pageSize },
        }),

      getLeaveAvailability: (id) => http.get(`${base}/${id}/leave-availability/`),

      approve: (id, comments = 'Approved') => {
        const text = typeof comments === 'string' ? comments.trim() || 'Approved' : 'Approved';
        const payload =
          typeof comments === 'object' && comments !== null ? comments : { comments: text };
        return http.post(`${base}/${id}/approve/`, payload);
      },

      reject: (id, comments = '') => {
        const text = typeof comments === 'string' ? comments.trim() : '';
        const payload =
          typeof comments === 'object' && comments !== null ? comments : { comments: text };
        return http.post(`${base}/${id}/reject/`, payload);
      },

      overrideApprove: (id, comments = 'Approved') => {
        const text = typeof comments === 'string' ? comments.trim() || 'Approved' : 'Approved';
        const payload =
          typeof comments === 'object' && comments !== null ? comments : { comments: text };
        return http.post(`${base}/${id}/override-approve/`, payload);
      },

      overrideReject: (id, comments = '') => {
        const text = typeof comments === 'string' ? comments.trim() : '';
        const payload =
          typeof comments === 'object' && comments !== null ? comments : { comments: text };
        return http.post(`${base}/${id}/override-reject/`, payload);
      },

      bulkAction: ({ action, leave_request_ids, comments = '' }) => {
        const payload = {
          action,
          leave_request_ids: leave_request_ids.map(Number),
          ...(comments ? { comments: comments.trim() } : {}),
        };
        return http.post(`${base}/bulk-action/`, payload);
      },

      getDocumentBlob: async (id, documentId, fallbackName = 'document') => {
        const fullUrl = `${BaseURL}${base}/${id}/documents/${documentId}/preview/`;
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

      exportPdf,

      export: (idOrParams) => {
        if (
          typeof idOrParams === 'number' ||
          (typeof idOrParams === 'string' && !isNaN(Number(idOrParams)))
        ) {
          return exportPdf(idOrParams);
        }
        return downloadLeaveRequestSummary(idOrParams);
      },

      downloadLeaveRequestSummary,
    };
  },
});

export default leaveManagementApi;
