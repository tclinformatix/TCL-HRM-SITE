'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardBody, CardHeader, Table, Badge, Row, Col, Spinner, Alert } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { purchaseOrderApi } from '../utils/purchaseOrderApi'
import { formatAmount } from '@/utils/numberFormatter'

const fmt = (v) => formatAmount(Number(v || 0))

const voucherHref = (id, companyId) =>
  `/accounting/voucher-details/${id}/?comp=${companyId || ''}`

/**
 * PO Accounting panel — the full procurement→accounting trail for a PO: each GRN and
 * its (draft/posted) voucher, each Vendor Bill and its posted voucher, and aggregate
 * payment progress. Read-only; every voucher opens in a new tab.
 */
const PurchaseOrderAccountingPanel = ({ poId, companyId }) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!poId) return
    setLoading(true)
    setError('')
    try {
      const res = await purchaseOrderApi.getAccountingSummary(poId)
      setData(res?.data ?? res)
    } catch (e) {
      setError(e.message || 'Failed to load accounting summary')
    } finally {
      setLoading(false)
    }
  }, [poId])

  useEffect(() => { load() }, [load])

  const VoucherLink = ({ id, label, status }) =>
    id ? (
      <span className="d-inline-flex align-items-center gap-1">
        <Link href={voucherHref(id, companyId)} className="text-primary fw-semibold font-monospace fs-13" target="_blank" rel="noopener noreferrer">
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

  return (
    <Card className="border">
      <CardHeader className="py-2 border-bottom">
        <span className="d-flex align-items-center gap-2 fs-14 fw-medium">
          <IconifyIcon icon="solar:wallet-money-broken" className="fs-18 text-primary" />
          Accounting
        </span>
      </CardHeader>
      <CardBody>
        {error && <Alert variant="danger" className="py-2">{error}</Alert>}
        {loading ? (
          <div className="text-center py-4"><Spinner animation="border" size="sm" /></div>
        ) : (
          <>
            {/* Payment progress */}
            {data?.payment_progress && (
              <Row className="g-2 mb-3">
                {[
                  ['Total Payable', data.payment_progress.total_payable_base, 'text-dark'],
                  ['Billed', data.payment_progress.billed_amount, 'text-info'],
                  ['Settled', data.payment_progress.settled_amount, 'text-success'],
                  ['Outstanding', data.payment_progress.outstanding, 'text-danger'],
                ].map(([label, val, cls]) => (
                  <Col key={label} xs={6} md={3}>
                    <div className="border rounded p-2 text-center">
                      <div className="text-muted small">{label}</div>
                      <div className={`fw-bold ${cls}`}>{fmt(val)}</div>
                    </div>
                  </Col>
                ))}
              </Row>
            )}

            {/* GRNs */}
            <div className="mb-3">
              <div className="fw-semibold small mb-1 text-muted">Goods Receipts &amp; Vouchers</div>
              <div className="table-responsive">
                <Table size="sm" className="align-middle mb-0 table-bordered">
                  <thead className="bg-light-subtle">
                    <tr>
                      <th>GRN No</th><th>Status</th><th className="text-end">Value</th><th>Voucher</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data?.grns || []).map((g) => (
                      <tr key={g.grn_id}>
                        <td className="font-monospace small">{g.grn_no}</td>
                        <td><Badge bg="light" text="dark">{g.status}</Badge></td>
                        <td className="text-end">{fmt(g.grn_value_base)}</td>
                        <td><VoucherLink id={g.journal_entry_id} label={g.journal_doc_no || 'Draft voucher'} status={g.journal_status} /></td>
                      </tr>
                    ))}
                    {(data?.grns || []).length === 0 && (
                      <tr><td colSpan={4} className="text-center text-muted py-2">No goods receipts yet.</td></tr>
                    )}
                  </tbody>
                </Table>
              </div>
            </div>

            {/* Vendor Bills */}
            <div>
              <div className="fw-semibold small mb-1 text-muted">Vendor Bills &amp; Vouchers</div>
              <div className="table-responsive">
                <Table size="sm" className="align-middle mb-0 table-bordered">
                  <thead className="bg-light-subtle">
                    <tr>
                      <th>Bill No</th><th>Invoice No</th><th>Payment</th>
                      <th className="text-end">Payable</th><th className="text-end">Settled</th><th>Voucher</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data?.vendor_bills || []).map((b) => (
                      <tr key={b.bill_id}>
                        <td className="font-monospace small">{b.bill_no}</td>
                        <td className="small">{b.supplier_invoice_no}</td>
                        <td><Badge bg="light" text="dark">{b.payment_status}</Badge></td>
                        <td className="text-end">{fmt(b.total_payable_base)}</td>
                        <td className="text-end">{fmt(b.settled_amount)}</td>
                        <td><VoucherLink id={b.journal_entry_id} label={b.journal_doc_no} status="POSTED" /></td>
                      </tr>
                    ))}
                    {(data?.vendor_bills || []).length === 0 && (
                      <tr><td colSpan={6} className="text-center text-muted py-2">No vendor bills yet.</td></tr>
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

export default PurchaseOrderAccountingPanel
