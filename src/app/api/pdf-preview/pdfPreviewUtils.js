import { ERP_BASE_URL } from '@/components/utils/BaseURL'

/**
 * Two kinds of preview request are supported:
 *
 *  1. `{ source, id }`  — a named document export (purchase order, requisition, voucher).
 *  2. `{ path, query }` — a filter-driven report. `path` must start with one of
 *     ALLOWED_PATH_PREFIXES, so the proxy can only ever be pointed at a known
 *     ERP report endpoint and never at an arbitrary host or internal route.
 */

const SOURCE_PATHS = {
  'purchase-order': (id) => `/api/procurement/reports/purchase-order-export/pdf/?purchase_order_id=${id}`,
  requisition: (id) => `/api/requisition-management/requisitions-export/pdf/?requisition_id=${id}`,
  voucher: (id) => `/api/accounting/journal-entry/${id}/export-journal-entry/`,
  'goods-receipt-note': (id) => `/api/inventory-management/receiving/grn-export/pdf/?grn_id=${id}`,
  'stock-transfer': (id) => `/api/inventory-management/transfer/stock-transfer-export/pdf/?transfer_id=${id}`,
  'material-issue': (id) => `/api/inventory-management/issue/material-issue-export/pdf/?issue_id=${id}`,
  'stock-adjustment': (id) => `/api/inventory-management/adjustment/stock-adjustment-export/pdf/?adjustment_id=${id}`,
  'qc-inspection': (id) => `/api/inventory-management/quality-control/qc-export/pdf/?qc_id=${id}`,
}

export const ALLOWED_PATH_PREFIXES = [
  '/api/inventory-management/reports/',
  '/api/requisition-management/reports/',
  '/api/project-management/reports/',
  '/api/procurement/reports/',
]

export const isAllowedPath = (path) => {
  if (typeof path !== 'string' || !path.startsWith('/')) return false
  // Reject traversal, protocol-relative and absolute URLs before prefix matching.
  if (path.startsWith('//') || path.includes('..') || path.includes('\\')) return false
  return ALLOWED_PATH_PREFIXES.some((prefix) => path.startsWith(prefix))
}

export const getExportUrl = (source, id) => {
  const builder = SOURCE_PATHS[source]
  if (!builder || !id) return null
  return `${ERP_BASE_URL}${builder(encodeURIComponent(id))}`
}

export const getPathExportUrl = (path, query) => {
  if (!isAllowedPath(path)) return null
  const search = String(query || '').replace(/^\?/, '')
  return `${ERP_BASE_URL}${path}${search ? `?${search}` : ''}`
}

/** Single entry point used by both preview routes. */
export const resolveExportUrl = (payload = {}) => {
  const { source, id, path, query } = payload
  if (path) return getPathExportUrl(path, query)
  return getExportUrl(source, id)
}

export const getDownloadFilename = (response) => {
  const contentDisposition = response.headers.get('content-disposition') || ''
  const encodedMatch = contentDisposition.match(/filename\*\s*=\s*UTF-8''([^;]+)/i)
  if (encodedMatch?.[1]) {
    try {
      return decodeURIComponent(encodedMatch[1].trim().replace(/^['"]|['"]$/g, ''))
    } catch {
      return encodedMatch[1].trim().replace(/^['"]|['"]$/g, '')
    }
  }

  const filenameMatch = contentDisposition.match(/filename\s*=\s*(?:"([^"]+)"|([^;]+))/i)
  return (filenameMatch?.[1] || filenameMatch?.[2] || '').trim()
}

export const sanitizeFilename = (filename) => {
  const safeName = String(filename || 'export.pdf')
    .replace(/[\\/:*?"<>|\x00-\x1f]/g, '-')
    .replace(/^\.+/, '')
    .trim()

  return safeName.toLowerCase().endsWith('.pdf') ? safeName : `${safeName || 'export'}.pdf`
}
