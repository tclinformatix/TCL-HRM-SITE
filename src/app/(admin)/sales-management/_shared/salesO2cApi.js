import { createCrudApi, downloadBlob, erpHttp, normalizeParams } from '@/core';

export const ERP_SALES_UTILS_URL =
  '/api/accounting/accounting-utils/journal-entries/utils/';

export const QUOTATIONS_BASE_PATH = '/api/sales/quotations';
export const SALES_ORDERS_BASE_PATH = '/api/sales/sales-orders';
export const DELIVERIES_BASE_PATH = '/api/sales/deliveries';
export const SALES_INVOICES_BASE_PATH = '/api/sales/invoices';
export const SALES_RETURNS_BASE_PATH = '/api/sales/returns';
export const CREDIT_NOTES_BASE_PATH = '/api/sales/credit-notes';
export const DEBIT_NOTES_BASE_PATH = '/api/sales/debit-notes';
export const WRITE_OFFS_BASE_PATH = '/api/sales/write-offs';
export const INTERCOMPANY_BASE_PATH = '/api/intercompany/relations';
export const COLLECTIONS_BASE_PATH = '/api/sales/collections';
export const CERTIFICATES_BASE_PATH = '/api/sales/withholding-certificates';
export const RECEIVABLES_BASE_PATH = '/api/sales/receivables';
export const REVENUE_BASE_PATH = '/api/sales/revenue';

const unwrap = (res) => res?.data ?? res;

function buildSalesDocCrudApi(basePath, extraCustom) {
  return createCrudApi(basePath, {
    client: erpHttp,
    companyParamKey: 'company',
    utilsUrl: ERP_SALES_UTILS_URL,
    listPath: '/fetch/',
    detailPath: '/detail/',
    createPath: '/create/',
    updatePath: '/update/',
    deletePath: '/delete/',
    historyPath: '/get-history/',
    modelHistoryPath: '/get-model-history/',
    updateMethod: 'put',
    custom: ({ base, http }) => ({
      getById: async (id, params = {}) =>
        unwrap(
          await http.get(`${base}/${id}/detail/`, {
            params: normalizeParams(params),
          })
        ),
      getLookups: (company) =>
        http.get(`${base}/lookups/`, { params: normalizeParams({ company }) }),
      submit: (id) => http.post(`${base}/${id}/submit-approval/`, {}),
      submitApproval: (id) => http.post(`${base}/${id}/submit-approval/`, {}),
      postAction: (id, path, body = {}) =>
        http.post(`${base}/${id}/${path}/`, body),
      getSubResource: (id, path, params = {}) =>
        http.get(`${base}/${id}/${path}/`, {
          params: normalizeParams(params),
        }),
      ...(typeof extraCustom === 'function' ? extraCustom({ base, http }) : {}),
    }),
  });
}

export const quotationCrudApi = buildSalesDocCrudApi(QUOTATIONS_BASE_PATH);

export const salesOrderCrudApi = buildSalesDocCrudApi(
  SALES_ORDERS_BASE_PATH,
  ({ base, http }) => ({
    fromQuotation: (data) => http.post(`${base}/from-quotation/`, data),
  })
);

export const deliveryCrudApi = buildSalesDocCrudApi(
  DELIVERIES_BASE_PATH,
  ({ base, http }) => ({
    getOrderLines: (salesOrder) =>
      http.get(`${base}/order-lines/`, {
        params: normalizeParams({ sales_order: salesOrder }),
      }),
    fromOrder: (data) => http.post(`${base}/from-order/`, data),
    uploadAttachment: (id, files, description = '') => {
      const formData = new FormData();
      (files || []).forEach((file) => formData.append('files', file));
      if (description) formData.append('description', description);
      return http.post(`${base}/${id}/attachments/`, formData);
    },
    downloadAttachment: async (id, attachmentId, filename = 'attachment') => {
      const blob = await http.blob(
        `${base}/${id}/attachments/${attachmentId}/download/`
      );
      downloadBlob(blob, filename);
    },
  })
);

export const salesInvoiceCrudApi = buildSalesDocCrudApi(
  SALES_INVOICES_BASE_PATH,
  ({ base, http }) => ({
    invoiceableDeliveries: (company, customer) =>
      http.get(`${base}/invoiceable-deliveries/`, {
        params: normalizeParams({ company, customer }),
      }),
    orderLines: (salesOrder) =>
      http.get(`${base}/order-lines/`, {
        params: normalizeParams({ sales_order: salesOrder }),
      }),
    fromDeliveries: (data) => http.post(`${base}/from-deliveries/`, data),
    fromOrder: (data) => http.post(`${base}/from-order/`, data),
    servicePeriods: (id, lines) =>
      http.put(`${base}/${id}/service-periods/`, { lines }),
  })
);

export const salesReturnCrudApi = buildSalesDocCrudApi(
  SALES_RETURNS_BASE_PATH,
  ({ base, http }) => ({
    returnableLines: (delivery, invoice) =>
      http.get(`${base}/returnable-lines/`, {
        params: normalizeParams({ delivery, invoice }),
      }),
  })
);

export const creditNoteCrudApi = buildSalesDocCrudApi(
  CREDIT_NOTES_BASE_PATH,
  ({ base, http }) => ({
    creditableLines: (invoice) =>
      http.get(`${base}/creditable-lines/`, {
        params: normalizeParams({ invoice }),
      }),
    fromInvoice: (data) => http.post(`${base}/from-invoice/`, data),
  })
);

export const debitNoteCrudApi = buildSalesDocCrudApi(DEBIT_NOTES_BASE_PATH);

export const writeOffCrudApi = buildSalesDocCrudApi(
  WRITE_OFFS_BASE_PATH,
  ({ base, http }) => ({
    postWriteOff: (id) => http.post(`${base}/${id}/post/`, {}),
  })
);

export const withholdingCertificateCrudApi = buildSalesDocCrudApi(
  CERTIFICATES_BASE_PATH,
  ({ base, http }) => ({
    postCertificate: (id) => http.post(`${base}/${id}/post/`, {}),
  })
);

export const intercompanyCrudApi = buildSalesDocCrudApi(
  INTERCOMPANY_BASE_PATH,
  ({ base, http }) => ({
    getLookups: (seller, buyer) =>
      http.get(`${base}/lookups/`, {
        params: normalizeParams({ seller, buyer }),
      }),
    getLinks: (id, params = {}) =>
      http.get(`${base}/${id}/links/`, { params: normalizeParams(params) }),
    addItemMap: (id, data) => http.post(`${base}/${id}/item-maps/`, data),
    removeItemMap: (id, mapId) =>
      http.delete(`${base}/${id}/item-maps/${mapId}/delete/`),
  })
);

export const collectionsO2cApi = {
  basePath: COLLECTIONS_BASE_PATH,
  getCustomerState: (customer) =>
    erpHttp.get(`${COLLECTIONS_BASE_PATH}/customer/`, {
      params: normalizeParams({ customer }),
    }),
  allocate: (data) => erpHttp.post(`${COLLECTIONS_BASE_PATH}/allocate/`, data),
  autoMatch: (customer, apply) =>
    erpHttp.post(`${COLLECTIONS_BASE_PATH}/auto-match/`, { customer, apply }),
  unallocate: (id, reason) =>
    erpHttp.post(`${COLLECTIONS_BASE_PATH}/${id}/unallocate/`, { reason }),
  getHistory: (id) => erpHttp.get(`${COLLECTIONS_BASE_PATH}/${id}/get-history/`),
  getModelHistory: () =>
    erpHttp.get(`${COLLECTIONS_BASE_PATH}/get-model-history/`),
  getUtils: (params = {}) =>
    erpHttp.get(ERP_SALES_UTILS_URL, { params: normalizeParams(params) }),
};

export const receivablesO2cApi = {
  basePath: RECEIVABLES_BASE_PATH,
  getAgeing: (params = {}) =>
    erpHttp.get(`${RECEIVABLES_BASE_PATH}/ageing/`, {
      params: normalizeParams(params),
    }),
  getStatement: (params = {}) =>
    erpHttp.get(`${RECEIVABLES_BASE_PATH}/statement/`, {
      params: normalizeParams(params),
    }),
  getDunning: (params = {}) =>
    erpHttp.get(`${RECEIVABLES_BASE_PATH}/dunning/`, {
      params: normalizeParams(params),
    }),
  getDunningHistory: (params = {}) =>
    erpHttp.get(`${RECEIVABLES_BASE_PATH}/dunning-history/`, {
      params: normalizeParams(params),
    }),
  logReminder: (data) =>
    erpHttp.post(`${RECEIVABLES_BASE_PATH}/dunning/log/`, data),
  getLetter: (id) =>
    erpHttp.get(`${RECEIVABLES_BASE_PATH}/dunning/${id}/letter/`),
  getHistory: (id) =>
    erpHttp.get(`${RECEIVABLES_BASE_PATH}/dunning/${id}/get-history/`),
  getModelHistory: () =>
    erpHttp.get(`${RECEIVABLES_BASE_PATH}/get-model-history/`),
  getUtils: (params = {}) =>
    erpHttp.get(ERP_SALES_UTILS_URL, { params: normalizeParams(params) }),
};

export const revenueO2cApi = {
  basePath: REVENUE_BASE_PATH,
  getLookups: (company) =>
    erpHttp.get(`${REVENUE_BASE_PATH}/lookups/`, {
      params: normalizeParams({ company }),
    }),
  getLedger: async (params = {}) => {
    const data = await erpHttp.get(`${REVENUE_BASE_PATH}/ledger/`, {
      params: normalizeParams(params),
    });
    const meta = data?.pagination || {};
    return {
      results: data?.results || [],
      current_page: meta.current_page ?? 1,
      total_pages: meta.total_pages ?? 1,
      count: meta.total_count ?? 0,
      next: meta.next_page ?? null,
      previous: meta.previous_page ?? null,
      summary: data?.summary || [],
      total: data?.total ?? 0,
      group_by: data?.group_by,
    };
  },
  getSchedules: (params = {}) =>
    erpHttp.get(`${REVENUE_BASE_PATH}/schedules/`, {
      params: normalizeParams(params),
    }),
  getSchedule: (id) => erpHttp.get(`${REVENUE_BASE_PATH}/schedules/${id}/`),
  getDeliveredNotInvoiced: (params = {}) =>
    erpHttp.get(`${REVENUE_BASE_PATH}/delivered-not-invoiced/`, {
      params: normalizeParams(params),
    }),
  getRuns: (params = {}) =>
    erpHttp.get(`${REVENUE_BASE_PATH}/runs/`, {
      params: normalizeParams(params),
    }),
  getRun: (id) => erpHttp.get(`${REVENUE_BASE_PATH}/runs/${id}/detail/`),
  previewRun: (params = {}) =>
    erpHttp.get(`${REVENUE_BASE_PATH}/runs/preview/`, {
      params: normalizeParams(params),
    }),
  postRun: (data) => erpHttp.post(`${REVENUE_BASE_PATH}/runs/post/`, data),
  reverseRun: (id, reason) =>
    erpHttp.post(`${REVENUE_BASE_PATH}/runs/${id}/reverse/`, { reason }),
  getHistory: (id) => erpHttp.get(`${REVENUE_BASE_PATH}/runs/${id}/get-history/`),
  getModelHistory: () =>
    erpHttp.get(`${REVENUE_BASE_PATH}/get-model-history/`),
  getInvoiceMargin: (invoice) =>
    erpHttp.get(`${REVENUE_BASE_PATH}/invoice-margin/`, {
      params: normalizeParams({ invoice }),
    }),
  getProfitCenters: (params = {}) =>
    erpHttp.get(`${REVENUE_BASE_PATH}/profit-centers/`, {
      params: normalizeParams(params),
    }),
  getUtils: (params = {}) =>
    erpHttp.get(ERP_SALES_UTILS_URL, { params: normalizeParams(params) }),
};

export const priceResolveO2cApi = {
  getItems: (company, search = '') =>
    erpHttp.get('/api/sales/price-lists/items/', {
      params: normalizeParams({ company, search }),
    }),
  resolve: (params = {}) =>
    erpHttp.get('/api/sales/price-lists/resolve/', {
      params: normalizeParams(params),
    }),
};

export const customerDetailsLookupApi = {
  getDetail: (customerId) =>
    erpHttp.get(`/api/customer-management/customers/${customerId}/detail/`),
};
