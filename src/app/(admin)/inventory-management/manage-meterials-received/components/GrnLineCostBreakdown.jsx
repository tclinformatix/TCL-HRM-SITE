'use client'

import { OverlayTrigger, Popover } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'

const num = (value) => Number(value || 0)

const Row = ({ sign, label, value, strong, muted }) => (
  <tr className={strong ? 'border-top' : ''}>
    <td className={`pe-2 font-monospace fw-bold ${sign === '+' ? 'text-success' : sign === '−' ? 'text-danger' : 'text-primary'}`}>
      {sign}
    </td>
    <td className={`pe-3 ${strong ? 'fw-semibold' : muted ? 'text-muted' : ''}`}>{label}</td>
    <td className={`text-end font-monospace text-nowrap ${strong ? 'fw-bold' : ''}`}>{formatAmount(value)}</td>
  </tr>
)

/**
 * A receipt line's stock unit cost with the build-up behind it, from the line's
 * `cost_breakdown`: PO price less its discount share, ± its share of PO adjustments that are
 * part of item cost (× PO rate), plus third-party transport. Once the GRN is approved these are
 * the booked figures — the voucher and the supplier bill use exactly the same numbers.
 */
const GrnLineCostBreakdown = ({ breakdown, quantity }) => {
  if (!breakdown) return <span className="text-muted" title="Received before PO costing was introduced, or a general item">—</span>

  const rate = num(breakdown.cost_exchange_rate) || 1
  const inCost = (breakdown.adjustments || []).filter((a) => a.in_item_cost !== false && num(a.amount))
  const outOfCost = (breakdown.adjustments || []).filter((a) => a.in_item_cost === false && num(a.amount))
  const supplierValue = num(breakdown.po_goods_amount) - num(breakdown.po_discount_amount) + num(breakdown.item_cost_adjustment_amount)

  const popover = (
    <Popover style={{ maxWidth: 380 }}>
      <Popover.Header as="div" className="fs-12 fw-semibold py-2 d-flex align-items-center gap-2">
        Stock cost of this line
        {breakdown.is_preview && <span className="badge bg-info-subtle text-info fw-medium">Preview — set on approval</span>}
      </Popover.Header>
      <Popover.Body className="py-2">
        <table className="fs-12 w-100">
          <tbody>
            <Row sign="" label={`Goods at PO price (${num(quantity).toFixed(3)})`} value={num(breakdown.po_goods_amount)} />
            <Row sign="−" label="Line discount share" value={num(breakdown.po_discount_amount)} muted={!num(breakdown.po_discount_amount)} />
            {inCost.map((a) => (
              <Row key={a.id} sign={a.direction === 'DEDUCT' ? '−' : '+'} label={`${a.name} share`} value={num(a.amount)} />
            ))}
            {rate !== 1 && <Row sign="×" label="PO exchange rate" value={rate} />}
            <Row sign="+" label="Third-party transport & handling (base)" value={num(breakdown.landed_cost_base)} muted={!num(breakdown.landed_cost_base)} />
            <Row sign="=" label="Stock value" value={num(breakdown.stock_value_base)} strong />
            <Row sign="÷" label="Unit cost" value={num(breakdown.stock_unit_cost)} />
          </tbody>
        </table>
        <div className="text-muted mt-2" style={{ fontSize: '0.68rem' }}>
          Owed to the supplier for these goods (cleared by their bill): {formatAmount(supplierValue * rate)} base.
          {' '}VAT and AIT are never part of stock cost.
        </div>
        {outOfCost.length > 0 && (
          <div className="text-muted mt-1" style={{ fontSize: '0.68rem' }}>
            Not in stock cost: {outOfCost.map((a) => `${a.name} ${formatAmount(num(a.amount))}`).join(', ')} — booked on the bill.
          </div>
        )}
      </Popover.Body>
    </Popover>
  )

  return (
    <OverlayTrigger trigger={['hover', 'focus']} placement="left" overlay={popover}>
      <button type="button" className="btn btn-link p-0 text-decoration-none d-inline-flex align-items-center gap-1" style={{ cursor: 'help' }}>
        <span className={`font-monospace ${breakdown.is_preview ? 'text-info' : 'fw-semibold text-dark'}`}>
          {formatAmount(num(breakdown.stock_unit_cost))}
        </span>
        <IconifyIcon icon="solar:calculator-minimalistic-broken" className="text-muted fs-14" />
      </button>
    </OverlayTrigger>
  )
}

export default GrnLineCostBreakdown
