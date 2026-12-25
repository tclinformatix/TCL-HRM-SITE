import { createCrudApi } from '@/core';

export const STOCK_TRANSFER_BASE_PATH = '/api/inventory-management/transfer/stock-transfer';
export const STOCK_TRANSFER_UTILS_URL = `${STOCK_TRANSFER_BASE_PATH}/utils/`;
export const STOCK_TRANSFER_EXPORT_PDF_URL =
  '/api/inventory-management/transfer/stock-transfer-export/pdf/';

export const stockTransferApi = createCrudApi(STOCK_TRANSFER_BASE_PATH, {
  service: 'erp',
  utilsUrl: STOCK_TRANSFER_UTILS_URL,
  updateMethod: 'patch',
  custom: ({ base, http: client }) => ({
    pdfPreviewSource: 'stock-transfer',
    getUtils: (paramsOrCompanyId = {}, warehouseId = '', itemId = '', opts = {}) => {
      const params =
        paramsOrCompanyId && typeof paramsOrCompanyId === 'object'
          ? paramsOrCompanyId
          : {
              ...(paramsOrCompanyId
                ? { company_id: paramsOrCompanyId, static: 'true', warehouses: 'true', uom: 'true' }
                : { static: 'true' }),
              ...(warehouseId
                ? { warehouse_id: warehouseId, items: 'true', bin_location: 'true' }
                : {}),
              ...(itemId ? { item_id: itemId, batch: 'true' } : {}),
              ...(opts?.destinationWarehouseId
                ? {
                    destination_warehouse_id: opts.destinationWarehouseId,
                    requisitions: 'true',
                  }
                : {}),
              ...(opts?.requisitionId
                ? { requisition_id: opts.requisitionId, requisition_lines: 'true' }
                : {}),
            };
      return client.get(STOCK_TRANSFER_UTILS_URL, { params });
    },
    exportPdf: (pk) =>
      client.get(STOCK_TRANSFER_EXPORT_PDF_URL, {
        params: { transfer_id: pk },
        responseType: 'blob',
        rawResponse: true,
      }),
    createFromRequisition: (data) => client.post(`${base}/create-from-requisition/`, data),
    byRequisition: (requisitionId) =>
      client.get(`${base}/by-requisition/`, { params: { requisition_id: requisitionId } }),
    getLines: (id, paramsOrSize = {}, page = 1, search = '') => {
      const params =
        paramsOrSize && typeof paramsOrSize === 'object'
          ? paramsOrSize
          : {
              page_size: paramsOrSize,
              page,
              ...(search ? { search } : {}),
            };
      return client.get(`${base}/${id}/fetch-lines/`, { params });
    },
    updateHeader: (id, data) => client.patch(`${base}/${id}/update/`, data),
    deleteTransfer: (id) => client.delete(`${base}/${id}/delete/`),
    addLine: (id, data) => client.post(`${base}/${id}/lines/add/`, data),
    updateLine: (id, lineId, data) => client.patch(`${base}/${id}/lines/${lineId}/update/`, data),
    deleteLine: (id, lineId) => client.delete(`${base}/${id}/lines/${lineId}/delete/`),
    submit: (id) => client.post(`${base}/${id}/submit-approval/`, {}),
    submitApproval: (id) => client.post(`${base}/${id}/submit-approval/`, {}),
    reject: (id, reasonOrPayload) =>
      client.post(
        `${base}/${id}/reject/`,
        typeof reasonOrPayload === 'string'
          ? { rejection_reason: reasonOrPayload }
          : reasonOrPayload
      ),
    reverse: (id, reasonOrPayload) =>
      client.post(
        `${base}/${id}/reverse/`,
        typeof reasonOrPayload === 'string'
          ? { reversal_reason: reasonOrPayload }
          : reasonOrPayload
      ),
    getHistory: (id) => client.get(`${base}/${id}/get-history/`),
    getModelHistory: (params) => client.get(`${base}/get-model-history/`, { params }),
    getLineHistory: (linePk) => client.get(`${base}/${linePk}/get-line-history/`),
    getLineModelHistory: (params) => client.get(`${base}/get-line-model-history/`, { params }),
  }),
});

export default stockTransferApi;
