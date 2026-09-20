/**
 * Purchase-order arithmetic, mirroring the backend's `recalculate_po_totals` exactly so
 * the create modal, the inline line editor, the table footer and the financial summary
 * can never disagree with the stored figures, the PDF or the Excel export.
 *
 *   gross       = qty × unit price
 *   taxable     = gross − line discount
 *   vat         = taxable × line VAT % / 100        (added)
 *   ait         = taxable × line AIT % / 100        (withheld, so subtracted)
 *   line total  = taxable + vat − ait
 *
 *   lines total = Σ line total
 *   grand total = lines total + Σ added adjustments − Σ deducted adjustments
 *
 * Each addition and deduction is applied exactly once: line discounts, VAT and AIT inside
 * the line totals, PO-level adjustments only in the grand total. An adjustment marked
 * "part of item cost" is also spread over the lines into received stock value (backend
 * po_costing); that changes stock valuation, never the grand total.
 *
 * Every component is rounded to 3 dp HALF_UP per line before summing, as the backend does.
 *
 * The header VAT % / AIT % are *defaults* that pre-fill new lines. They are never applied
 * to totals — each line's own rate is what counts.
 */

// All arithmetic runs on exact integer thousandths (BigInt), like the backend's Decimal.
// Plain floats miss HALF_UP ties at larger amounts — 26,720,781.97 × 15% is exactly
// …295.5 thousandths, but as a double it lands just below and rounds down.
const ZERO = BigInt(0)
const TWO = BigInt(2)
const THOUSAND = BigInt(1000)
const HUNDRED_THOUSAND = BigInt(100000)

const toMilli = (value) => {
  const n = Number(value)
  if (!Number.isFinite(n)) return ZERO
  const [whole, frac] = Math.abs(n).toFixed(3).split('.')
  const milli = BigInt(whole) * THOUSAND + BigInt(frac)
  return n < 0 ? -milli : milli
}

const fromMilli = (milli) => Number(milli) / 1000

// a / b rounded HALF_UP (away from zero on ties), b > 0.
const divHalfUp = (a, b) => {
  const abs = a < ZERO ? -a : a
  const q = (abs * TWO + b) / (TWO * b)
  return a < ZERO ? -q : q
}

export const round3 = (value) => fromMilli(toMilli(value))

const computeLineMilli = ({ qty, unitPrice, vatPct, aitPct, discount }) => {
  const gross = divHalfUp(toMilli(qty) * toMilli(unitPrice), THOUSAND)
  const disc = toMilli(discount)
  const taxable = gross - disc
  // taxable (milli) × pct (milli) / 100 → divide by 100 × 1000
  const vat = divHalfUp(taxable * toMilli(vatPct), HUNDRED_THOUSAND)
  const ait = divHalfUp(taxable * toMilli(aitPct), HUNDRED_THOUSAND)
  return { gross, taxable, vat, ait, discount: disc, total: taxable + vat - ait }
}

export const computeLine = (input) => {
  const m = computeLineMilli(input)
  return {
    gross: fromMilli(m.gross),
    taxable: fromMilli(m.taxable),
    vatPct: round3(input.vatPct),
    aitPct: round3(input.aitPct),
    vat: fromMilli(m.vat),
    ait: fromMilli(m.ait),
    discount: fromMilli(m.discount),
    total: fromMilli(m.total),
  }
}

/** Adapter for the shape the API returns for PO line items / excluded requisition lines. */
export const computeApiLine = (line) =>
  computeLine({
    qty: line?.ordered_quantity,
    unitPrice: line?.unit_price,
    vatPct: line?.value_added_tax_percentage,
    aitPct: line?.advance_income_tax_percentage,
    discount: line?.discount_amount,
  })

const KEYS = ['gross', 'taxable', 'vat', 'ait', 'discount', 'total']

/** Sums computed lines (already 3 dp) exactly. */
export const sumLines = (computedLines) => {
  const acc = Object.fromEntries(KEYS.map((k) => [k, ZERO]))
  computedLines.forEach((line) => KEYS.forEach((k) => { acc[k] += toMilli(line[k]) }))
  return Object.fromEntries(KEYS.map((k) => [k, fromMilli(acc[k])]))
}

export const ADJUSTMENT_ADD = 'ADD'
export const ADJUSTMENT_DEDUCT = 'DEDUCT'

/** Rows saved before the flag existed are part of item cost, as the backend defaults them. */
export const isInItemCost = (adj) => adj?.in_item_cost !== false

/**
 * Σ added and Σ deducted for rows shaped { direction, amount, in_item_cost }. Blank amounts count
 * as zero. `inItemCost` (true / false) restricts the sums to one kind; omitted, all rows count.
 */
export const adjustmentTotals = (adjustments = [], inItemCost = undefined) => {
  let added = ZERO
  let deducted = ZERO
  adjustments.forEach((adj) => {
    if (inItemCost !== undefined && isInItemCost(adj) !== inItemCost) return
    if (adj?.direction === ADJUSTMENT_DEDUCT) deducted += toMilli(adj.amount)
    else if (adj?.direction === ADJUSTMENT_ADD) added += toMilli(adj.amount)
  })
  return { added: fromMilli(added), deducted: fromMilli(deducted), net: fromMilli(added - deducted) }
}

/** Grand total for a known lines total — used where the lines are already stored. */
export const grandTotalFrom = (linesTotal, adjustments = []) => {
  const { added, deducted } = adjustmentTotals(adjustments)
  return fromMilli(toMilli(linesTotal) + toMilli(added) - toMilli(deducted))
}

export const computePoTotals = (computedLines, { adjustments = [] } = {}) => {
  const lines = sumLines(computedLines)
  const { added, deducted } = adjustmentTotals(adjustments)
  return {
    ...lines,
    linesTotal: lines.total,
    adjustments,
    added,
    deducted,
    grandTotal: grandTotalFrom(lines.total, adjustments),
    // Blended rate across lines — what a single "VAT %" would have to be to produce the same tax.
    effectiveVatPct: lines.taxable > 0 ? (lines.vat / lines.taxable) * 100 : 0,
    effectiveAitPct: lines.taxable > 0 ? (lines.ait / lines.taxable) * 100 : 0,
  }
}

/**
 * Groups lines by rate: [{ rate, count }], most common first. Used to tell the user whether
 * the header default actually matches what the lines are taxed at.
 */
export const rateMix = (lines, field) => {
  const counts = new Map()
  lines.forEach((line) => {
    const rate = round3(line?.[field])
    counts.set(rate, (counts.get(rate) || 0) + 1)
  })
  return [...counts.entries()]
    .map(([rate, count]) => ({ rate, count }))
    .sort((a, b) => b.count - a.count || b.rate - a.rate)
}

export const sameRate = (a, b) => round3(a) === round3(b)

export const formatPct = (value) => {
  const n = round3(value)
  // 15 → "15", 7.5 → "7.5", 2.125 → "2.125": trailing zeros only add noise in a chip.
  return `${Number(n.toFixed(3))}%`
}
