'use client'

/**
 * Settling an employee-paid purchase.
 *
 * The shops were paid cash at the counter, so there is no payable and no vendor
 * bill to show. What there is instead is a running balance on the employee
 * purchase account: an advance debits it, each receipt credits it, a
 * reimbursement debits it again, and returned change credits it. Settled means
 * that balance is zero — which is what this panel exists to show.
 *
 * Replaces the vendor accounting panel while the purchase is employee-settled.
 */

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Alert, Badge, Card, CardBody, CardHeader, Col, Row, Spinner, Table } from 'react-bootstrap'

import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'

import { purchaseOrderApi } from '../utils/purchaseOrderApi'

const fmt = (value) => formatAmount(Number(value || 0))

const voucherHref = (id, companyId) => `/accounting/voucher-details/${id}/?comp=${companyId || ''}`

const VoucherLink = ({ id, label, status, companyId }) =>
  id ? (
    <span className="d-inline-flex align-items-center gap-1">
      <Link
        href={voucherHref(id, companyId)}
        className="text-primary fw-semibold font-monospace fs-13"
        target="_blank"
        rel="noopener noreferrer"
      >
        {label || 'View'}
      </Link>
      {status && (
        <Badge bg={status === 'POSTED' ? 'success' : 'secondary'} className="fs-11">
          {status === 'DRAFT' ? 'Draft' : status}
        </Badge>
      )}
    </span>
  ) : (
    <span className="text-muted small">—</span>
  )

/** The one sentence that says where the settlement stands. */
const BalanceBanner = ({ balance, employeeName }) => {
  if (!balance) {
    return (
      <Alert variant="warning" className="py-2 fs-13 mb-3">
        No employee purchase account is configured for this company, so the balance
        cannot be shown. Set it on the Procurement Accounting Config.
      </Alert>
    )
  }
  const amount = fmt(balance.amount_to_settle)
  if (balance.company_owes_employee) {
    return (
      <Alert variant="danger" className="py-2 fs-13 mb-3 d-flex align-items-center gap-2">
        <IconifyIcon icon="solar:arrow-up-broken" />
        <span>
          The company owes <b>{employeeName || 'the buyer'}</b> {amount}. Reimburse them to settle.
        </span>
      </Alert>
    )
  }
  if (balance.employee_holds_advance) {
    return (
      <Alert variant="info" className="py-2 fs-13 mb-3 d-flex align-items-center gap-2">
        <IconifyIcon icon="solar:wallet-broken" />
        <span>
          <b>{employeeName || 'The buyer'}</b> still holds an advance of {amount}. Take it back
          to settle, or let the next purchase use it.
        </span>
      </Alert>
    )
  }
  return (
    <Alert variant="success" className="py-2 fs-13 mb-3 d-flex align-items-center gap-2">
      <IconifyIcon icon="solar:check-circle-broken" />
      <span>Settled — nothing is owed either way.</span>
    </Alert>
  )
}

const PurchaseOrderEmployeeSettlementPanel = ({
  poId,
  companyId,
  onGiveAdvance,
  onReimburse,
  onReceiveGoods,
  refreshToken,
}) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!poId) return
    setLoading(true)
    setError('')
    try {
      const response = await purchaseOrderApi.getEmployeeSettlement(poId)
      setData(response?.data ?? response)
    } catch (loadError) {
      setError(loadError.message || 'Failed to load the settlement.')
    } finally {
      setLoading(false)
    }
  }, [poId])

  useEffect(() => { load() }, [load, refreshToken])

  const employeeName = data?.settlement_employee?.employee_full_name
  const balance = data?.employee_balance

  return (
    <Card className="border">
      <CardHeader className="py-2 border-bottom d-flex justify-content-between align-items-center flex-wrap gap-2">
        <span className="d-flex align-items-center gap-2 fs-14 fw-medium">
          <IconifyIcon icon="solar:wallet-money-broken" className="fs-18 text-primary" />
          Settlement with {employeeName || 'the buyer'}
        </span>
        <div className="d-flex align-items-center gap-2">
          {onReceiveGoods && (
            <Button variant="outline-secondary" size="sm" onClick={onReceiveGoods}>
              <IconifyIcon icon="solar:box-broken" className="me-1" />
              Receive goods
            </Button>
          )}
          {onGiveAdvance && (
            <Button variant="outline-primary" size="sm" onClick={() => onGiveAdvance(data)}>
              <IconifyIcon icon="solar:hand-money-broken" className="me-1" />
              Give advance
            </Button>
          )}
          {onReimburse && (
            <Button variant="primary" size="sm" onClick={() => onReimburse(data)}>
              <IconifyIcon icon="solar:card-send-broken" className="me-1" />
              Reimburse
            </Button>
          )}
        </div>
      </CardHeader>
      <CardBody>
        {error && <Alert variant="danger" className="py-2">{error}</Alert>}
        {loading ? (
          <div className="text-center py-4"><Spinner animation="border" size="sm" /></div>
        ) : (
          <>
            <BalanceBanner balance={balance} employeeName={employeeName} />

            {balance && (
              <Row className="g-2 mb-3">
                {[
                  ['Purchase total', data?.grand_total, 'text-dark'],
                  ['Paid out to buyer', balance.total_debit, 'text-info'],
                  ['Credited from purchases', balance.total_credit, 'text-success'],
                  [
                    balance.company_owes_employee ? 'Owed to buyer' : 'Advance held',
                    balance.amount_to_settle,
                    balance.company_owes_employee ? 'text-danger' : 'text-dark',
                  ],
                ].map(([label, value, cls]) => (
                  <Col key={label} xs={6} md={3}>
                    <div className="border rounded p-2 text-center">
                      <div className="text-muted small">{label}</div>
                      <div className={`fw-bold ${cls}`}>{fmt(value)}</div>
                    </div>
                  </Col>
                ))}
              </Row>
            )}

            {/* Per shop bill */}
            <div className="mb-3">
              <div className="fw-semibold small mb-1 text-muted">Shop bills on this purchase</div>
              <div className="table-responsive">
                <Table size="sm" className="align-middle mb-0 table-bordered">
                  <thead className="bg-light-subtle">
                    <tr>
                      <th>Shop</th>
                      <th>Challan / Invoice</th>
                      <th>Date</th>
                      <th className="text-center">Items</th>
                      <th className="text-end">Ordered</th>
                      <th className="text-end">VAT</th>
                      <th className="text-end">Received</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data?.shop_bills || []).map((bill) => (
                      <tr key={bill.id}>
                        <td>
                          {bill.shop}
                          {bill.is_local_shop && (
                            <Badge bg="light" text="dark" className="ms-1 fs-11">Local shop</Badge>
                          )}
                        </td>
                        <td className="font-monospace small">
                          {bill.challan_no || bill.invoice_no || '—'}
                        </td>
                        <td className="small">{bill.challan_date || '—'}</td>
                        <td className="text-center">{bill.line_count}</td>
                        <td className="text-end">{fmt(bill.ordered_total)}</td>
                        <td className="text-end">{fmt(bill.value_added_tax_amount)}</td>
                        <td className="text-end">
                          {fmt(bill.received_total)}
                          {bill.fully_received && (
                            <IconifyIcon icon="solar:check-circle-broken" className="text-success ms-1" />
                          )}
                        </td>
                      </tr>
                    ))}
                    {(data?.shop_bills || []).length === 0 && (
                      <tr><td colSpan={7} className="text-center text-muted py-2">No shop bills recorded.</td></tr>
                    )}
                  </tbody>
                </Table>
              </div>
            </div>

            {/* Receipts and their vouchers */}
            <div className="mb-3">
              <div className="fw-semibold small mb-1 text-muted">Goods receipts &amp; vouchers</div>
              <div className="table-responsive">
                <Table size="sm" className="align-middle mb-0 table-bordered">
                  <thead className="bg-light-subtle">
                    <tr><th>GRN No</th><th>Status</th><th>Date</th><th>Voucher</th></tr>
                  </thead>
                  <tbody>
                    {(data?.vouchers || []).map((row) => (
                      <tr key={row.grn_id}>
                        <td className="font-monospace small">{row.grn_no}</td>
                        <td><Badge bg="light" text="dark">{row.grn_status}</Badge></td>
                        <td className="small">{row.voucher_date || '—'}</td>
                        <td>
                          <VoucherLink
                            id={row.journal_entry_id}
                            label={row.voucher_no || 'Draft voucher'}
                            status={row.voucher_status}
                            companyId={companyId}
                          />
                        </td>
                      </tr>
                    ))}
                    {(data?.vouchers || []).length === 0 && (
                      <tr><td colSpan={4} className="text-center text-muted py-2">Nothing received yet.</td></tr>
                    )}
                  </tbody>
                </Table>
              </div>
            </div>

            {/* Payments against this purchase */}
            <div>
              <div className="fw-semibold small mb-1 text-muted">
                Payments against this purchase
                <span className="fw-normal"> — traceability only; the balance above is the settlement.</span>
              </div>
              <div className="table-responsive">
                <Table size="sm" className="align-middle mb-0 table-bordered">
                  <thead className="bg-light-subtle">
                    <tr><th>Payment No</th><th>Date</th><th>Method</th><th>Status</th><th className="text-end">Amount</th></tr>
                  </thead>
                  <tbody>
                    {(data?.payments || []).map((payment) => (
                      <tr key={payment.id}>
                        <td className="font-monospace small">{payment.payment_no}</td>
                        <td className="small">{payment.payment_date}</td>
                        <td className="small">{payment.payment_method}</td>
                        <td><Badge bg="light" text="dark">{payment.status}</Badge></td>
                        <td className="text-end">{fmt(payment.amount)}</td>
                      </tr>
                    ))}
                    {(data?.payments || []).length === 0 && (
                      <tr><td colSpan={5} className="text-center text-muted py-2">No payments yet.</td></tr>
                    )}
                  </tbody>
                </Table>
              </div>
            </div>
          </>
        )}
      </CardBody>
    </Card>
  )
}

export default PurchaseOrderEmployeeSettlementPanel
