import { createCrudApi, erpHttp, normalizeParams } from '@/core';

export const PO_BASE_PATH = '/api/procurement/purchase-order/purchase-orders';
export const PO_UTILS_PATH = '/api/procurement/utils/po/utils/';
export const PO_REQUISITION_LIST_UTILS_PATH =
  '/api/procurement/utils/po-requisition-list/utils/';
export const PO_LINE_ITEMS_BASE_PATH =
  '/api/procurement/purchase-order/line-items';
export const PO_PDF_EXPORT_PATH =
  '/api/procurement/reports/purchase-order-export/pdf/';
export const PO_EXCEL_EXPORT_PATH =
  '/api/procurement/reports/purchase-order-export/excel/';

export function normalizePoDetail(raw) {
  const data = raw?.data || raw;
  if (!data || typeof data !== 'object') return data;
  const statusVal = String(data.status || '').toUpperCase();
  return {
    ...data,
    can_edit:
      data.can_edit !== undefined
        ? Boolean(data.can_edit)
        : statusVal === 'DRAFT' || statusVal === 'REJECTED',
  };
}

export async function fetchAllPoUtilsBlock(companyId, flagKey, extraParams = {}) {
  if (!companyId || !flagKey) return [];
  const all = [];
  let page = 1;
  while (page <= 50) {
    const res = await erpHttp.get(PO_UTILS_PATH, {
      params: normalizeParams({
        company_id: companyId,
        [flagKey]: 'true',
        [`${flagKey}_page`]: page,
        ...extraParams,
      }),
    });
    const block = res?.[flagKey];
    if (Array.isArray(block)) {
      all.push(...block);
      break;
    }
    const results = Array.isArray(block?.results) ? block.results : [];
    all.push(...results);
    if (!block?.next || results.length === 0) break;
    page += 1;
  }
  return all;
}

export const purchaseOrderApi = createCrudApi(PO_BASE_PATH, {
  client: erpHttp,
  listPath: '/fetch/',
  detailPath: '/detail/',
  utilsUrl: PO_UTILS_PATH,
  createPath: '/create/',
  updatePath: '/update/',
  historyPath: '/get-po-history/',
  modelHistoryPath: '/get-po-model-history/',
  updateMethod: 'patch',
  custom: ({ base, http }) => ({
    pdfPreviewSource: 'purchase-order',

    getUtils: (params = {}) => {
      const query = { ...(params || {}) };
      if (query.companyId && !query.company_id) {
        query.company_id = query.companyId;
        delete query.companyId;
      }
      if (query.poCreationType && !query.po_creation_type) {
        query.po_creation_type = query.poCreationType;
        delete query.poCreationType;
      }
      if (query.raisedForPoId && !query.raised_for_po_id) {
        query.raised_for_po_id = query.raisedForPoId;
        delete query.raisedForPoId;
      }
      const reqPk =
        query.requisitionPk ||
        query.requisition_pk ||
        query.requisitionId ||
        query.requisition_id;
      if (reqPk && !query.requisition_pk) {
        query.requisition_pk = reqPk;
      }
      delete query.requisitionPk;
      delete query.requisitionId;
      delete query.requisition_id;

      if (
        query.po_creation_type &&
        (query.requisition_pk || query.raised_for_po_id) &&
        query.requisition_lines === undefined
      ) {
        query.requisition_lines = 'true';
      }

      if (!Object.keys(query).length) {
        query.static = 'true';
      }

      return http.get(PO_UTILS_PATH, {
        params: normalizeParams(query),
      });
    },

    getRequisitionList: (params = {}) => {
      const query = {
        company_id: params.companyId || params.company_id,
        search: params.search,
        po_creation_type: params.poCreationType || params.po_creation_type,
      };
      return http.get(PO_REQUISITION_LIST_UTILS_PATH, {
        params: normalizeParams(query),
      });
    },

    list: (companyId, pageSize = 10, page = 1, filters = {}) => {
      const mapped = {};
      Object.entries(filters || {}).forEach(([key, value]) => {
        if (value === undefined || value === null || value === '') return;
        let queryKey = key;
        if (key === 'dateFrom') queryKey = 'date_from';
        else if (key === 'dateTo') queryKey = 'date_to';
        else if (key === 'raisedForPo') queryKey = 'raised_for_po';
        mapped[queryKey] = value;
      });
      return http.get(`${base}/fetch/`, {
        params: normalizeParams({
          company_id: companyId,
          page_size: pageSize,
          page,
          ...mapped,
        }),
      });
    },

    getById: async (id, params = {}) => {
      const res = await http.get(`${base}/${id}/detail/`, {
        params: normalizeParams(params),
      });
      return normalizePoDetail(res);
    },

    getDetails: (id) => http.get(`${base}/${id}/detail/`),
    getMaterialIssues: (id) => http.get(`${base}/${id}/material-issues/`),
    getStockTransfers: (id) => http.get(`${base}/${id}/stock-transfers/`),
    submit: (id) => http.post(`${base}/${id}/submit/`),
    resubmit: (id) => http.post(`${base}/${id}/submit/`),
    cancel: (id) => http.post(`${base}/${id}/cancel/`),
    assignSupplier: (id, data) =>
      http.post(`${base}/${id}/assign-supplier/`, data),
    addShopBill: (id, data) => http.post(`${base}/${id}/shop-bills/add/`, data),
    updateShopBill: (id, shopBillId, data) =>
      http.patch(`${base}/${id}/shop-bills/${shopBillId}/update/`, data),
    deleteShopBill: (id, shopBillId) =>
      http.delete(`${base}/${id}/shop-bills/${shopBillId}/delete/`),
    getEmployeeSettlement: (id) =>
      http.get(`${base}/${id}/employee-settlement/`),
    quickCreateLocalShop: (data) =>
      http.post('/api/vendor-management/vendors/quick-create-local-shop/', data),
    getBudgetComparison: (id) => http.get(`${base}/${id}/budget-comparison/`),
    getItemPriceHistory: (params = {}) =>
      http.get('/api/procurement/utils/item/price-history/', {
        params: normalizeParams({
          item_id: params.itemId || params.item_id,
          exclude_po_id: params.excludePoId || params.exclude_po_id,
          limit: params.limit,
        }),
      }),
    getAccountingSummary: (id) =>
      http.get(`${base}/${id}/accounting-summary/`),
    getPoHistory: (id) => http.get(`${base}/${id}/get-po-history/`),
    getPoModelHistory: () => http.get(`${base}/get-po-model-history/`),
    getStatusHistory: (id) => http.get(`${base}/${id}/status-history/`),
    exportPdf: async (id) => {
      const blob = await http.blob(PO_PDF_EXPORT_PATH, {
        params: { purchase_order_id: id },
      });
      return {
        blob,
        filename: `Purchase-Order-${id}.pdf`,
      };
    },
    exportExcel: (id) =>
      http.blob(PO_EXCEL_EXPORT_PATH, {
        params: { purchase_order_id: id },
      }),

    // Line items CRUD
    fetchLineItems: (purchaseOrderId) =>
      http.get(`${PO_LINE_ITEMS_BASE_PATH}/fetch/`, {
        params: normalizeParams({ purchase_order: purchaseOrderId }),
      }),
    createLineItem: (data) =>
      http.post(`${PO_LINE_ITEMS_BASE_PATH}/create/`, data),
    bulkCreateLineItems: (data) =>
      http.post(`${PO_LINE_ITEMS_BASE_PATH}/bulk-create/`, data),
    updateLineItem: (id, data) =>
      http.patch(`${PO_LINE_ITEMS_BASE_PATH}/${id}/update/`, data),
    deleteLineItem: (id) =>
      http.delete(`${PO_LINE_ITEMS_BASE_PATH}/${id}/delete/`),
    getLineItemHistory: (id) =>
      http.get(`${PO_LINE_ITEMS_BASE_PATH}/${id}/get-po-line-item-history/`),
    getLineItemModelHistory: () =>
      http.get(`${PO_LINE_ITEMS_BASE_PATH}/get-po-line-item-model-history/`),
  }),
});

export default purchaseOrderApi;
