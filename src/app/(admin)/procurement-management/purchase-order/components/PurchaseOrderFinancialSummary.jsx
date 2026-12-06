'use client'

import { useMemo } from 'react'
import { Alert, Card, CardBody, CardHeader, Col, OverlayTrigger, Row, Tooltip } from 'react-bootstrap'

import { formatAmount } from '@/utils/numberFormatter'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { guideAnchor } from '@/core'
import { PoStat, PoStatStrip } from './PoStat'
import { TotalsWaterfall, buildWaterfallRows } from './PoCalculationParts'
import { adjustmentTotals, formatPct, grandTotalFrom, rateMix, round3, sameRate } from '../utils/poCalculations'

const num = (value) => {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

/**
 * Financial summary for a purchase order, built from the figures the backend stores
 * (`recalculate_po_totals`) — the same ones the PDF and Excel exports print:
 *
 *   lines total = subtotal − Σ line discounts + Σ line VAT − Σ line AIT   (= Σ line_total; tax on the discounted value)
 *   grand total = lines total + Σ added adjustments − Σ deducted adjustments
 *
 * The header VAT % / AIT % are defaults for new lines only. They are deliberately NOT
 * applied again here; doing so double-counted tax and disagreed with the stored grand total.
 */
const PurchaseOrderFinancialSummary = ({ record, items = [] }) => {
  const currency = record?.purchase_currency_code || ''
  const money = (value) => `${currency} ${formatAmount(value)}`.trim()

  const t = useMemo(() => {
    const gross = num(record?.subtotal)
    const vat = num(record?.value_added_tax_amount)
    const ait = num(record?.advance_income_tax_amount)
    // Header discount_amount is Σ line discounts; PO-level deductions are adjustment rows.
    const lineDiscount = num(record?.discount_amount)
    const adjustments = record?.adjustments || []
    const { added, deducted } = adjustmentTotals(adjustments)
    const linesTotal = round3(gross + vat - ait - lineDiscount)
    const grandTotal = num(record?.grand_total)
    return {
      gross,
      vat,
      ait,
      discount: lineDiscount,
      adjustments,
      added,
      deducted,
      linesTotal,
      grandTotal,
      effectiveVatPct: gross - lineDiscount > 0 ? (vat / (gross - lineDiscount)) * 100 : 0,
      effectiveAitPct: gross - lineDiscount > 0 ? (ait / (gross - lineDiscount)) * 100 : 0,
      // Guards against a stale page or a total that was never recalculated.
      linesMismatch: items.length > 0
        && Math.abs(items.reduce((s, i) => s + num(i.line_total), 0) - linesTotal) > 0.001 * items.length,
      grandMismatch: Math.abs(grandTotalFrom(linesTotal, adjustments) - grandTotal) > 0.001,
    }
  }, [record, items])

  const defaultVat = num(record?.default_value_added_tax_percentage)
  const defaultAit = num(record?.default_advance_income_tax_percentage)
  const vatMix = useMemo(() => rateMix(items, 'value_added_tax_percentage'), [items])
  const aitMix = useMemo(() => rateMix(items, 'advance_income_tax_percentage'), [items])

  // Everything the PO is worth before deductions, and where it ends up. The identity
  //   gross + VAT + added adjustments = payable to supplier + AIT withheld + discounts & deductions
  // holds by construction, so the bar always adds to 100%.
  const totalDiscounts = t.discount + t.deducted
  const composition = [
    { key: 'payable', label: 'Payable to supplier', value: t.grandTotal, color: 'var(--bs-primary)' },
    { key: 'ait', label: 'AIT withheld (to tax authority)', value: t.ait, color: 'var(--bs-warning)' },
    { key: 'disc', label: 'Discounts & deductions', value: totalDiscounts, color: 'var(--bs-success)' },
  ]
  const compositionBase = composition.reduce((s, c) => s + c.value, 0)
  const showComposition = compositionBase > 0 && composition.every((c) => c.value >= 0)

  return (
    <Card className="border" {...guideAnchor('purchase-order/detail.summary')}>
      <CardHeader className="py-2 border-bottom d-flex align-items-center gap-2">
        <IconifyIcon icon="solar:wallet-money-broken" className="text-primary fs-18" />
        <h6 className="mb-0 fs-14">Financial Summary</h6>
      </CardHeader>
      <CardBody className="p-3">
        {(t.linesMismatch || t.grandMismatch) && (
          <Alert variant="warning" className="py-2 fs-12 d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:danger-triangle-broken" className="fs-16" />
            Stored totals don&apos;t match the line items. Reload the page; if it persists, re-save any line
            item to trigger a recalculation.
          </Alert>
        )}

        <Row className="g-4 align-items-stretch">
          <Col md={12} lg={6}>
            <PoStatStrip className="mb-3">
              <PoStat label="Net payable" value={money(t.grandTotal)} sub="Payable to supplier" tone="primary" />
              <PoStat label="Subtotal after VAT" value={money(round3(t.gross - t.discount + t.vat))} sub="Taxable value + VAT" />
              <PoStat label="Input VAT" value={money(t.vat)} sub={`Effective ${formatPct(t.effectiveVatPct)} of the discounted value`} />
              <PoStat label="AIT withheld" value={money(t.ait)} sub={`Effective ${formatPct(t.effectiveAitPct)} of the discounted value`} />
            </PoStatStrip>

            {showComposition && (
              <div className="mb-3 mt-3">
                <div className="text-muted text-uppercase mb-1" style={{ fontSize: '0.66rem', letterSpacing: '0.06em' }}>
                  Where the money goes
                </div>
                <div className="d-flex rounded overflow-hidden" style={{ height: 10 }}>
                  {composition.filter((c) => c.value > 0).map((c) => (
                    <OverlayTrigger
                      key={c.key}
                      placement="top"
                      overlay={<Tooltip>{c.label}: {money(c.value)} ({((c.value / compositionBase) * 100).toFixed(1)}%)</Tooltip>}
                    >
                      <div style={{ width: `${(c.value / compositionBase) * 100}%`, background: c.color }} />
                    </OverlayTrigger>
                  ))}
                </div>
                <div className="d-flex flex-wrap gap-3 mt-2 fs-12">
                  {composition.map((c) => (
                    <span key={c.key} className="d-inline-flex align-items-center gap-1">
                      <span className="rounded-circle d-inline-block" style={{ width: 8, height: 8, background: c.color }} />
                      <span className="text-muted">{c.label}</span>
                      <span className="fw-semibold font-monospace">{formatAmount(c.value)}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {items.length > 0 && (
              <div className="border rounded p-2 fs-12">
                <div className="text-muted text-uppercase mb-2" style={{ fontSize: '0.66rem', letterSpacing: '0.06em' }}>
                  Rates used on lines
                </div>
                <RateReconciliation kind="VAT" defaultRate={defaultVat} mix={vatMix} total={items.length} />
                <RateReconciliation kind="AIT" defaultRate={defaultAit} mix={aitMix} total={items.length} />
                <div className="text-muted mt-1" style={{ fontSize: '0.68rem' }}>
                  The PO default only pre-fills new lines. Totals always use each line&apos;s own rate.
                </div>
              </div>
            )}
          </Col>

          <Col md={12} lg={6}>
            <TotalsWaterfall
              currency={currency}
              rows={buildWaterfallRows(t, { emptyAdjustmentsHint: 'None — add charges or deductions from Edit' })}
            />
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

const RateReconciliation = ({ kind, defaultRate, mix, total }) => {
  const matching = mix.find((m) => sameRate(m.rate, defaultRate))?.count || 0
  const allMatch = matching === total
  return (
    <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
      <span className="fw-semibold" style={{ minWidth: 30 }}>{kind}</span>
      <span className="text-muted">default {formatPct(defaultRate)}</span>
      <IconifyIcon icon="solar:arrow-right-broken" className="text-muted" />
      {allMatch ? (
        <span className="badge bg-success-subtle text-success fw-medium">
          <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
          all {total} line{total === 1 ? '' : 's'} match
        </span>
      ) : (
        mix.map((m) => (
          <span
            key={m.rate}
            className={`badge fw-medium font-monospace ${sameRate(m.rate, defaultRate)
              ? 'bg-light text-muted border'
              : 'bg-warning-subtle text-warning-emphasis border border-warning-subtle'}`}
          >
            {formatPct(m.rate)} × {m.count}
          </span>
        ))
      )}
    </div>
  )
}

export default PurchaseOrderFinancialSummary
