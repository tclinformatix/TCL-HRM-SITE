import { createCrudApi, erpHttp, normalizeParams } from '@/core';

export const RFQ_BASE_PATH = '/api/procurement/rfq/rfqs';
export const RFQ_UTILS_PATH = '/api/procurement/utils/rfq/utils/';
export const RFQ_LINE_ITEMS_BASE_PATH = '/api/procurement/rfq/rfq-line-items';

export async function fetchAllRfqSuppliers(companyId) {
  if (!companyId) return [];
  const all = [];
  let page = 1;
  while (page <= 50) {
    const res = await rfqApi.getUtils({
      suppliers: 'true',
      company_id: companyId,
      suppliers_page: page,
    });
    const block = res?.suppliers;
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

export const rfqApi = createCrudApi(RFQ_BASE_PATH, {
  client: erpHttp,
  listPath: '/fetch/',
  detailPath: '/detail/',
  utilsUrl: RFQ_UTILS_PATH,
  createPath: '/raise-from-requisition/',
  updatePath: '/update/',
  historyPath: '/get-rfq-history/',
  modelHistoryPath: '/get-rfq-model-history/',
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
      return http.get(RFQ_UTILS_PATH, {
        params: normalizeParams(query),
      });
    },
    getCapableVendors: ({ companyId, raisedForPoId, poId, rfqId } = {}) =>
      http.get('/api/procurement/utils/rfq/capable-vendors/', {
        params: normalizeParams({
          company_id: companyId,
          raised_for_po_id: raisedForPoId,
          po_id: poId,
          rfq_id: rfqId,
        }),
      }),
    getById: async (id, params = {}) => {
      const res = await http.get(`${base}/${id}/detail/`, {
        params: normalizeParams(params),
      });
      return res?.data || res;
    },
    getDetails: (id) => http.get(`${base}/${id}/detail/`),
    list: (companyId, pageSize = 10, page = 1, filters = {}) => {
      const mapped = {};
      Object.entries(filters || {}).forEach(([key, value]) => {
        if (value === undefined || value === null || value === '') return;
        let queryKey = key;
        if (key === 'dateFrom') queryKey = 'date_from';
        else if (key === 'dateTo') queryKey = 'date_to';
        else if (key === 'raisedRequisitionForPo') {
          queryKey = 'raised_requisition_for_po';
        }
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
    raiseFromRequisition: (data) =>
      http.post(`${base}/raise-from-requisition/`, data),
    raiseFromPo: (data) => http.post(`${base}/raise-from-po/`, data),
    publish: (id) => http.post(`${base}/${id}/publish/`),
    cancel: (id) => http.post(`${base}/${id}/cancel/`),
    getStatusHistory: (id) => http.get(`${base}/${id}/status-history/`),
    updateLineItem: (lineItemId, data) =>
      http.patch(`${RFQ_LINE_ITEMS_BASE_PATH}/${lineItemId}/update/`, data),
    deleteLineItem: (lineItemId) =>
      http.delete(`${RFQ_LINE_ITEMS_BASE_PATH}/${lineItemId}/delete/`),
    getLineItemHistory: (lineItemId) =>
      http.get(
        `${RFQ_LINE_ITEMS_BASE_PATH}/${lineItemId}/get-rfq-line-item-history/`
      ),
    getLineItemModelHistory: () =>
      http.get(`${RFQ_LINE_ITEMS_BASE_PATH}/get-rfq-line-item-model-history/`),
  }),
});

export default rfqApi;
