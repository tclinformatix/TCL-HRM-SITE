import { createCrudApi, erpHttp, normalizeParams } from '@/core';

export const VENDOR_BILL_BASE_PATH = '/api/procurement/vendor-bill';
export const VENDOR_BILL_LOOKUPS_PATH = `${VENDOR_BILL_BASE_PATH}/lookups`;

const unwrap = (res) => res?.data ?? res;

const normalizeSuppliersLookup = (companyOrParams, search = '') => {
  const params =
    companyOrParams && typeof companyOrParams === 'object'
      ? {
          company_id: companyOrParams.company_id || companyOrParams.company || '',
          search: companyOrParams.search ?? search,
        }
      : {
          company_id: companyOrParams || '',
          search,
        };
  return erpHttp.get(`${VENDOR_BILL_LOOKUPS_PATH}/suppliers/`, {
    params: normalizeParams(params),
  });
};

export const vendorBillApi = createCrudApi(VENDOR_BILL_BASE_PATH, {
  client: erpHttp,
  listPath: '/fetch/',
  detailPath: '/detail/',
  createPath: '/create/',
  updatePath: '/update/',
  historyPath: '/get-history/',
  modelHistoryPath: '/get-model-history/',
  updateMethod: 'put',
  custom: ({ base, http }) => ({
    getUtils: (params = {}) =>
      http.get(`${VENDOR_BILL_LOOKUPS_PATH}/companies/`, {
        params: normalizeParams(params),
      }),

    list: (_companyId, pageSize = 10, page = 1, filters = {}) => {
      const query = {
        status: filters.status,
        match_status: filters.match_status ?? filters.matchStatus,
        supplier: filters.supplier,
        purchase_order: filters.purchase_order ?? filters.purchaseOrder,
        date_from: filters.date_from ?? filters.dateFrom,
        date_to: filters.date_to ?? filters.dateTo,
        search: filters.search,
        page_size: pageSize,
        page,
      };
      return http.get(`${base}/fetch/`, {
        params: normalizeParams(query),
      });
    },

    getById: async (id, params = {}) =>
      unwrap(
        await http.get(`${base}/${id}/detail/`, {
          params: normalizeParams(params),
        })
      ),
    getMatch: async (id) => unwrap(await http.get(`${base}/${id}/match/`)),
    billableGrns: ({ supplier, purchaseOrder, purchase_order } = {}) =>
      http.get(`${base}/billable-grns/`, {
        params: normalizeParams({
          supplier,
          purchase_order: purchaseOrder || purchase_order,
        }),
      }),
    billableLandedGrns: ({ supplier, purchaseOrder, purchase_order } = {}) =>
      http.get(`${base}/billable-landed-grns/`, {
        params: normalizeParams({
          supplier,
          purchase_order: purchaseOrder || purchase_order,
        }),
      }),

    submit: (id) => http.post(`${base}/${id}/submit-approval/`, {}),
    submitApproval: (id) => http.post(`${base}/${id}/submit-approval/`, {}),
    reject: (id, data = {}) => http.post(`${base}/${id}/reject/`, data),
    reverse: (id, data = {}) => http.post(`${base}/${id}/reverse/`, data),
    paymentHold: (id, data = {}) => http.post(`${base}/${id}/payment-hold/`, data),

    lookups: {
      companies: () => http.get(`${VENDOR_BILL_LOOKUPS_PATH}/companies/`),
      suppliers: normalizeSuppliersLookup,
    },

    // Backward-compatible `.bills` namespace preserved for ProcurementActionModals & modal tests
    bills: {
      fetch: ({
        status,
        matchStatus,
        match_status,
        supplier,
        purchaseOrder,
        purchase_order,
        dateFrom,
        date_from,
        dateTo,
        date_to,
        search,
        page,
        pageSize,
        page_size,
      } = {}) =>
        http.get(`${base}/fetch/`, {
          params: normalizeParams({
            status,
            match_status: matchStatus ?? match_status,
            supplier,
            purchase_order: purchaseOrder ?? purchase_order,
            date_from: dateFrom ?? date_from,
            date_to: dateTo ?? date_to,
            search,
            page,
            page_size: pageSize ?? page_size,
          }),
        }),
      detail: (id) => http.get(`${base}/${id}/detail/`),
      create: (data) => http.post(`${base}/create/`, data),
      update: (id, data) => http.put(`${base}/${id}/update/`, data),
      match: (id) => http.get(`${base}/${id}/match/`),
      billableGrns: ({ supplier, purchaseOrder } = {}) =>
        http.get(`${base}/billable-grns/`, {
          params: normalizeParams({ supplier, purchase_order: purchaseOrder }),
        }),
      billableLandedGrns: ({ supplier, purchaseOrder } = {}) =>
        http.get(`${base}/billable-landed-grns/`, {
          params: normalizeParams({ supplier, purchase_order: purchaseOrder }),
        }),
      submitApproval: (id) => http.post(`${base}/${id}/submit-approval/`, {}),
      reject: (id, data = {}) => http.post(`${base}/${id}/reject/`, data),
      reverse: (id, data = {}) => http.post(`${base}/${id}/reverse/`, data),
      paymentHold: (id, data = {}) => http.post(`${base}/${id}/payment-hold/`, data),
      getHistory: (id = null) =>
        http.get(
          id ? `${base}/${id}/get-history/` : `${base}/get-model-history/`
        ),
    },
  }),
});

export default vendorBillApi;
