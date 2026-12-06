import { createBulkApi } from '@/components/bulk/bulkUploadApi';
import { createCrudApi, erpHttp } from '@/core';

export const GRN_BASE_PATH = '/api/inventory-management/receiving/grn';
export const GRN_UTILS_URL = `${GRN_BASE_PATH}/utils/`;
export const GRN_BULK_BASE_PATH = `${GRN_BASE_PATH}/bulk`;
export const GRN_EXPORT_PDF_URL = '/api/inventory-management/receiving/grn-export/pdf/';

/**
 * Bulk upload + bulk submit client for goods receipts (`grn-po` & `grn-requisition`).
 */
export const grnBulkApi = createBulkApi(GRN_BULK_BASE_PATH);

export const GRN_BULK_SPECS = {
  purchaseOrder: 'grn-po',
  requisition: 'grn-requisition',
};

const lookup = (path, paramsOrCompany = {}, search = '', page = 1) => {
  const baseParams =
    paramsOrCompany && typeof paramsOrCompany === 'object'
      ? { ...paramsOrCompany }
      : { company_id: paramsOrCompany };
  if (search && !baseParams.search) baseParams.search = search;
  if (!baseParams.page) baseParams.page = page || 1;
  return erpHttp.get(`${GRN_BASE_PATH}/lookups/${path}/`, { params: baseParams });
};

export const grnApi = createCrudApi(GRN_BASE_PATH, {
  service: 'erp',
  utilsUrl: GRN_UTILS_URL,
  updateMethod: 'patch',
  custom: ({ base, http: client }) => ({
    pdfPreviewSource: 'goods-receipt-note',
    lookups: {
      purchaseOrders: (params, search, page) => lookup('purchase-orders', params, search, page),
      suppliers: (params, search, page) => lookup('suppliers', params, search, page),
      requisitions: (params, search, page) => lookup('requisitions', params, search, page),
    },
    getUtils: (paramsOrCompanyId = {}, poId = '', { requisitionId = '', warehouseId = '' } = {}) => {
      const params =
        paramsOrCompanyId && typeof paramsOrCompanyId === 'object'
          ? paramsOrCompanyId
          : {
              ...(paramsOrCompanyId ? { company_id: paramsOrCompanyId } : {}),
              ...(poId ? { po_id: poId, purchase_orders: 'true', po_lines: 'true' } : {}),
              ...(requisitionId
                ? { requisition_id: requisitionId, requisition_general_lines: 'true' }
                : {}),
              ...(warehouseId ? { warehouse_id: warehouseId } : {}),
              ...(!poId && !requisitionId ? { warehouse: 'true', currency: 'true' } : {}),
            };
      return client.get(GRN_UTILS_URL, { params });
    },
    exportPdf: async (pk) => {
      const response = await client.get(GRN_EXPORT_PDF_URL, {
        params: { grn_id: pk },
        responseType: 'blob',
        rawResponse: true,
      });
      return response;
    },
    getTransportRate: (companyId, currencyId, receiveDate) =>
      client.get(`${base}/transport-rate/`, {
        params: {
          company_id: companyId,
          currency_id: currencyId,
          ...(receiveDate ? { receive_date: receiveDate } : {}),
        },
      }),
    createFromRequisition: (data) => client.post(`${base}/create-from-requisition/`, data),
    getMaterialIssues: (pk) => client.get(`${base}/${pk}/material-issues/`),
    updateLineItem: (grnPk, linePk, data) =>
      client.patch(
        linePk ? `${base}/${grnPk}/lines/${linePk}/update/` : `${base}/${grnPk}/update/`,
        data
      ),
    deleteLineItem: (grnPk, linePk) => client.delete(`${base}/${grnPk}/lines/${linePk}/delete/`),
    submit: (pk) => client.post(`${base}/${pk}/submit-approval/`, {}),
    submitApproval: (pk) => client.post(`${base}/${pk}/submit-approval/`, {}),
    reject: (pk, reasonOrPayload) =>
      client.post(
        `${base}/${pk}/reject/`,
        typeof reasonOrPayload === 'string'
          ? { rejection_reason: reasonOrPayload }
          : reasonOrPayload
      ),
    reverse: (pk, reasonOrPayload) =>
      client.post(
        `${base}/${pk}/reverse/`,
        typeof reasonOrPayload === 'string'
          ? { reversal_reason: reasonOrPayload }
          : reasonOrPayload
      ),
    getHistory: (pk) => client.get(`${base}/${pk}/get-grn-history/`),
    getModelHistory: (params) => client.get(`${base}/get-grn-model-history/`, { params }),
    getLineHistory: (linePk) => client.get(`${base}/${linePk}/get-line-history/`),
    getLineModelHistory: (params) => client.get(`${base}/get-line-model-history/`, { params }),
  }),
});

export default grnApi;
