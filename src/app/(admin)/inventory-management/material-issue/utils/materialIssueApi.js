import { createBulkApi } from '@/components/bulk/bulkUploadApi';
import { createCrudApi, erpHttp } from '@/core';

export const MATERIAL_ISSUE_BASE_PATH = '/api/inventory-management/issue/material-issue';
export const MATERIAL_ISSUE_UTILS_URL = `${MATERIAL_ISSUE_BASE_PATH}/utils/`;
export const MATERIAL_ISSUE_BULK_BASE_PATH = `${MATERIAL_ISSUE_BASE_PATH}/bulk`;
export const MATERIAL_ISSUE_EXPORT_PDF_URL =
  '/api/inventory-management/issue/material-issue-export/pdf/';

/**
 * Bulk upload + bulk submit client for Material Issues (`freeform`, `requisition`, `grn`).
 */
export const materialIssueBulkApi = createBulkApi(MATERIAL_ISSUE_BULK_BASE_PATH);

export const MATERIAL_ISSUE_BULK_SPECS = {
  freeform: 'material-issue-freeform',
  requisition: 'material-issue-requisition',
  grn: 'material-issue-grn',
};

const lookup = (path, paramsOrCompany = {}, search = '', page = 1) => {
  const baseParams =
    paramsOrCompany && typeof paramsOrCompany === 'object'
      ? { ...paramsOrCompany }
      : paramsOrCompany
        ? { company_id: paramsOrCompany }
        : {};
  if (search && !baseParams.search) baseParams.search = search;
  if (!baseParams.page) baseParams.page = page || 1;
  return erpHttp.get(`${MATERIAL_ISSUE_BASE_PATH}/lookups/${path}/`, { params: baseParams });
};

export const materialIssueApi = createCrudApi(MATERIAL_ISSUE_BASE_PATH, {
  service: 'erp',
  utilsUrl: MATERIAL_ISSUE_UTILS_URL,
  updateMethod: 'patch',
  custom: ({ base, http: client }) => ({
    pdfPreviewSource: 'material-issue',
    lookups: {
      companies: (paramsOrSearch, maybePage) => {
        if (paramsOrSearch && typeof paramsOrSearch === 'object') {
          return lookup('companies', paramsOrSearch);
        }
        return lookup('companies', {}, paramsOrSearch || '', maybePage || 1);
      },
      projects: (params, search, page) => lookup('projects', params, search, page),
      warehouses: (params, search, page) => lookup('warehouses', params, search, page),
      costCenters: (params, search, page) => lookup('cost-centers', params, search, page),
      requisitions: (params, search, page) => lookup('requisitions', params, search, page),
      purchaseOrders: (params, search, page) => lookup('purchase-orders', params, search, page),
      grns: (params, search, page) => lookup('grns', params, search, page),
      items: (params, search, page) => lookup('items', params, search, page),
      bins: (params, search, page) => lookup('bins', params, search, page),
      batches: (params, search, page) => lookup('batches', params, search, page),
    },
    getUtils: (
      paramsOrCompanyId = {},
      projectCode = '',
      requisitionId = '',
      warehouseId = '',
      itemId = ''
    ) => {
      const params =
        paramsOrCompanyId && typeof paramsOrCompanyId === 'object'
          ? paramsOrCompanyId
          : {
              ...(paramsOrCompanyId ? { company_id: paramsOrCompanyId } : {}),
              ...(projectCode ? { project_code: projectCode } : {}),
              ...(requisitionId
                ? { requisition_id: requisitionId, requisition_lines: 'true' }
                : {}),
              ...(warehouseId ? { warehouse_id: warehouseId, bin_locations: 'true' } : {}),
              ...(itemId ? { item_id: itemId, batch: 'true' } : {}),
              uom: 'true',
              static: 'true',
            };
      return client.get(MATERIAL_ISSUE_UTILS_URL, { params });
    },
    exportPdf: (pk) =>
      client.get(MATERIAL_ISSUE_EXPORT_PDF_URL, {
        params: { issue_id: pk },
        responseType: 'blob',
        rawResponse: true,
      }),
    fetchLines: (id, paramsOrSize = {}, page = 1, search = '') => {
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
    createFromRequisition: (data) => client.post(`${base}/create-from-requisition/`, data),
    issuableGrnLines: (grnId) =>
      client.get(`${base}/issuable-grn-lines/`, { params: { grn: grnId } }),
    createFromGrn: (data) => client.post(`${base}/create-from-grn/`, data),
    updateHeader: (id, data) => client.patch(`${base}/${id}/update/`, data),
    deleteIssue: (id) => client.delete(`${base}/${id}/delete/`),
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

export default materialIssueApi;
