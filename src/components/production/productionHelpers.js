export { labelOf, money } from '@/components/sales/salesHelpers'
export { PRICE_LIST_STATUSES as BOM_STATUSES } from '@/components/sales/salesHelpers'

export const WORK_CENTER_KINDS = [
  { value: 'PLANT', label: 'Plant' },
  { value: 'LINE', label: 'Production line' },
  { value: 'MACHINE', label: 'Machine' },
  { value: 'LABOUR_POOL', label: 'Labour pool' },
]

/** Weekdays in the local week order (Saturday first); `value` is the backend's 0 = Monday … 6 = Sunday. */
export const WEEKDAYS = [
  { value: 5, label: 'Sat' }, { value: 6, label: 'Sun' }, { value: 0, label: 'Mon' }, { value: 1, label: 'Tue' },
  { value: 2, label: 'Wed' }, { value: 3, label: 'Thu' }, { value: 4, label: 'Fri' },
]

export const DEFAULT_WORKING_DAYS = [0, 1, 2, 3, 5, 6]

/** Tick or untick one weekday; the result is sorted like the backend stores it. */
export const toggleWorkingDay = (days = [], day) =>
  (days.includes(day) ? days.filter((d) => d !== day) : [...days, day]).sort((a, b) => a - b)

/** Hours a work center has in a normal week. */
export const weeklyHours = (hoursPerDay, days = []) => num(hoursPerDay) * days.length

export const RATE_BASES = [
  { value: 'PER_HOUR', label: 'Per hour' },
  { value: 'PER_UNIT', label: 'Per unit of output' },
]

export const ISSUE_METHODS = [
  { value: 'MANUAL', label: 'Manual issue' },
  { value: 'BACKFLUSH', label: 'Backflush on output' },
]

export const OUTPUT_TYPES = [
  { value: 'CO_PRODUCT', label: 'Co-product' },
  { value: 'BY_PRODUCT', label: 'By-product' },
]

export const COST_SOURCES = {
  average: { label: 'Stock average', variant: 'success' },
  last_receipt: { label: 'Last receipt', variant: 'info' },
  last_purchase: { label: 'Last purchase', variant: 'warning' },
  bom: { label: 'Own BOM', variant: 'primary' },
  none: { label: 'No cost', variant: 'danger' },
}

const num = (value) => Number(value || 0)

/** Gross requirement of a component: quantity plus its expected scrap (mirrors bom_explosion). */
export const grossQuantity = (quantity, scrapPercent) => num(quantity) * (1 + num(scrapPercent) / 100)

/** What co-products leave of the batch cost for the main product (mirrors BillOfMaterial.main_cost_share). */
export const mainCostShare = (outputs = []) =>
  100 - outputs.filter((o) => o.output_type === 'CO_PRODUCT').reduce((sum, o) => sum + num(o.cost_share_percent), 0)

/** Rows of a flat explosion whose ancestors are all expanded (TreeTableView renders what it is given). */
export const visibleTreeRows = (rows = [], expandedIds = new Set()) => {
  const byId = new Map(rows.map((r) => [r.id, r]))
  const shown = (row) => {
    let parent = row.parent
    while (parent) {
      if (!expandedIds.has(parent)) return false
      parent = byId.get(parent)?.parent
    }
    return true
  }
  return rows.filter(shown)
}

/** Every row that has children — the "expand all" set. */
export const expandableIds = (rows = []) => new Set(rows.filter((r) => r.has_children).map((r) => r.id))

/** Rate total for a work-center rate row. */
export const rateTotal = (rate) => (rate ? num(rate.labour_rate) + num(rate.machine_rate) + num(rate.overhead_rate) : 0)

export const ORDER_STATUSES = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PENDING_APPROVAL', label: 'Pending approval' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'RELEASED', label: 'Released' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CLOSED', label: 'Closed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

export const ORDER_SOURCES = [
  { value: 'MANUAL', label: 'Manual' },
  { value: 'SALES_ORDER', label: 'Sales order (make to order)' },
  { value: 'PROJECT', label: 'Project demand' },
  { value: 'REPLENISHMENT', label: 'Replenishment' },
]

export const OUTPUT_ROLES = [
  { value: 'MAIN', label: 'Main product' },
  { value: 'CO_PRODUCT', label: 'Co-product' },
  { value: 'BY_PRODUCT', label: 'By-product' },
  { value: 'SCRAP', label: 'Recoverable scrap' },
]

export const ISSUE_KINDS = [
  { value: 'ISSUE', label: 'Issue to production' },
  { value: 'RETURN', label: 'Return from production' },
]

export const ISSUE_STATUSES = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'POSTED', label: 'Posted' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

export const RECEIPT_STATUSES = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PENDING_APPROVAL', label: 'Pending approval' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'POSTED', label: 'Posted' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

export const QC_STATES = {
  NOT_REQUIRED: { label: 'Not required', variant: 'secondary' },
  PENDING: { label: 'Awaiting QC', variant: 'warning' },
  RELEASED: { label: 'Released', variant: 'success' },
  REJECTED: { label: 'Rejected', variant: 'danger' },
}

/** Orders that issues, logs and receipts may post to (mirrors ACTIVE_STATUSES). */
export const isActiveOrder = (status) => ['RELEASED', 'IN_PROGRESS'].includes(status)

/** Still to issue for a component: required − net issued, never negative. */
export const outstandingQuantity = (component) => Math.max(0, num(component?.required_quantity) - num(component?.issued_quantity))

/**
 * What a receipt of `mainQuantity` will backflush for a component (mirrors issue_service.backflush):
 * required × (received so far + this receipt) ÷ planned, less what is already issued.
 */
export const backflushQuantity = (component, order, mainQuantity) => {
  const planned = num(order?.quantity)
  if (!planned) return 0
  const target = (num(component?.required_quantity) * (num(order?.received_quantity) + num(mainQuantity))) / planned
  return Math.max(0, Math.round((target - num(component?.issued_quantity)) * 1000) / 1000)
}

/** How a variance reads: positive is more cost than standard. */
export const varianceTone = (value) => {
  const n = num(value)
  if (Math.abs(n) < 0.005) return { label: 'On standard', className: 'text-muted' }
  return n > 0 ? { label: 'Adverse', className: 'text-danger' } : { label: 'Favourable', className: 'text-success' }
}

export const TRUE_UP_STATUSES = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PENDING_APPROVAL', label: 'Pending approval' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'POSTED', label: 'Posted' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

export const ABSORPTION_KINDS = [
  { value: 'LABOUR', label: 'Labour' },
  { value: 'MACHINE', label: 'Machine' },
  { value: 'OVERHEAD', label: 'Overhead' },
]

/** A true-up line's gap (actual − absorbed): positive is under-absorbed, the plant spent more than it charged. */
export const absorptionTone = (variance) => {
  const n = num(variance)
  if (Math.abs(n) < 0.005) return { label: 'Fully absorbed', className: 'text-muted' }
  return n > 0 ? { label: 'Under-absorbed', className: 'text-danger' } : { label: 'Over-absorbed', className: 'text-success' }
}

/** Totals of true-up lines (mirrors compute()'s totals). */
export const trueUpTotals = (lines = []) => lines.reduce(
  (t, l) => ({ actual: t.actual + num(l.actual_amount), absorbed: t.absorbed + num(l.absorbed_amount), variance: t.variance + num(l.variance) }),
  { actual: 0, absorbed: 0, variance: 0 },
)

export const MRP_RUN_STATUSES = [
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'ARCHIVED', label: 'Archived' },
]

export const MRP_ACTIONS = {
  PRODUCE: { label: 'Produce', variant: 'primary' },
  PURCHASE: { label: 'Purchase', variant: 'warning' },
  NONE: { label: 'Covered', variant: 'success' },
}

export const MRP_SOURCES = {
  SALES_ORDER: 'Sales order',
  PRODUCTION_ORDER: 'Production order',
  PLANNED: 'Planned order',
  REORDER: 'Reorder level',
  REQUISITION: 'Requisition',
}

/** Purchase lines not yet put on a requisition — the ones "Create Requisition" may take. */
export const requisitionableLines = (lines = []) => lines.filter((l) => l.action === 'PURCHASE' && !l.is_actioned)

/** Lines matching the action chip ('' = all; 'OPEN' = still to act on). */
export const filterMrpLines = (lines = [], chip = '') => {
  if (!chip) return lines
  if (chip === 'OPEN') return lines.filter((l) => l.action !== 'NONE' && !l.is_actioned)
  return lines.filter((l) => l.action === chip)
}
