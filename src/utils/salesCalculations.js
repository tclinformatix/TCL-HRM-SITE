/**
 * Line and document totals for sales documents — mirror of the ERP's
 * `sales/common/document_totals.py`; keep the two in step (salesCalculations.test.js pins them).
 *
 * Amounts are worked in integer cents so a header discount spread over lines adds back
 * exactly; money rounds half-up to 2 places at every line step, like the backend.
 */

const toNumber = (value) => {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

/** Round half-up to whole cents (EPSILON nudges 1.005-style floats the right way). */
const cents = (value) => Math.sign(value) * Math.round(Math.abs(value) * 100 + Number.EPSILON * 100)

const fromCents = (value) => value / 100

export const computeLine = ({ quantity, unit_price, discount_percent, discount_amount, tax_rate } = {}, headerDiscount = 0) => {
  const gross = cents(toNumber(quantity) * toNumber(unit_price))
  const amount = toNumber(discount_amount)
  const lineDiscount = amount ? cents(amount) : cents((fromCents(gross) * toNumber(discount_percent)) / 100)
  const header = cents(headerDiscount)
  const net = gross - lineDiscount - header
  const tax = cents((fromCents(net) * toNumber(tax_rate)) / 100)
  return {
    gross: fromCents(gross),
    lineDiscount: fromCents(lineDiscount),
    headerDiscount: fromCents(header),
    net: fromCents(net),
    tax: fromCents(tax),
    total: fromCents(net + tax),
  }
}

/** `lines`: [{quantity, unit_price, discount_percent, discount_amount, tax_rate}] → totals + per-line breakdown. */
export const computeDocument = (lines = [], headerDiscountPercent = 0, headerDiscountAmount = 0) => {
  const before = lines.map((line) => computeLine(line))
  const baseCents = before.reduce((sum, l) => sum + cents(l.net), 0)
  const amount = toNumber(headerDiscountAmount)
  const headerCents = amount ? cents(amount) : cents((fromCents(baseCents) * toNumber(headerDiscountPercent)) / 100)

  let remaining = headerCents
  const shares = before.map((l, index) => {
    if (index === before.length - 1) return remaining
    const share = baseCents ? cents((fromCents(headerCents) * cents(l.net)) / baseCents) : 0
    remaining -= share
    return share
  })

  const rows = lines.map((line, i) => computeLine(line, fromCents(shares[i] || 0)))
  const sum = (key) => fromCents(rows.reduce((acc, r) => acc + cents(r[key]), 0))
  return {
    lines: rows,
    gross: sum('gross'),
    lineDiscount: sum('lineDiscount'),
    headerDiscount: sum('headerDiscount'),
    discount: fromCents(rows.reduce((acc, r) => acc + cents(r.lineDiscount) + cents(r.headerDiscount), 0)),
    net: sum('net'),
    tax: sum('tax'),
    total: sum('total'),
    headerExceedsBase: headerCents > baseCents,
  }
}
