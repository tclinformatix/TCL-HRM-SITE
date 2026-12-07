import { createCrudApi, erpHttp, normalizeParams } from '@/core';

export const VENDOR_ADJUSTMENT_BASE_PATH = '/api/procurement/vendor-adjustment';
export const VENDOR_ADJUSTMENT_LOOKUPS_PATH = `${VENDOR_ADJUSTMENT_BASE_PATH}/lookups`;

export const ADJUSTMENT_STATUSES = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'POSTED', label: 'Posted' },
  { value: 'REVERSED', label: 'Reversed' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export const ADJUSTMENT_STATUS_COLORS = {
  DRAFT: 'secondary',
  SUBMITTED: 'warning',
  APPROVED: 'info',
  POSTED: 'success',
  REVERSED: 'dark',
  REJECTED: 'danger',
  CANCELLED: 'secondary',
};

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
  return erpHttp.get(`${VENDOR_ADJUSTMENT_LOOKUPS_PATH}/suppliers/`, {
    params: normalizeParams(params),
  });
};

export const vendorAdjustmentApi = createCrudApi(VENDOR_ADJUSTMENT_BASE_PATH, {
  client: erpHttp,
  listPath: '/fetch/',
  detailPath: '/detail/',
  createPath: '/create/',
  updatePath: '/update/',
  historyPath: '/get-history/',
  updateMethod: 'post',
  custom: ({ base, http }) => ({
    getUtils: (params = {}) =>
      http.get(`${VENDOR_ADJUSTMENT_LOOKUPS_PATH}/companies/`, {
        params: normalizeParams(params),
      }),

    list: (companyId, pageSize = 20, page = 1, filters = {}) => {
      const query = {
        company: companyId || filters.company,
        supplier: filters.supplier,
        status: filters.status,
        bill: filters.bill,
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

    getById: (id, params = {}) =>
      http.get(`${base}/${id}/detail/`, {
        params: normalizeParams(params),
      }),
    suggest: (billId) =>
      http.get(`${base}/suggest/`, {
        params: normalizeParams({ bill: billId }),
      }),

    submit: (id) => http.post(`${base}/${id}/submit/`, {}),
    approve: (id) => http.post(`${base}/${id}/approve/`, {}),
    reject: (id, reasonOrPayload) =>
      http.post(`${base}/${id}/reject/`, {
        rejection_reason:
          typeof reasonOrPayload === 'string'
            ? reasonOrPayload
            : reasonOrPayload?.rejection_reason ?? reasonOrPayload?.reason ?? '',
      }),
    cancel: (id, reasonOrPayload) =>
      http.post(`${base}/${id}/cancel/`, {
        reason:
          typeof reasonOrPayload === 'string'
            ? reasonOrPayload
            : reasonOrPayload?.reason ?? '',
      }),
    post: (id) => http.post(`${base}/${id}/post/`, {}),
    reverse: (id, { reversal_date, reason } = {}) =>
      http.post(`${base}/${id}/reverse/`, { reversal_date, reason }),

    lookups: {
      companies: () => http.get(`${VENDOR_ADJUSTMENT_LOOKUPS_PATH}/companies/`),
      suppliers: normalizeSuppliersLookup,
      openBills: (supplier, excludeAdjustment) =>
        http.get(`${VENDOR_ADJUSTMENT_LOOKUPS_PATH}/open-bills/`, {
          params: normalizeParams({
            supplier,
            exclude_adjustment: excludeAdjustment,
          }),
        }),
      openCredits: (supplier, excludeAdjustment) =>
        http.get(`${VENDOR_ADJUSTMENT_LOOKUPS_PATH}/open-credits/`, {
          params: normalizeParams({
            supplier,
            exclude_adjustment: excludeAdjustment,
          }),
        }),
    },

    // Backward-compatible `.adjustments` namespace
    adjustments: {
      fetch: ({
        company,
        supplier,
        status,
        bill,
        dateFrom,
        date_from,
        dateTo,
        date_to,
        page,
        pageSize,
        page_size,
      } = {}) =>
        http.get(`${base}/fetch/`, {
          params: normalizeParams({
            company,
            supplier,
            status,
            bill,
            date_from: dateFrom ?? date_from,
            date_to: dateTo ?? date_to,
            page,
            page_size: pageSize ?? page_size,
          }),
        }),
      detail: (id) => http.get(`${base}/${id}/detail/`),
      create: (data) => http.post(`${base}/create/`, data),
      update: (id, data) => http.post(`${base}/${id}/update/`, data),
      submit: (id) => http.post(`${base}/${id}/submit/`, {}),
      approve: (id) => http.post(`${base}/${id}/approve/`, {}),
      reject: (id, reason) =>
        http.post(`${base}/${id}/reject/`, { rejection_reason: reason }),
      cancel: (id, reason) =>
        http.post(`${base}/${id}/cancel/`, { reason }),
      post: (id) => http.post(`${base}/${id}/post/`, {}),
      reverse: (id, { reversal_date, reason } = {}) =>
        http.post(`${base}/${id}/reverse/`, { reversal_date, reason }),
      suggest: (billId) =>
        http.get(`${base}/suggest/`, {
          params: normalizeParams({ bill: billId }),
        }),
      getHistory: (id) => http.get(`${base}/${id}/get-history/`),
    },
  }),
});

export default vendorAdjustmentApi;
