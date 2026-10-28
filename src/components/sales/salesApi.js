import { erpDelete, erpGet, erpPage, erpPost, erpPut } from '@/utils/erpHttp'

/** One client per sales document viewset; the routes match each viewset's docstring in the ERP. */
const documentApi = (base) => ({
  fetch: (query) => erpPage(`${base}/fetch/`, query),
  lookups: (company) => erpGet(`${base}/lookups/`, { company }),
  detail: (id) => erpGet(`${base}/${id}/detail/`),
  create: (data) => erpPost(`${base}/create/`, data),
  update: (id, data) => erpPut(`${base}/${id}/update/`, data),
  remove: (id) => erpDelete(`${base}/${id}/delete/`),
  submit: (id) => erpPost(`${base}/${id}/submit-approval/`, {}),
  history: (id) => erpGet(`${base}/${id}/get-history/`),
  modelHistory: () => erpGet(`${base}/get-model-history/`),
  action: (id, path, body = {}) => erpPost(`${base}/${id}/${path}/`, body),
  get: (id, path, params) => erpGet(`${base}/${id}/${path}/`, params),
})

export const priceListApi = {
  ...documentApi('sales/price-lists'),
  items: (company, search) => erpGet('sales/price-lists/items/', { company, search }),
  resolve: (params) => erpGet('sales/price-lists/resolve/', params),
}

export const quotationApi = documentApi('sales/quotations')

export const salesOrderApi = {
  ...documentApi('sales/sales-orders'),
  fromQuotation: (data) => erpPost('sales/sales-orders/from-quotation/', data),
}
