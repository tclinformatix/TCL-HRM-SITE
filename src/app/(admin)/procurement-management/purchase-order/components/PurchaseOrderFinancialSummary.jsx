'use client'

import { useMemo } from 'react'
import { Card, CardBody, CardHeader, Col, Row, Table } from 'react-bootstrap'

import { formatAmount } from '@/utils/numberFormatter'
import { PoStat, PoStatStrip } from './PoStat'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const num = (value) => {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

/**
 * Financial summary for a purchase order.
 *
 * Line-level amounts come straight from the backend (`recalculate_po_totals`):
 *   lines_total = subtotal + line VAT - line AIT - line discounts   (= Σ line_total)
 *
 * The header VAT / AIT percentages are then applied on top of lines_total. AIT is
 * *withheld*, so it is subtracted rather than added:
 *   grand_total = lines_total + header VAT - header AIT - additional discount + other charges
 *
 * `discount_amount` on the header is line discounts + additional discount, so the
 * line-level share is derived by removing `additional_discount_amount`.
 */
const PurchaseOrderFinancialSummary = ({ record }) => {
  const currency = record?.purchase_currency_code || ''

  const {
    subtotal, lineVat, lineAit, lineDiscount, additionalDiscount, linesTotal, vatPct, aitPct, headerVat, headerAit,
    others, grandTotal, taxNet,
  } = useMemo(() => {
    const subtotal = num(record?.subtotal)
    const lineVat = num(record?.value_added_tax_amount)
    const lineAit = num(record?.advance_income_tax_amount)
    const discount = num(record?.discount_amount)
    const additionalDiscount = num(record?.additional_discount_amount)
    const lineDiscount = discount - additionalDiscount
    const others = num(record?.others_additional_particulars_amount)
    const linesTotal = subtotal + lineVat - lineAit - lineDiscount
    const vatPct = num(record?.value_added_tax_percentage)
    const aitPct = num(record?.advance_income_tax_percentage)
    const headerVat = (linesTotal * vatPct) / 100
    const headerAit = (linesTotal * aitPct) / 100
    return {
      subtotal,
      lineVat,
      lineAit,
      lineDiscount,
      additionalDiscount,
      linesTotal,
      vatPct,
      aitPct,
      headerVat,
      headerAit,
      others,
      grandTotal: linesTotal + headerVat - headerAit - additionalDiscount + others,
      taxNet: lineVat - lineAit,
    }
  }, [record])

  const othersLabel = record?.others_additional_particulars || 'Other Charges'

  const money = (value) => `${currency} ${formatAmount(value)}`.trim()

  const rows = [
    { label: 'Lines Total', value: linesTotal, sign: '' },
    { label: `Add: VAT (${formatAmount(vatPct)}%)`, value: headerVat, sign: '+' },
    { label: `Less: AIT withheld (${formatAmount(aitPct)}%)`, value: headerAit, sign: '−' },
    { label: 'Less: Additional discount', value: additionalDiscount, sign: '−' },
    { label: `Add: ${othersLabel}`, value: others, sign: '+' },
  ]

  return (
    <Card className='border'>
      <CardHeader className="py-2 border-bottom d-flex align-items-center gap-2">
        <IconifyIcon icon="solar:wallet-money-broken" className="text-primary fs-18" />
        <h6 className="mb-0 fs-14">Financial Summary</h6>
      </CardHeader>
      <CardBody className="p-3">
        <Row className="g-4 align-items-stretch">
          <Col md={12} lg={6}>
            <PoStatStrip className="mb-3">
              <PoStat label="Subtotal" value={money(subtotal)} sub="Sum of Line Gross Amounts" />
              <PoStat
                label="Net tax"
                value={money(taxNet)}
                sub={`VAT ${formatAmount(lineVat)} − AIT ${formatAmount(lineAit)}`}
              />
            </PoStatStrip>

            <PoStatStrip>
              <PoStat
                label="Line discounts"
                value={money(lineDiscount)}
                sub="Sum of Line Item Discounts"
              />
              <PoStat
                label="Lines total"
                value={money(linesTotal)}
                sub="Subtotal + Net Tax − Line Discounts"
                tone="primary"
              />
            </PoStatStrip>
          </Col>
          
          <Col md={12} lg={6}>
            <div className="w-100 table-responsive-sm">
              <Table size="sm" borderless className="mb-0 fs-13">
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.label}>
                      <td className="text-muted ps-0">{row.label}</td>
                      <td className="text-end fw-semibold font-monospace pe-0 text-nowrap">
                        {row.sign && row.value !== 0 ? `${row.sign} ` : ''}
                        {money(row.value)}
                      </td>
                    </tr>
                  ))}
                  <tr className="border-top">
                    <td className="fw-bold ps-0 pt-2">Grand Total</td>
                    <td className="text-end fw-bold font-monospace pe-0 pt-2 fs-15 text-primary text-nowrap">
                      {money(grandTotal)}
                    </td>
                  </tr>
                </tbody>
              </Table>
            </div>
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default PurchaseOrderFinancialSummary
