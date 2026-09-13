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
 * The breakdown mirrors `recalculate_po_totals` on the backend — note that AIT is
 * *withheld*, so it is subtracted rather than added:
 *   grand_total = subtotal + VAT - AIT - discount + other charges
 */
const PurchaseOrderFinancialSummary = ({ record }) => {
  const currency = record?.purchase_currency_code || ''

  const { subtotal, vat, ait, discount, others, grandTotal, taxNet } = useMemo(() => {
    const subtotal = num(record?.subtotal)
    const vat = num(record?.value_added_tax_amount)
    const ait = num(record?.advance_income_tax_amount)
    const discount = num(record?.discount_amount)
    const others = num(record?.others_additional_particulars_amount)
    return {
      subtotal,
      vat,
      ait,
      discount,
      others,
      grandTotal: num(record?.grand_total),
      taxNet: vat - ait,
    }
  }, [record])

  const othersLabel = record?.others_additional_particulars || 'Other Charges'

  const money = (value) => `${currency} ${formatAmount(value)}`.trim()

  const rows = [
    { label: 'Subtotal', value: subtotal, sign: '' },
    { label: `Add: VAT (${formatAmount(record?.value_added_tax_percentage || 0)}%)`, value: vat, sign: '+' },
    { label: `Less: AIT withheld (${formatAmount(record?.advance_income_tax_percentage || 0)}%)`, value: ait, sign: '−' },
    { label: 'Less: Discount', value: discount, sign: '−' },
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
              <PoStat label="Subtotal" value={money(subtotal)} sub="Sum of line gross amounts" />
              <PoStat
                label="Net tax"
                value={money(taxNet)}
                sub={`VAT ${formatAmount(vat)} − AIT ${formatAmount(ait)}`}
              />
            </PoStatStrip>

            <PoStatStrip>
              <PoStat
                label="Discount & charges"
                value={money(others - discount)}
                sub={`${othersLabel} − discount`}
              />
              <PoStat
                label="Grand total"
                value={money(grandTotal)}
                sub={`Payable in ${currency || 'purchase currency'}`}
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
