import { createCrudApi } from '@/core';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import BaseURL from '@/components/utils/BaseURL';
import { getDownloadFilename, downloadBlobResponse } from '@/utils/downloadBlob';
import { MY_LEAVE_REQUESTS_CONFIG } from '../config/module.config';

/**
 * Standardized REST API client for My Leave Requests module.
 * Built on createCrudApi + httpClient.
 */
export const myLeaveRequestApi = createCrudApi(MY_LEAVE_REQUESTS_CONFIG.apiBasePath, {
  listPath: '/fetch/',
  detailPath: '/detail/',
  includeDelete: false,
  defaultPageSize: 20,
  custom: ({ base, http, normalizeParams }) => {
    const exportPdf = async (id) => {
      const fullUrl = `${BaseURL}${base}/${id}/export/`;
      const response = await authenticatedFetch(fullUrl);
      return downloadBlobResponse(response, `leave_request_${id}.pdf`);
    };

    return {
      create: (data, options) =>
        options ? http.post(`${base}/create/`, data, options) : http.post(`${base}/create/`, data),

      update: (id, data, options) =>
        options
          ? http.patch(`${base}/${id}/update/`, data, options)
          : http.patch(`${base}/${id}/update/`, data),

      cancel: (id, options) =>
        options
          ? http.patch(`${base}/${id}/cancel/`, {}, options)
          : http.patch(`${base}/${id}/cancel/`),

      getLeavePolicyBreakdown: (params = {}) => {
        const resolved = normalizeParams(params);
        const policyId = resolved.leave_policy_id || resolved.leave_policy;
        if (policyId) {
          resolved.leave_policy_id = policyId;
          resolved.leave_policy = policyId;
        }
        return http.get(`${base}/leave-policy-breakdown/`, { params: resolved });
      },

      getLeaveRequestPreview: (params = {}) =>
        http.get(`${base}/leave-request-preview/`, { params: normalizeParams(params) }),

      getLeaveBalance: (params = {}) =>
        http.get(`${base}/leave-balance/`, { params: normalizeParams(params) }),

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

      export: (id) => exportPdf(id),
    };
  },
});

export default myLeaveRequestApi;
