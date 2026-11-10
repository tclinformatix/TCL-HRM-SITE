export { labelOf, money } from '@/components/sales/salesHelpers'
export { PRICE_LIST_STATUSES as BOM_STATUSES } from '@/components/sales/salesHelpers'

export const WORK_CENTER_KINDS = [
  { value: 'PLANT', label: 'Plant' },
  { value: 'LINE', label: 'Production line' },
  { value: 'MACHINE', label: 'Machine' },
  { value: 'LABOUR_POOL', label: 'Labour pool' },
]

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
