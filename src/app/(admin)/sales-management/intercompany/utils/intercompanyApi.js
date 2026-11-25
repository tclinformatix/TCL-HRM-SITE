import { erpDelete, erpGet, erpPage, erpPost, erpPut } from '@/utils/erpHttp'

const R = 'intercompany/relations'

export const intercompanyApi = {
  fetch: (query) => erpPage(`${R}/fetch/`, query),
  lookups: (seller, buyer) => erpGet(`${R}/lookups/`, { seller, buyer }),
  detail: (id) => erpGet(`${R}/${id}/detail/`),
  links: (id, query) => erpPage(`${R}/${id}/links/`, query),
  create: (data) => erpPost(`${R}/create/`, data),
  update: (id, data) => erpPut(`${R}/${id}/update/`, data),
  addItemMap: (id, data) => erpPost(`${R}/${id}/item-maps/`, data),
  removeItemMap: (id, mapId) => erpDelete(`${R}/${id}/item-maps/${mapId}/delete/`),
  history: (id) => erpGet(`${R}/${id}/get-history/`),
  modelHistory: () => erpGet(`${R}/get-model-history/`),
}
