import { erpHttp, normalizeParams, openPdfPreview, serializeParams } from '@/core';
import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import { getDownloadFilename } from '@/utils/downloadBlob';
import { REQUISITION_UTILS_URL } from '../../../requisition-list/utils/requisitionApi';

const REQUISITION_BASE = '/api/requisition-management/requisitions';
const LINE_ITEM_BASE = '/api/requisition-management/line-items';
const UTILS_BASE = '/api/requisition-management/requisition-management-utils';

const fetchExportFile = async (relativeUrl, fallbackError) => {
  const response = await authenticatedFetch(`${ERP_BASE_URL}${relativeUrl}`);
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: fallbackError }));
    throw new Error(error.error || error.detail || fallbackError);
  }
  return {
    blob: await response.blob(),
    filename: getDownloadFilename(response),
  };
};

const getUtils = (params = {}) =>
  erpHttp.get(REQUISITION_UTILS_URL, {
    params: normalizeParams(params),
  });
getUtils._scopeKey = `${erpHttp.baseUrl || ''}${REQUISITION_UTILS_URL}`;

export const detailsApi = {
  pdfPreviewSource: 'requisition',
  getUtils,

  // ─── Signatory quantity adjustments ───────────────────────────────────────
  adjustLineQuantities: (id, { lines, reason }) =>
    erpHttp.post(`${REQUISITION_BASE}/${id}/adjust-line-quantities/`, { lines, reason }),

  getQuantityAdjustments: (id) =>
    erpHttp.get(`${REQUISITION_BASE}/${id}/quantity-adjustments/`),

  // ─── Requisition ──────────────────────────────────────────────────────────
  getRequisition: (id) => erpHttp.get(`${REQUISITION_BASE}/${id}/get-requisition/`),
  getById: (id) => erpHttp.get(`${REQUISITION_BASE}/${id}/get-requisition/`),

  getMaterialIssues: (id) => erpHttp.get(`${REQUISITION_BASE}/${id}/material-issues/`),

  getStockTransfers: (id) => erpHttp.get(`${REQUISITION_BASE}/${id}/stock-transfers/`),

  getPurchaseOrders: (id) => erpHttp.get(`${REQUISITION_BASE}/${id}/purchase-orders/`),

  updateRequisition: (id, data) =>
    erpHttp.patch(`${REQUISITION_BASE}/${id}/update-requisition/`, data),
  update: (id, data) =>
    erpHttp.patch(`${REQUISITION_BASE}/${id}/update-requisition/`, data),

  submitRequisition: (id) => erpHttp.post(`${REQUISITION_BASE}/${id}/submit-requisition/`),
  submit: (id) => erpHttp.post(`${REQUISITION_BASE}/${id}/submit-requisition/`),

  reopenRequisition: (id) => erpHttp.post(`${REQUISITION_BASE}/${id}/reopen-requisition/`),
  reopen: (id) => erpHttp.post(`${REQUISITION_BASE}/${id}/reopen-requisition/`),

  deleteRequisition: (id) => erpHttp.delete(`${REQUISITION_BASE}/${id}/delete-requisition/`),
  delete: (id) => erpHttp.delete(`${REQUISITION_BASE}/${id}/delete-requisition/`),

  refreshBudgetSnapshot: (id) =>
    erpHttp.post(`${REQUISITION_BASE}/${id}/refresh-budget-snapshot/`),

  getHistory: (id) => erpHttp.get(`${REQUISITION_BASE}/${id}/get-history/`),

  exportPdf: (requisitionId) =>
    fetchExportFile(
      `/api/requisition-management/requisitions-export/pdf/?requisition_id=${encodeURIComponent(requisitionId)}`,
      'Failed to export PDF'
    ),

  exportExcel: (requisitionId) =>
    fetchExportFile(
      `/api/requisition-management/requisitions-export/excel/?requisition_id=${encodeURIComponent(requisitionId)}`,
      'Failed to export Excel'
    ),

  // ─── Item Requisition History ─────────────────────────────────────────────
  fetchItemHistorySummary: (params = {}) =>
    erpHttp.get(`${UTILS_BASE}/item-history-summary/`, {
      params: normalizeParams(params),
    }),

  fetchByParams: (params = {}) =>
    erpHttp.get(`${UTILS_BASE}/fetch-by-params/`, {
      params: normalizeParams(params),
    }),

  openItemHistoryPdf: (params = {}) =>
    openPdfPreview({
      path: '/api/requisition-management/item-requisition-history-export/pdf/',
      query: serializeParams(normalizeParams(params)),
    }),

  exportItemHistoryExcel: (params = {}) =>
    erpHttp.blob('/api/requisition-management/item-requisition-history-export/excel/', {
      params: normalizeParams(params),
    }),

  // ─── Line Items ───────────────────────────────────────────────────────────
  getLineItems: async (requisitionId) => {
    const data = await erpHttp.get(`${LINE_ITEM_BASE}/by-requisition/${requisitionId}/`);
    const items = Array.isArray(data) ? data : (data?.line_items ?? data?.results ?? []);
    const total = data?.total_amount ?? null;
    return { items, total };
  },

  createLineItem: (data) => erpHttp.post(`${LINE_ITEM_BASE}/create-line-item/`, data),

  updateLineItem: (id, data) =>
    erpHttp.patch(`${LINE_ITEM_BASE}/${id}/update-line-item/`, data),

  deleteLineItem: (id) => erpHttp.delete(`${LINE_ITEM_BASE}/${id}/delete-line-item/`),

  getLineItemHistory: (lineItemId) =>
    erpHttp.get(`${LINE_ITEM_BASE}/${lineItemId}/get-line-item-history/`),

  addMultipleToToday: (payload) =>
    erpHttp.post(`${LINE_ITEM_BASE}/add-multiple-to-today/`, payload),

  // ─── Lookup / MetadataBuilder Utilities ───────────────────────────────────
  getAvailableItems: (projectWorkId = null) =>
    erpHttp.get(`${LINE_ITEM_BASE}/available-items/`, {
      params: normalizeParams({ project_work: projectWorkId }),
    }),

  getItemTypes: () => erpHttp.get(`${UTILS_BASE}/requisition-item-types/`),

  getManagementUtils: (params = {}) => getUtils(params),

  getBoqHeaders: async (projectWorkId = null, companyId = null) => {
    if (!projectWorkId) return [];
    const data = await erpHttp.get(`${UTILS_BASE}/boq-headers/`, {
      params: normalizeParams({
        project_work_id: projectWorkId,
        company_id: companyId,
      }),
    });
    return Array.isArray(data) ? data : (data?.results ?? []);
  },

  getBoqLineItems: async (boqHeaderId = null, companyId = null) => {
    if (!boqHeaderId) return [];
    const data = await erpHttp.get(`${UTILS_BASE}/boq-header-line-items/`, {
      params: normalizeParams({
        boq_header_id: boqHeaderId,
        company_id: companyId,
      }),
    });
    return Array.isArray(data) ? data : (data?.results ?? []);
  },

  /** Header type lookup for requisition line summary (MetadataBuilder `?static=true`). */
  getLineHeaderTypes: () =>
    erpHttp.get(`${UTILS_BASE}/lines/informations/utils/`, {
      params: { static: 'true' },
    }),

  getItemsByType: async (
    itemType,
    projectCode = null,
    boqHeaderLineItemId = null,
    companyId = null
  ) => {
    const data = await erpHttp.get(`${UTILS_BASE}/items-by-type/`, {
      params: normalizeParams({
        item_type: itemType,
        project_code: projectCode,
        boq_header_line_item: boqHeaderLineItemId,
        company_id: companyId,
      }),
    });
    return Array.isArray(data) ? data : (data?.results ?? []);
  },
};

export default detailsApi;
