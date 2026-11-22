import { erpDelete, erpGet, erpPage, erpPost, erpPut, erpUrl } from '@/utils/erpHttp'
import { secureTokenManager } from '@/utils/secureTokenManager'

/** One client per sales document viewset; the routes match each viewset's docstring in the ERP. */
export const documentApi = (base) => ({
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

export const deliveryApi = {
  ...documentApi('sales/deliveries'),
  orderLines: (salesOrder) => erpGet('sales/deliveries/order-lines/', { sales_order: salesOrder }),
  fromOrder: (data) => erpPost('sales/deliveries/from-order/', data),
  /** Proof-of-delivery upload (multipart, so not through erpPost). */
  upload: async (id, files, description = '') => {
    const body = new FormData()
    files.forEach((f) => body.append('files', f))
    if (description) body.append('description', description)
    const response = await fetch(erpUrl(`sales/deliveries/${id}/attachments/`), {
      method: 'POST', body, headers: { Authorization: `Bearer ${secureTokenManager.getToken('access_token')}` },
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(data.error || 'Upload failed')
    return data
  },
  download: async (id, attachment, name) => {
    const response = await fetch(erpUrl(`sales/deliveries/${id}/attachments/${attachment}/download/`), {
      headers: { Authorization: `Bearer ${secureTokenManager.getToken('access_token')}` },
    })
    if (!response.ok) throw new Error('Download failed')
    const url = URL.createObjectURL(await response.blob())
    const link = Object.assign(document.createElement('a'), { href: url, download: name })
    link.click()
    URL.revokeObjectURL(url)
  },
}

export const salesInvoiceApi = {
  ...documentApi('sales/invoices'),
  invoiceableDeliveries: (company, customer) => erpGet('sales/invoices/invoiceable-deliveries/', { company, customer }),
  orderLines: (salesOrder) => erpGet('sales/invoices/order-lines/', { sales_order: salesOrder }),
  fromDeliveries: (data) => erpPost('sales/invoices/from-deliveries/', data),
  fromOrder: (data) => erpPost('sales/invoices/from-order/', data),
  servicePeriods: (id, lines) => erpPut(`sales/invoices/${id}/service-periods/`, { lines }),
}

export const collectionsApi = {
  customer: (customer) => erpGet('sales/collections/customer/', { customer }),
  allocate: (data) => erpPost('sales/collections/allocate/', data),
  autoMatch: (customer, apply) => erpPost('sales/collections/auto-match/', { customer, apply }),
  unallocate: (id, reason) => erpPost(`sales/collections/${id}/unallocate/`, { reason }),
  history: (id) => erpGet(`sales/collections/${id}/get-history/`),
  modelHistory: () => erpGet('sales/collections/get-model-history/'),
}

export const certificateApi = {
  ...documentApi('sales/withholding-certificates'),
  post: (id) => erpPost(`sales/withholding-certificates/${id}/post/`, {}),
}

export const salesReturnApi = {
  ...documentApi('sales/returns'),
  returnableLines: (delivery, invoice) => erpGet('sales/returns/returnable-lines/', { delivery, invoice }),
}

export const creditNoteApi = {
  ...documentApi('sales/credit-notes'),
  creditableLines: (invoice) => erpGet('sales/credit-notes/creditable-lines/', { invoice }),
  fromInvoice: (data) => erpPost('sales/credit-notes/from-invoice/', data),
}

export const debitNoteApi = documentApi('sales/debit-notes')

export const writeOffApi = {
  ...documentApi('sales/write-offs'),
  post: (id) => erpPost(`sales/write-offs/${id}/post/`, {}),
}

export const receivablesApi = {
  ageing: (params) => erpGet('sales/receivables/ageing/', params),
  statement: (params) => erpGet('sales/receivables/statement/', params),
  dunning: (params) => erpGet('sales/receivables/dunning/', params),
  dunningHistory: (query) => erpPage('sales/receivables/dunning-history/', query),
  logReminder: (data) => erpPost('sales/receivables/dunning/log/', data),
  letter: (id) => erpGet(`sales/receivables/dunning/${id}/letter/`),
  history: (id) => erpGet(`sales/receivables/dunning/${id}/get-history/`),
  modelHistory: () => erpGet('sales/receivables/get-model-history/'),
}

export const revenueApi = {
  lookups: (company) => erpGet('sales/revenue/lookups/', { company }),
  /** Paginated lines plus the grouped summary and the window's total (kept, unlike erpPage). */
  ledger: async (query) => {
    const data = await erpGet('sales/revenue/ledger/', query)
    const meta = data?.pagination || {}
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
    }
  },
  schedules: (query) => erpPage('sales/revenue/schedules/', query),
  schedule: (id) => erpGet(`sales/revenue/schedules/${id}/`),
  deliveredNotInvoiced: (params) => erpGet('sales/revenue/delivered-not-invoiced/', params),
  runs: (query) => erpPage('sales/revenue/runs/', query),
  run: (id) => erpGet(`sales/revenue/runs/${id}/detail/`),
  preview: (params) => erpGet('sales/revenue/runs/preview/', params),
  postRun: (data) => erpPost('sales/revenue/runs/post/', data),
  reverseRun: (id, reason) => erpPost(`sales/revenue/runs/${id}/reverse/`, { reason }),
  runHistory: (id) => erpGet(`sales/revenue/runs/${id}/get-history/`),
  modelHistory: () => erpGet('sales/revenue/get-model-history/'),
  invoiceMargin: (invoice) => erpGet('sales/revenue/invoice-margin/', { invoice }),
  profitCenters: (params) => erpGet('sales/revenue/profit-centers/', params),
}
