import { createBulkApi } from '@/components/bulk/bulkUploadApi'
import { erpDelete, erpGet, erpPage, erpPost, erpPut } from '@/utils/erpHttp'

const CM = 'customer-management'

export const customerApi = {
  customers: {
    fetch: (query) => erpPage(`${CM}/customers/fetch/`, query),
    dropdown: (company, params = {}) => erpGet(`${CM}/customers/dropdown/`, { company, ...params }),
    lookups: (company) => erpGet(`${CM}/customers/lookups/`, { company }),
    detail: (id) => erpGet(`${CM}/customers/${id}/detail/`),
    create: (data) => erpPost(`${CM}/customers/create/`, data),
    update: (id, data) => erpPut(`${CM}/customers/${id}/update/`, data),
    remove: (id) => erpDelete(`${CM}/customers/${id}/delete/`),
    creditHold: (id, hold, reason) => erpPost(`${CM}/customers/${id}/credit-hold/`, { hold, reason }),
    credit: (id) => erpGet(`${CM}/customers/${id}/credit/`),
    overview: (id) => erpGet(`${CM}/customers/${id}/overview/`),
    history: (id) => erpGet(`${CM}/customers/${id}/get-history/`),
    modelHistory: () => erpGet(`${CM}/customers/get-model-history/`),
  },
  groups: {
    fetch: (query) => erpPage(`${CM}/customer-groups/fetch/`, query),
    dropdown: (company) => erpGet(`${CM}/customer-groups/dropdown/`, { company }),
    create: (data) => erpPost(`${CM}/customer-groups/create/`, data),
    update: (id, data) => erpPut(`${CM}/customer-groups/${id}/update/`, data),
    remove: (id) => erpDelete(`${CM}/customer-groups/${id}/delete/`),
    modelHistory: () => erpGet(`${CM}/customer-groups/get-model-history/`),
  },
  terms: {
    fetch: (query) => erpPage(`${CM}/payment-terms/fetch/`, query),
    dropdown: (company) => erpGet(`${CM}/payment-terms/dropdown/`, { company }),
    create: (data) => erpPost(`${CM}/payment-terms/create/`, data),
    update: (id, data) => erpPut(`${CM}/payment-terms/${id}/update/`, data),
    remove: (id) => erpDelete(`${CM}/payment-terms/${id}/delete/`),
    schedule: (id, date, amount) => erpGet(`${CM}/payment-terms/${id}/schedule/`, { date, amount }),
    modelHistory: () => erpGet(`${CM}/payment-terms/get-model-history/`),
  },
}

/** Bulk upload client — `customers/bulk` is registered before `customers` in customer_management/urls.py. */
export const customerBulkApi = createBulkApi('/api/customer-management/customers/bulk')
