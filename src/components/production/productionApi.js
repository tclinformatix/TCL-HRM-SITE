import { erpDelete, erpGet, erpPage, erpPost, erpPut } from '@/utils/erpHttp'
import { documentApi } from '@/components/sales/salesApi'

/** Clients for the production setup viewsets; routes match each viewset's docstring in the ERP. */
export const workCenterApi = {
  ...documentApi('production/work-centers'),
  addRate: (id, data) => erpPost(`production/work-centers/${id}/rates/`, data),
  updateRate: (id, rateId, data) => erpPut(`production/work-centers/${id}/rates/${rateId}/`, data),
  removeRate: (id, rateId) => erpDelete(`production/work-centers/${id}/rates/${rateId}/delete/`),
}

export const routingApi = documentApi('production/routings')

export const bomApi = {
  ...documentApi('production/bom'),
  items: (company, search) => erpGet('production/bom/items/', { company, search }),
  explode: (id, params) => erpGet(`production/bom/${id}/explode/`, params),
  costRollup: (id, params) => erpGet(`production/bom/${id}/cost-rollup/`, params),
}

export const productionOrderApi = {
  ...documentApi('production/production-orders'),
  fromSalesLine: (data) => erpPost('production/production-orders/from-sales-line/', data),
  availability: (id) => erpGet(`production/production-orders/${id}/availability/`),
}

/** Issues and returns; `post: true` on create posts straight away. */
export const productionIssueApi = documentApi('production/production-issues')

export const operationLogApi = documentApi('production/operation-logs')

export const productionReceiptApi = documentApi('production/production-receipts')

export const productionCostingApi = {
  fetch: (query) => erpPage('production/production-costing/fetch/', query),
  cost: (id) => erpGet(`production/production-costing/${id}/cost/`),
  close: (id) => erpPost(`production/production-costing/${id}/close/`, {}),
  reopen: (id, reason) => erpPost(`production/production-costing/${id}/reopen/`, { reason }),
}
