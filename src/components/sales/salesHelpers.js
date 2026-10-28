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

export const labelOf = (list, value) => list.find((o) => o.value === value)?.label || value

/** The price-list kind a sales order is priced from (mirrors SalesOrder.PRICE_LIST_KIND). */
export const priceKindForOrder = (orderType) =>
  ({ INTERNAL_PROJECT: 'TRANSFER', INTERCOMPANY: 'INTERCOMPANY' })[orderType] || 'SALES'
