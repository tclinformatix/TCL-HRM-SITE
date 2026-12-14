import { formatMoney } from '@/utils/numberFormatter'
import { openPdfPreview } from '@/utils/openPdfPreview'
import { todayDhaka } from '@/utils/dhakaDate'

export const money = (value) => formatMoney(Number(value || 0))

export const PRICE_LIST_KINDS = [
  { value: 'SALES', label: 'Sales' },
  { value: 'TRANSFER', label: 'Internal transfer (own projects)' },
  { value: 'INTERCOMPANY', label: 'Inter-company' },
]

export const PRICE_LIST_STATUSES = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PENDING_APPROVAL', label: 'Pending approval' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'SUPERSEDED', label: 'Superseded' },
  { value: 'ARCHIVED', label: 'Archived' },
]

export const QUOTATION_STATUSES = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PENDING_APPROVAL', label: 'Pending approval' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'PARTIALLY_CONVERTED', label: 'Partially ordered' },
  { value: 'CONVERTED', label: 'Ordered' },
  { value: 'LOST', label: 'Lost' },
  { value: 'REVISED', label: 'Revised' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

export const ORDER_TYPES = [
  { value: 'STANDARD', label: 'Standard' },
  { value: 'SERVICE', label: 'Service' },
  { value: 'INTERNAL_PROJECT', label: 'Supply to own project' },
  { value: 'INTERCOMPANY', label: 'Inter-company' },
  { value: 'BLANKET', label: 'Blanket / framework' },
]

export const ORDER_STATUSES = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'CREDIT_HOLD', label: 'Credit hold' },
  { value: 'PENDING_APPROVAL', label: 'Pending approval' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'APPROVED', label: 'Open' },
  { value: 'PARTIALLY_DELIVERED', label: 'Partially delivered' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'ON_HOLD', label: 'On hold' },
  { value: 'CLOSED', label: 'Closed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

export const DELIVERY_STATUSES = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'DISPATCHED', label: 'Dispatched' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'REVERSED', label: 'Reversed' },
]

export const DELIVERY_INVOICE_STATUSES = [
  { value: 'NOT_INVOICED', label: 'Not invoiced' },
  { value: 'PARTIALLY_INVOICED', label: 'Partly invoiced' },
  { value: 'INVOICED', label: 'Invoiced' },
]

export const INVOICE_SOURCES = [
  { value: 'DELIVERY', label: 'From a delivery' },
  { value: 'CONSOLIDATED', label: 'Consolidated deliveries' },
  { value: 'ORDER', label: 'From order lines' },
  { value: 'MILESTONE', label: 'Milestone (% of order)' },
  { value: 'DIRECT', label: 'Direct / walk-in' },
]

export const INVOICE_STATUSES = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PENDING_APPROVAL', label: 'Pending approval' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'POSTED', label: 'Posted' },
  { value: 'REVERSED', label: 'Reversed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

export const PAYMENT_STATUSES = [
  { value: 'UNPAID', label: 'Unpaid' },
  { value: 'PARTIALLY_PAID', label: 'Partially paid' },
  { value: 'PAID', label: 'Paid' },
]

export const CERTIFICATE_TYPES = [
  { value: 'VDS', label: 'VAT deducted at source (VDS)' },
  { value: 'AIT', label: 'Income tax deducted (AIT)' },
]

export const CERTIFICATE_STATUSES = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'POSTED', label: 'Posted' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'REVERSED', label: 'Reversed' },
]

export const RETURN_STATUSES = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'RECEIVED', label: 'Received' },
  { value: 'REVERSED', label: 'Reversed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

export const RETURN_CONDITIONS = [
  { value: 'GOOD', label: 'Good — back to stock' },
  { value: 'DAMAGED', label: 'Damaged — quarantine' },
]

export const NOTE_STATUSES = INVOICE_STATUSES

export const CREDIT_NOTE_REASONS = [
  { value: 'RETURN', label: 'Goods returned' },
  { value: 'PRICE_ADJUSTMENT', label: 'Price adjustment' },
  { value: 'REBATE', label: 'Rebate / allowance' },
  { value: 'OTHER', label: 'Other' },
]

export const DEBIT_NOTE_REASONS = [
  { value: 'PRICE_ADJUSTMENT', label: 'Price adjustment' },
  { value: 'ADDITIONAL_CHARGE', label: 'Additional charge' },
  { value: 'OTHER', label: 'Other' },
]

export const WRITE_OFF_REASONS = [
  { value: 'BAD_DEBT', label: 'Bad debt — not collectable' },
  { value: 'SMALL_BALANCE', label: 'Small balance' },
]

export const WRITE_OFF_STATUSES = CERTIFICATE_STATUSES

export const OPEN_ITEM_KINDS = { invoice: 'invoice', debit_note: 'debit note', ipc: 'IPC' }

/** Collections credit sources: receipts and credit notes in one picker, keyed by kind. */
export const creditSources = (receipts = [], notes = []) => [
  ...notes.map((n) => ({
 key: `n:${n.id}`,
kind: 'credit_note',
id: n.id,
number: n.note_no,
currency: n.currency,
free: n.free,
    label: `${n.note_no} · credit note · free ${money(n.free)} ${n.currency}` 
})),
  ...receipts.map((r) => ({
 key: `r:${r.id}`,
kind: 'receipt',
id: r.id,
number: r.receipt_no,
currency: r.currency,
free: r.free,
    label: `${r.receipt_no} · ${r.receipt_type.toLowerCase()} · free ${money(r.free)} ${r.currency}` 
})),
]

/** What a return line can still take back: never more than was delivered and is left. */
export const returnCap = (line) => Math.max(0, Number(line?.returnable || 0))

/** What an allocation form may still set against an open item from a receipt (both caps apply). */
export const allocatable = (openAmount, free) => Math.max(0, Math.min(Number(openAmount || 0), Number(free || 0)))

/** Sum of a column of rows, rounded to cents (the sales documents' 2dp). */
export const sumOf = (rows, key) => Math.round(rows.reduce((t, r) => t + Number(r[key] || 0), 0) * 100) / 100

export const labelOf = (list, value) => list.find((o) => o.value === value)?.label || value

/** The price-list kind a sales order is priced from (mirrors SalesOrder.PRICE_LIST_KIND). */
export const priceKindForOrder = (orderType) =>
  ({ INTERNAL_PROJECT: 'TRANSFER', INTERCOMPANY: 'INTERCOMPANY' })[orderType] || 'SALES'

export const DUNNING_LEVELS = [
  { value: '1', label: 'First reminder' },
  { value: '2', label: 'Second reminder' },
  { value: '3', label: 'Final notice' },
]

export const RUN_TYPES = [
  { value: 'DEFERRED_RELEASE', label: 'Deferred revenue release' },
  { value: 'ACCRUAL', label: 'Revenue accrual (delivered, not invoiced)' },
]

export const RUN_STATUSES = [
  { value: 'POSTED', label: 'Posted' },
  { value: 'REVERSED', label: 'Reversed' },
]

export const SCHEDULE_STATUSES = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'COMPLETED', label: 'Fully released' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

export const LEDGER_GROUPS = [
  { value: 'source', label: 'Source' },
  { value: 'account', label: 'Account' },
  { value: 'customer', label: 'Customer' },
  { value: 'month', label: 'Month' },
  { value: 'cost_center', label: 'Cost Center' },
  { value: 'project', label: 'Project' },
]

/** 'YYYY-MM' (a month input) → that month's last day as 'YYYY-MM-DD'; revenue runs are dated there. */
export const monthEnd = (month) => {
  if (!/^\d{4}-\d{2}$/.test(month || '')) return ''
  const [year, m] = month.split('-').map(Number)
  return `${month}-${String(new Date(Date.UTC(year, m, 0)).getUTCDate()).padStart(2, '0')}`
}

/** Today as 'YYYY-MM-DD' (Asia/Dhaka) and the first of its month, the default statement window. */
export const isoToday = () => todayDhaka()
export const monthStart = (iso) => `${(iso || isoToday()).slice(0, 7)}-01`

/**
 * Server PDFs of the sales and production documents (X-07); the ids are `pdfPreviewUtils.SOURCE_PATHS` keys.
 * Each is gated by its feature's `export` action on the ERP.
 */
export const PDF_SOURCES = {
  quotation: 'sales-quotation',
  salesOrder: 'sales-order',
  proforma: 'sales-proforma',
  challan: 'sales-challan',
  mushak: 'sales-mushak',
  creditNote: 'sales-credit-note',
  dunningLetter: 'sales-dunning-letter',
  productionOrder: 'production-order',
}
export const STATEMENT_PDF_PATH = '/api/sales/receivables/statement/pdf/'

/** Open a document PDF in a new tab; a failure (e.g. no session token) goes to `onError(message)`. */
export const openDocumentPdf = (request, onError) => {
  try {
    openPdfPreview(request)
  } catch (err) {
    onError?.(err?.message || 'Could not open the PDF.')
  }
}
