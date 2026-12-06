import { createBulkApi } from '@/components/bulk/bulkUploadApi';
import { createCrudApi } from '@/core';

export const QC_BASE_PATH = '/api/inventory-management/quality-control/qc';
export const QC_UTILS_URL = `${QC_BASE_PATH}/utils/`;
export const QC_BULK_BASE_PATH = `${QC_BASE_PATH}/bulk`;
export const QC_EXPORT_PDF_URL = '/api/inventory-management/quality-control/qc-export/pdf/';

/**
 * Bulk upload + bulk submit client for QC Inspection results (`qc-results`).
 */
export const qcBulkApi = createBulkApi(QC_BULK_BASE_PATH);

export const QC_BULK_SPEC = 'qc-results';

const extractGrnId = (grnIdOrPayload) => {
  if (typeof grnIdOrPayload === 'string' || typeof grnIdOrPayload === 'number') {
    return grnIdOrPayload;
  }
  const inner = grnIdOrPayload?.grn_id;
  if (inner && typeof inner === 'object') {
    return inner.grn_id ?? inner.id ?? '';
  }
  return inner ?? grnIdOrPayload?.id ?? '';
};

export const qcApi = createCrudApi(QC_BASE_PATH, {
  service: 'erp',
  utilsUrl: QC_UTILS_URL,
  custom: ({ base, http: client }) => ({
    pdfPreviewSource: 'qc-inspection',
    getUtils: (paramsOrCompanyId = {}) => {
      const params =
        paramsOrCompanyId && typeof paramsOrCompanyId === 'object'
          ? paramsOrCompanyId
          : paramsOrCompanyId
            ? { company_id: paramsOrCompanyId, static: 'true', grn: 'true' }
            : { static: 'true' };
      return client.get(QC_UTILS_URL, { params });
    },
    create: (grnIdOrPayload) =>
      client.post(`${base}/create-from-grn/`, { grn_id: extractGrnId(grnIdOrPayload) }),
    exportPdf: (pk) =>
      client.get(QC_EXPORT_PDF_URL, {
        params: { qc_id: pk },
        responseType: 'blob',
        rawResponse: true,
      }),
    recordResult: (pk, data) => client.post(`${base}/${pk}/record-result/`, data),
    submit: (pk) => client.post(`${base}/${pk}/submit-approval/`, {}),
    submitApproval: (pk) => client.post(`${base}/${pk}/submit-approval/`, {}),
    reject: (pk, reasonOrPayload) =>
      client.post(
        `${base}/${pk}/reject/`,
        typeof reasonOrPayload === 'string'
          ? { rejection_reason: reasonOrPayload }
          : reasonOrPayload
      ),
    getHistory: (pk) => client.get(`${base}/${pk}/get-qc-history/`),
    getModelHistory: (params) => client.get(`${base}/get-qc-model-history/`, { params }),
    getLineHistory: (linePk) => client.get(`${base}/${linePk}/get-line-history/`),
    getLineModelHistory: (params) => client.get(`${base}/get-line-model-history/`, { params }),
  }),
});

export default qcApi;
