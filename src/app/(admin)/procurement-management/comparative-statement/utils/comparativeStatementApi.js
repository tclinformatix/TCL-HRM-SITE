import { createCrudApi, erpHttp, normalizeParams } from '@/core';

export const COMPARATIVE_STATEMENT_BASE_PATH = '/api/procurement/rfq/comparisons';
export const COMPARATIVE_STATEMENT_UTILS_PATH =
  '/api/procurement/utils/comparision-cs/utils/';
export const COMPARATIVE_STATEMENT_EXPORT_PATH =
  '/api/procurement/reports/comparative-statement-export/pdf/';

export function normalizeCsDetail(raw) {
  const data = raw?.data || raw;
  if (!data || typeof data !== 'object') return data;
  const statusVal = data.status ?? data.comparison_status;
  return {
    ...data,
    status: statusVal,
    can_submit:
      data.can_submit !== undefined ? Boolean(data.can_submit) : statusVal === 'DRAFT',
    can_re_draft:
      data.can_re_draft !== undefined
        ? Boolean(data.can_re_draft)
        : statusVal === 'REJECTED',
    can_cancel:
      data.can_cancel !== undefined
        ? Boolean(data.can_cancel)
        : statusVal === 'DRAFT' || statusVal === 'PENDING_APPROVAL',
  };
}

export async function fetchCsQuotationsForRfq(companyId, rfqId) {
  if (!companyId || !rfqId) return [];
  const all = [];
  let page = 1;
  while (page <= 50) {
    const res = await comparativeStatementApi.getUtils({
      supplier_quotations: 'true',
      company_id: companyId,
      rfq_id: rfqId,
      supplier_quotations_page: page,
    });
    const block = res?.supplier_quotations;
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

export const comparativeStatementApi = createCrudApi(
  COMPARATIVE_STATEMENT_BASE_PATH,
  {
    client: erpHttp,
    listPath: '/fetch/',
    detailPath: '/detail/',
    utilsUrl: COMPARATIVE_STATEMENT_UTILS_PATH,
    createPath: '/create/',
    historyPath: '/get-comparision-history/',
    modelHistoryPath: '/get-comparision-model-history/',
    custom: ({ base, http }) => ({
      getUtils: (params = {}) => {
        const query = { ...(params || {}) };
        if (query.companyId && !query.company_id) {
          query.company_id = query.companyId;
          delete query.companyId;
        }
        if (query.rfqId && !query.rfq_id) {
          query.rfq_id = query.rfqId;
          delete query.rfqId;
        }
        if (!Object.keys(query).length) {
          query.static = 'true';
        }
        return http.get(COMPARATIVE_STATEMENT_UTILS_PATH, {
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
      create: (data) => http.post(`${base}/create/`, data),
      getById: async (id, params = {}) => {
        const res = await http.get(`${base}/${id}/detail/`, {
          params: normalizeParams(params),
        });
        return normalizeCsDetail(res);
      },
      getDetails: (id) => http.get(`${base}/${id}/detail/`),
      awardAllToSupplier: (id, data) =>
        http.post(`${base}/${id}/award-all-to-supplier/`, data),
      awardLine: (id, data) => http.post(`${base}/${id}/award-line/`, data),
      submit: (id) => http.post(`${base}/${id}/submit/`),
      resubmit: (id) => http.post(`${base}/${id}/submit/`),
      reDraft: (id) => http.post(`${base}/${id}/re-draft/`),
      cancel: (id) => http.post(`${base}/${id}/cancel/`),
      getHistory: (id) => http.get(`${base}/${id}/get-comparision-history/`),
      getModelHistory: () =>
        http.get(`${base}/get-comparision-model-history/`),
      exportPdf: (id) =>
        http.blob(COMPARATIVE_STATEMENT_EXPORT_PATH, {
          params: { comparison_id: id },
        }),
    }),
  }
);

export default comparativeStatementApi;
