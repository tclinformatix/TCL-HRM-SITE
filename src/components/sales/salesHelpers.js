import { formatMoney } from '@/utils/numberFormatter'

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

/** What an allocation form may still set against an open item from a receipt (both caps apply). */
export const allocatable = (openAmount, free) => Math.max(0, Math.min(Number(openAmount || 0), Number(free || 0)))

/** Sum of a column of rows, rounded to cents (the sales documents' 2dp). */
export const sumOf = (rows, key) => Math.round(rows.reduce((t, r) => t + Number(r[key] || 0), 0) * 100) / 100

export const labelOf = (list, value) => list.find((o) => o.value === value)?.label || value

/** The price-list kind a sales order is priced from (mirrors SalesOrder.PRICE_LIST_KIND). */
export const priceKindForOrder = (orderType) =>
  ({ INTERNAL_PROJECT: 'TRANSFER', INTERCOMPANY: 'INTERCOMPANY' })[orderType] || 'SALES'
