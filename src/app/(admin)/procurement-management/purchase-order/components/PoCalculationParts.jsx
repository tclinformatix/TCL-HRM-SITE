'use client'

import { OverlayTrigger, Popover, Tooltip } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'
import { formatPct, isInItemCost, round3, sameRate } from '../utils/poCalculations'

/**
 * Column header with an arithmetic sign in front, so reading the header row left to right
 * spells the formula: Gross  + VAT  − AIT  − Discount  = Line Total.
 */
export const SignedHeader = ({ sign, children, hint }) => {
  const tone = { '+': 'text-success', '−': 'text-danger', '=': 'text-primary', '×': 'text-muted' }[sign] || 'text-muted'
  const header = (
    <span className="d-inline-flex align-items-center gap-1 text-nowrap">
      {sign && <span className={`fw-bold font-monospace ${tone}`}>{sign}</span>}
      <span>{children}</span>
      {hint && <IconifyIcon icon="solar:info-circle-broken" className="text-muted fs-12" />}
    </span>
  )
  if (!hint) return header
  return (
    <OverlayTrigger placement="top" overlay={<Tooltip>{hint}</Tooltip>}>
      {header}
    </OverlayTrigger>
  )
}

/**
 * A line's rate. Highlighted when it differs from the PO default — the exact situation that
 * makes a header "VAT 15%" look wrong next to a line taxed at 7.5%.
 */
export const RateChip = ({ rate, defaultRate, taxCode, kind = 'VAT' }) => {
  const differs = defaultRate != null && !sameRate(rate, defaultRate)
  const cls = differs
    ? 'bg-warning-subtle text-warning-emphasis border border-warning-subtle'
    : 'bg-light text-muted border'

  const tips = []
  if (taxCode) tips.push(`Rate comes from tax code ${taxCode}.`)
  if (differs) tips.push(`Differs from the PO default ${kind} of ${formatPct(defaultRate)}. Totals use this line's rate.`)

  const chip = (
    <span className={`badge rounded-pill fw-medium font-monospace ${cls}`} style={{ fontSize: '0.68rem' }}>
      {taxCode && <IconifyIcon icon="solar:lock-keyhole-minimalistic-broken" className="me-1" />}
      {formatPct(rate)}
    </span>
  )
  if (!tips.length) return chip
  return (
    <OverlayTrigger placement="top" overlay={<Tooltip>{tips.join(' ')}</Tooltip>}>
      {chip}
    </OverlayTrigger>
  )
}

/** Rate chip stacked over its signed amount — one compact cell per tax. */
export const TaxCell = ({ rate, amount, sign, defaultRate, taxCode, kind }) => (
  <div className="d-flex flex-column align-items-end gap-1">
    <RateChip rate={rate} defaultRate={defaultRate} taxCode={taxCode} kind={kind} />
    <span className={`font-monospace ${amount ? (sign === '+' ? 'text-success' : 'text-danger') : 'text-muted'}`}>
      {amount ? `${sign} ` : ''}{formatAmount(amount)}
    </span>
  </div>
)

const ReceiptRow = ({ sign, label, value, strong, muted }) => (
  <tr className={strong ? 'border-top' : ''}>
    <td className={`pe-2 font-monospace fw-bold ${sign === '+' ? 'text-success' : sign === '−' ? 'text-danger' : 'text-primary'}`}>
      {sign}
    </td>
    <td className={`pe-3 ${strong ? 'fw-semibold' : muted ? 'text-muted' : ''}`}>{label}</td>
    <td className={`text-end font-monospace text-nowrap ${strong ? 'fw-bold' : ''}`}>{formatAmount(value)}</td>
  </tr>
)

/**
 * Line total with a hover "receipt" showing exactly how it was reached, using the line's
 * own numbers — so nobody has to reverse-engineer the arithmetic from five columns.
 */
export const LineTotalWithReceipt = ({ calc, qty, unitPrice, unitSymbol, currency, preview = false }) => {
  const negative = calc.total < 0
  const popover = (
    <Popover style={{ maxWidth: 340 }}>
      <Popover.Header as="div" className="fs-12 fw-semibold py-2">
        How this line total is calculated
      </Popover.Header>
      <Popover.Body className="py-2">
        <table className="fs-12 w-100">
          <tbody>
            <ReceiptRow
              sign=""
              label={`Gross: ${Number(qty || 0).toFixed(3)}${unitSymbol ? ` ${unitSymbol}` : ''} × ${formatAmount(unitPrice)}`}
              value={calc.gross}
            />
            <ReceiptRow sign="−" label="Line discount" value={calc.discount} muted={!calc.discount} />
            <ReceiptRow sign="+" label={`VAT @ ${formatPct(calc.vatPct)} of ${formatAmount(calc.taxable)}`} value={calc.vat} muted={!calc.vat} />
            <ReceiptRow sign="−" label={`AIT withheld @ ${formatPct(calc.aitPct)} of ${formatAmount(calc.taxable)}`} value={calc.ait} muted={!calc.ait} />
            <ReceiptRow sign="=" label={`Line total${currency ? ` (${currency})` : ''}`} value={calc.total} strong />
          </tbody>
        </table>
        <div className="text-muted mt-2" style={{ fontSize: '0.68rem' }}>
          VAT and AIT are both charged on the gross amount less the line discount.
        </div>
        {negative && (
          <div className="text-danger mt-1" style={{ fontSize: '0.68rem' }}>
            The discount is larger than the amount it discounts.
          </div>
        )}
      </Popover.Body>
    </Popover>
  )

  return (
    <OverlayTrigger trigger={['hover', 'focus']} placement="left" overlay={popover}>
      <button
        type="button"
        className="btn btn-link p-0 text-decoration-none d-inline-flex align-items-center gap-1"
        style={{ cursor: 'help' }}
      >
        <span className={`fw-bold font-monospace ${negative ? 'text-danger' : preview ? 'text-primary' : 'text-dark'}`}>
          {formatAmount(calc.total)}
        </span>
        <IconifyIcon icon="solar:calculator-minimalistic-broken" className="text-muted fs-14" />
      </button>
    </OverlayTrigger>
  )
}

/**
 * Signed, running breakdown from gross to net payable (the stored grand total). `rows` entries:
 *   { sign: '' | '+' | '−' | '=', label, hint?, value, emphasis?: 'subtotal' | 'grand' }
 */
export const TotalsWaterfall = ({ rows, currency }) => (
  <table className="w-100 fs-13">
    <tbody>
      {rows.map((row, idx) => {
        const isGrand = row.emphasis === 'grand'
        const isSub = row.emphasis === 'subtotal'
        const signTone = row.sign === '+' ? 'text-success' : row.sign === '−' ? 'text-danger' : 'text-primary'
        return (
          <tr
            key={`${idx}-${row.label}`}
            className={isGrand || isSub ? 'border-top' : ''}
            style={isGrand ? { borderTopWidth: 2 } : undefined}
          >
            <td className={`font-monospace fw-bold ${signTone} py-1`} style={{ width: 18 }}>{row.sign}</td>
            <td className={`py-1 ${isGrand ? 'fw-bold' : isSub ? 'fw-semibold' : 'text-muted'}`}>
              {row.label}
              {row.hint && <div className="text-muted fw-normal" style={{ fontSize: '0.68rem' }}>{row.hint}</div>}
            </td>
            <td
              className={`py-1 text-end font-monospace text-nowrap ${isGrand ? 'fw-bold text-primary fs-15' : isSub ? 'fw-semibold' : ''} ${row.value < 0 ? 'text-danger' : ''}`}
            >
              {currency ? `${currency} ` : ''}{formatAmount(row.value)}
            </td>
          </tr>
        )
      })}
    </tbody>
  </table>
)

/** Builds the standard waterfall rows from `computePoTotals` output (or equivalent numbers). */
export const buildWaterfallRows = (t, {
  linesTotalHint = 'Matches the total under the line items table',
  emptyAdjustmentsHint,
  // An employee-paid purchase withholds nothing and is settled with the buyer,
  // not with a supplier — the two rows that say otherwise are reworded.
  settleWith,
} = {}) => {
  // VAT is charged on the discounted value, so discounts come first and the two subtotals
  // read as: taxable value + VAT = subtotal after VAT.
  const taxable = round3(t.gross - t.discount)
  const subtotalAfterVat = round3(taxable + t.vat)
  return [
  { sign: '', label: 'Gross amount', hint: 'Σ quantity × unit price, before tax & discount', value: t.gross },
  { sign: '−', label: 'Line discounts', value: t.discount },
  { sign: '=', label: 'Taxable value', hint: 'Gross amount less line discounts — VAT is charged on this', value: taxable, emphasis: 'subtotal' },
  { sign: '+', label: `VAT on lines${t.gross > 0 ? ` (effective ${formatPct(t.effectiveVatPct)})` : ''}`, hint: 'Each line at its own VAT rate, on its discounted value', value: t.vat },
  { sign: '=', label: 'Subtotal after VAT', hint: 'Taxable value + VAT', value: subtotalAfterVat, emphasis: 'subtotal' },
  { sign: '−', label: `AIT withheld${t.gross > 0 ? ` (effective ${formatPct(t.effectiveAitPct)})` : ''}`, hint: settleWith ? 'Nothing is withheld from a cash memo' : 'Deducted from the supplier and deposited to tax authority', value: t.ait },
  { sign: '=', label: 'Lines total', hint: linesTotalHint, value: t.linesTotal, emphasis: 'subtotal' },
  ...(t.adjustments?.length
    ? t.adjustments.map((adj) => ({
      sign: adj.direction === 'DEDUCT' ? '−' : '+',
      label: adj.name || 'Unnamed adjustment',
      hint: `${adj.direction === 'DEDUCT' ? 'PO-level deduction' : 'PO-level charge'} · ${isInItemCost(adj) ? 'part of item cost' : 'not in item cost (booked on the bill)'}`,
      value: Number(adj.amount) || 0,
    }))
    : [{ sign: '±', label: 'PO-level adjustments', hint: emptyAdjustmentsHint || 'None', value: 0 }]),
  {
    sign: '=',
    label: settleWith ? `Settle with ${settleWith}` : 'Net payable',
    hint: settleWith ? undefined : 'Final amount payable to the supplier (grand total)',
    value: t.grandTotal,
    emphasis: 'grand',
  },
  ]
}

/**
 * What one unit of this line will cost in stock once received: the discounted line value plus
 * its share of the PO adjustments marked "part of item cost", per ordered unit (PO currency,
 * before third-party transport). `allocation` is one entry of the PO detail's `cost_allocation`.
 */
export const StockUnitCost = ({ allocation, qty, unitSymbol, currency }) => {
  if (!allocation) return <span className="text-muted">—</span>
  const inCost = (allocation.adjustments || []).filter((a) => a.in_item_cost && Number(a.amount))
  const outOfCost = (allocation.adjustments || []).filter((a) => !a.in_item_cost && Number(a.amount))
  const unit = Number(allocation.unit_item_cost)
  const differs = Math.abs(Number(allocation.item_cost) - Number(allocation.taxable)) > 0.0005
  const popover = (
    <Popover style={{ maxWidth: 360 }}>
      <Popover.Header as="div" className="fs-12 fw-semibold py-2">Cost of this line in stock</Popover.Header>
      <Popover.Body className="py-2">
        <table className="fs-12 w-100">
          <tbody>
            <ReceiptRow sign="" label="Gross less line discount" value={Number(allocation.taxable)} />
            {inCost.map((a) => (
              <ReceiptRow
                key={a.id}
                sign={a.direction === 'DEDUCT' ? '−' : '+'}
                label={`${a.name} (share)`}
                value={Number(a.amount)}
              />
            ))}
            <ReceiptRow sign="=" label={`Item cost${currency ? ` (${currency})` : ''}`} value={Number(allocation.item_cost)} strong />
            <ReceiptRow sign="÷" label={`${Number(qty || 0).toFixed(3)}${unitSymbol ? ` ${unitSymbol}` : ''} ordered`} value={unit} />
          </tbody>
        </table>
        <div className="text-muted mt-2" style={{ fontSize: '0.68rem' }}>
          PO adjustments marked part of item cost are shared across lines by discounted value. VAT and AIT are never
          part of cost. Third-party transport entered on a receipt is added at the GRN.
        </div>
        {outOfCost.length > 0 && (
          <div className="text-muted mt-1" style={{ fontSize: '0.68rem' }}>
            Not in stock cost: {outOfCost.map((a) => `${a.name} ${formatAmount(Number(a.amount))}`).join(', ')} — booked on
            the supplier&apos;s bill.
          </div>
        )}
      </Popover.Body>
    </Popover>
  )
  return (
    <OverlayTrigger trigger={['hover', 'focus']} placement="left" overlay={popover}>
      <button type="button" className="btn btn-link p-0 text-decoration-none d-inline-flex align-items-center gap-1" style={{ cursor: 'help' }}>
        <span className={`font-monospace ${differs ? 'fw-semibold text-dark' : 'text-muted'}`}>{formatAmount(unit)}</span>
        <IconifyIcon icon="solar:box-minimalistic-broken" className="text-muted fs-14" />
      </button>
    </OverlayTrigger>
  )
}
