import { erpDelete, erpGet, erpPost, erpPut } from '@/utils/erpHttp'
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
