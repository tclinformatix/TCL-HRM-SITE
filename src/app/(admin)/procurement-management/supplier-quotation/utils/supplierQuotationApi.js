import { createCrudApi, erpHttp, normalizeParams } from '@/core';

export const SUPPLIER_QUOTATION_BASE_PATH =
  '/api/procurement/rfq/supplier-quotations';
export const SUPPLIER_QUOTATION_UTILS_PATH =
  '/api/procurement/utils/supplier-quotation/utils/';
export const SUPPLIER_QUOTATION_LINE_ITEMS_PATH =
  '/api/procurement/rfq/supplier-quotation-line-items';
export const SUPPLIER_QUOTATION_LINE_ITEM_UTILS_PATH =
  '/api/procurement/utils/supplier-quotation-line-item/utils/';

export function normalizeSqDetail(raw) {
  const data = raw?.data || raw;
  if (!data || typeof data !== 'object') return data;
  const statusVal = data.status ?? data.quotation_status;
  return {
    ...data,
    status: statusVal,
    // Backend serializer get_can_cancel checks quotation_status == CANCELLED; correct defensively
    can_cancel: statusVal !== 'CANCELLED',
  };
}

export const supplierQuotationApi = createCrudApi(SUPPLIER_QUOTATION_BASE_PATH, {
  client: erpHttp,
  listPath: '/fetch/',
  detailPath: '/detail/',
  utilsUrl: SUPPLIER_QUOTATION_UTILS_PATH,
  updatePath: '/update/',
  historyPath: '/get-supplier-quotation-history/',
  modelHistoryPath: '/get-supplier-quotation-model-history/',
  updateMethod: 'patch',
  custom: ({ base, http }) => ({
    getUtils: (params = {}) => {
      const query = { ...(params || {}) };
      if (query.companyId && !query.company_id) {
        query.company_id = query.companyId;
        delete query.companyId;
      }
      if (!Object.keys(query).length) {
        query.static = 'true';
      }
      return http.get(SUPPLIER_QUOTATION_UTILS_PATH, {
        params: normalizeParams(query),
      });
    },
    getLineItemUtils: (params = {}) => {
      const query = { ...(params || {}) };
      if (query.companyId && !query.company_id) {
        query.company_id = query.companyId;
        delete query.companyId;
      }
      if (query.rfqId && !query.rfq_id) {
        query.rfq_id = query.rfqId;
        delete query.rfqId;
      }
      if (query.supplierQuotationId && !query.supplier_quotation_id) {
        query.supplier_quotation_id = query.supplierQuotationId;
        delete query.supplierQuotationId;
      }
      if (
        query.rfq_id &&
        query.supplier_quotation_id &&
        query.rfq_lines === undefined
      ) {
        query.rfq_lines = 'true';
      }
      return http.get(SUPPLIER_QUOTATION_LINE_ITEM_UTILS_PATH, {
        params: normalizeParams(query),
      });
    },
    getById: async (id, params = {}) => {
      const res = await http.get(`${base}/${id}/detail/`, {
        params: normalizeParams(params),
      });
      return normalizeSqDetail(res);
    },
    getDetails: async (id) => {
      const res = await http.get(`${base}/${id}/detail/`);
      return res;
    },
    list: (companyId, pageSize = 10, page = 1, filters = {}) => {
      const mapped = {};
      Object.entries(filters || {}).forEach(([key, value]) => {
        if (value === undefined || value === null || value === '') return;
        let queryKey = key;
        if (key === 'dateFrom') queryKey = 'date_from';
        else if (key === 'dateTo') queryKey = 'date_to';
        else if (key === 'companyId') queryKey = 'company_id';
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
    submit: (id) => http.post(`${base}/${id}/submit/`),
    resubmit: (id) => http.post(`${base}/${id}/submit/`),
    cancel: (id) => http.post(`${base}/${id}/cancel/`),
    markViewed: (id) => http.post(`${base}/${id}/mark-viewed/`),
    createLineItem: (data) =>
      http.post(`${SUPPLIER_QUOTATION_LINE_ITEMS_PATH}/create/`, data),
    updateLineItem: (id, data) =>
      http.patch(`${SUPPLIER_QUOTATION_LINE_ITEMS_PATH}/${id}/update/`, data),
    deleteLineItem: (id) =>
      http.delete(`${SUPPLIER_QUOTATION_LINE_ITEMS_PATH}/${id}/delete/`),
    getLineItemHistory: (id) =>
      http.get(
        `${SUPPLIER_QUOTATION_LINE_ITEMS_PATH}/${id}/get-supplier-quotation-line-item-history/`
      ),
    getLineItemModelHistory: () =>
      http.get(
        `${SUPPLIER_QUOTATION_LINE_ITEMS_PATH}/get-supplier-quotation-line-item-model-history/`
      ),
  }),
});

export default supplierQuotationApi;
