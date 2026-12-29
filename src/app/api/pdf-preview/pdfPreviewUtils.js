// BaseURL is the default export, ERP_BASE_URL a named one. Importing BaseURL
// as a named export yields undefined, which silently sends every HRM path to
// the ERP host — the failure is a 404 from the wrong service, not an error here.
import BaseURL, { ERP_BASE_URL } from '@/components/utils/BaseURL'

/**
 * Two kinds of preview request are supported:
 *
 *  1. `{ source, id }`  — a named document export (purchase order, requisition, voucher).
 *  2. `{ path, query }` — a filter-driven report. `path` must start with one of
 *     ALLOWED_PATH_PREFIXES, so the proxy can only ever be pointed at a known
 *     report endpoint and never at an arbitrary host or internal route.
 *
 * `report_engine` now lives in both services, so a path also decides *which*
 * service to proxy to — see PATH_PREFIX_HOSTS. A prefix with no host entry
 * falls back to ERP, which is where every prefix lived before HRM had reports.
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
  // Sales and production documents (X-07), each gated by its feature's `export` action.
  'sales-quotation': (id) => `/api/sales/quotations/${id}/pdf/`,
  'sales-order': (id) => `/api/sales/sales-orders/${id}/pdf/`,
  'sales-proforma': (id) => `/api/sales/sales-orders/${id}/proforma-pdf/`,
  'sales-challan': (id) => `/api/sales/deliveries/${id}/pdf/`,
  'sales-mushak': (id) => `/api/sales/invoices/${id}/pdf/`,
  'sales-credit-note': (id) => `/api/sales/credit-notes/${id}/pdf/`,
  'sales-dunning-letter': (id) => `/api/sales/receivables/dunning/${id}/letter-pdf/`,
  'production-order': (id) => `/api/production/production-orders/${id}/pdf/`,
}

/** HRM-hosted report prefixes, mapped to the HRM base URL. */
const HRM_PATH_PREFIXES = [
  '/api/service_payroll/loan/reports/',
  '/api/service_payroll/salary-advances/reports/',
  // Payroll's own report hub. Without this entry every payroll PDF preview is
  // refused with a 400 by the proxy before it ever reaches HRM.
  '/api/service_payroll/payroll/reports/',
  // The Payroll Records menu serves the same reports, limited to the reader's locations.
  '/api/service_payroll/payroll-records/reports/',
  // Single-record application documents, rendered by report_engine's
  // document renderer rather than by a section report.
  '/api/service_payroll/application-templates/',
  // The four workforce report hubs. Every one of these prefixes contains report
  // routes and nothing else, so the proxy stays pointed at report endpoints.
  // Without an entry here a PDF preview is refused with a 400 before it ever
  // reaches HRM — which is silent from the reader's side, because the Excel
  // download beside it works and the button looks identical.
  '/api/service_attendance/reports/',
  '/api/service_leave_management/reports/',
  '/api/employee/reports/',
  '/api/dashboard/reports/',
]

export const ALLOWED_PATH_PREFIXES = [
  '/api/inventory-management/reports/',
  '/api/requisition-management/reports/',
  // Daily site requisition exports (top sheet + line items) predate the reports hub.
  '/api/requisition-management/daily-site-requisition-top-sheet-export/',
  '/api/requisition-management/daily-site-requisition-export/',
  '/api/project-management/reports/',
  '/api/procurement/reports/',
  '/api/sales/reports/',
  '/api/production/reports/',
  // The accounting reports hub. No PATH_PREFIX_HOSTS entry is needed — accounting
  // lives on the ERP service, which is the fallback.
  '/api/accounting/reports/',
  ...HRM_PATH_PREFIXES,
]

/**
 * HRM single-record documents carry the record id in the *middle* of the path, so
 * a prefix cannot express them: `/api/service_payroll/loan/` as a prefix would
 * open the proxy to every loan endpoint. These patterns name the exact routes
 * instead.
 *
 * Bank advice needs two of them, and neither is reachable by prefix. The letter
 * hangs off `payroll/bank-advice/<id>/`, and its templates live under
 * `payroll/bank-advice-templates/` rather than the `application-templates/` prefix
 * above — so without these entries every advice PDF and every advice template
 * preview is refused by the proxy with a 400 before it reaches HRM.
 */
const HRM_PATH_PATTERNS = [
  /^\/api\/service_payroll\/loan\/\d+\/application\/pdf\/$/,
  /^\/api\/service_payroll\/loan\/employee\/\d+\/application\/pdf\/$/,
  /^\/api\/service_payroll\/salary-advances\/\d+\/application\/pdf\/$/,
  /^\/api\/service_payroll\/salary-advances\/employee\/\d+\/application\/pdf\/$/,
  /^\/api\/service_payroll\/payroll\/bank-advice\/\d+\/pdf\/$/,
  /^\/api\/service_payroll\/payroll\/bank-advice-templates\/\d+\/preview\/pdf\/$/,
  // The employee's own three documents. Exact routes rather than
  // prefixes: `/api/employee/employees/` as a prefix would open the proxy to
  // every employee endpoint, and `/api/service_payroll/payroll-runs/` to every
  // payroll run. All of these resolve their subject from `request.user` and
  // take no employee parameter, so they can only ever produce the caller's own.
  /^\/api\/employee\/employees\/download-attendance-report\/$/,
  /^\/api\/service_payroll\/payroll-runs\/export-my-payroll-doc\/$/,
  /^\/api\/service_payroll\/payroll-records\/mine\/reports\/payroll-history\/pdf\/$/,
  // Exports that used to download directly. Each names its route exactly: their
  // prefixes also hold every ordinary endpoint of the module.
  /^\/api\/service_attendance\/attendance-records\/employee-(daily|weekly|monthly|custom-range)-pdf\/$/,
  /^\/api\/service_attendance\/attendance-records\/company-(daily|custom-range|monthly-summary|monthly-calendar)-pdf\/$/,
  /^\/api\/employee\/employee\/employee-(daily|weekly|monthly|custom-range)-pdf\/$/,
  /^\/api\/employee\/employee\/(export-report|export-payroll-doc)\/$/,
  /^\/api\/service_leave_management\/leave-management\/\d+\/download_leave_request_pdf\/$/,
  /^\/api\/service_leave_management\/leave-management\/download_leave_request_summary\/$/,
  /^\/api\/service_leave_management\/employee-leave-request\/\d+\/export\/$/,
  /^\/api\/mess-fooding\/mess-fooding-header\/export-(summary-)?pdf\/$/,
  /^\/api\/service_payroll\/payroll-runs\/export-(payroll|main-report|location-reports|pay-period-summary|payroll-batch-doc)\/$/,
  /^\/api\/service_payroll\/payroll-runs\/(get-tax-report-by-location|compare-payroll-runs)\/$/,
  /^\/api\/service_payroll\/tax\/export-(fiscal-year-summary|employee-tax-details)\/$/,
  /^\/api\/service_payroll\/tax\/\d+\/export-payroll-run-summary\/$/,
  /^\/api\/service_payroll\/(my-)?payroll-payment-collection\/\d+\/application\/pdf\/$/,
]

/**
 * ERP single routes that no prefix can express safely. Exact, for the
 * same reason as the HRM patterns: `/api/sales/receivables/` as a prefix would open
 * the proxy to every receivables endpoint.
 */
const ERP_PATH_PATTERNS = [
  /^\/api\/sales\/receivables\/statement\/pdf\/$/,
  /^\/api\/accounting\/reconciliation\/[\w-]+\/export-statement\/$/,
  /^\/api\/accounting\/report\/movement\/export-accounting-movement\/$/,
  /^\/api\/requisition-management\/item-requisition-history-export\/pdf\/$/,
  /^\/api\/accounting\/account\/export\/pdf\/$/,
]

/**
 * The route portion, without any query string or fragment.
 *
 * The allowlist decides *which endpoint* the proxy may point at; the query is
 * data. Some path builders — `bankAdviceApi.pdfPath(id, templateId)` — return the
 * two already joined, and matching those against an anchored pattern would refuse
 * a route that is otherwise permitted.
 */
const routeOf = (path) => String(path).split(/[?#]/)[0]

const PATH_PREFIX_HOSTS = Object.fromEntries(
  HRM_PATH_PREFIXES.map((prefix) => [prefix, BaseURL]),
)

const hostForPath = (path) => {
  const route = routeOf(path)
  if (HRM_PATH_PATTERNS.some((pattern) => pattern.test(route))) return BaseURL
  const prefix = ALLOWED_PATH_PREFIXES.find((candidate) => route.startsWith(candidate))
  return PATH_PREFIX_HOSTS[prefix] || ERP_BASE_URL
}

export const isAllowedPath = (path) => {
  if (typeof path !== 'string' || !path.startsWith('/')) return false
  // Reject traversal, protocol-relative and absolute URLs before matching. Checked
  // on the whole string, not just the route — a traversal hidden in the query is
  // still a traversal.
  if (path.startsWith('//') || path.includes('..') || path.includes('\\')) return false
  const route = routeOf(path)
  return ALLOWED_PATH_PREFIXES.some((prefix) => route.startsWith(prefix))
    || HRM_PATH_PATTERNS.some((pattern) => pattern.test(route))
    || ERP_PATH_PATTERNS.some((pattern) => pattern.test(route))
}

export const getExportUrl = (source, id) => {
  const builder = SOURCE_PATHS[source]
  if (!builder || !id) return null
  return `${ERP_BASE_URL}${builder(encodeURIComponent(id))}`
}

export const getPathExportUrl = (path, query) => {
  if (!isAllowedPath(path)) return null
  // A path may already carry its own query (`pdfPath(id, templateId)` joins them),
  // and the caller may pass one as well. Joining both with `?` would emit a second
  // question mark and put the first parameter out of reach of the backend.
  const embedded = String(path).split('#')[0].split('?')[1] || ''
  const search = [embedded, String(query || '').replace(/^\?/, '')]
    .filter(Boolean).join('&')
  return `${hostForPath(path)}${routeOf(path)}${search ? `?${search}` : ''}`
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
