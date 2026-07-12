'use client'

import { useState, useEffect, useCallback } from 'react'
import Button from '@/components/ui/AppButton';
import { Row, Col, Card, CardBody, CardHeader, Badge, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import LoadingComponent from '@/components/ui/LoadingComponent'
import ReceiptActionModal from '../modals/ReceiptActionModal'
import { receiptApi } from '../utils/receiptApi'
import { fmt, STATUS_COLORS, allowedActions } from '../utils/helper'

const Field = ({ label, children }) => (
  <Col md={3} className="mb-3">
    <div className="text-muted small">{label}</div>
    <div className="fw-semibold">{children ?? '—'}</div>
  </Col>
)

/**
 * Receipt detail — header, lifecycle actions (maker-checker approve/reject/post),
 * AR allocations, the bank/cheque cash leg, and the status history trail.
 */
const ReceiptDetail = ({ receiptId, uiPermissions, showAlert, onBack }) => {
  const [receipt, setReceipt] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [action, setAction] = useState(null)

  const fetchReceipt = useCallback(async () => {
    try {
      setLoading(true)
      const res = await receiptApi.receipts.get(receiptId)
      setReceipt(res?.data ?? res)
    } catch (e) {
      showAlert(`Failed to load receipt: ${e.message}`, 'danger')
    } finally {
      setLoading(false)
    }
  }, [receiptId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetchReceipt() }, [fetchReceipt])

  const runSimpleAction = async (key) => {
    try {
      setBusy(true)
      await receiptApi.receipts[key](receipt.id)
      showAlert('Done', 'success')
      await fetchReceipt()
    } catch (e) {
      showAlert(e.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const handleAction = (act) => {
    if (act.needs) setAction({
 receipt,
...act 
})
    else runSimpleAction(act.key)
  }

  if (loading) return <LoadingComponent subName="Accounting" title="Receipt" message="Loading receipt…" />
  if (!receipt) return <div className="p-4 text-muted">Receipt not found.</div>

  const acts = uiPermissions.canUpdate ? allowedActions(receipt) : []
  const bank = receipt.bank_transaction_info
  const cheque = receipt.cheque_info || receipt.incoming_cheque_info
  const allocations = receipt.allocations || []
  const history = receipt.status_history || []

  return (
    <div className="p-3">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div className="d-flex align-items-center gap-2">
          <Button variant="soft-secondary" size="sm" onClick={onBack}>
            <IconifyIcon icon="solar:arrow-left-broken" className="" /> Back
          </Button>
          <h5 className="mb-0">{receipt.receipt_no}</h5>
          <Badge bg={STATUS_COLORS[receipt.status] || 'secondary'}>{receipt.status_display || receipt.status}</Badge>
        </div>
        <div className="d-flex gap-1 flex-wrap">
          {acts.map((a) => (
            <Button key={a.key} variant={a.variant} size="sm" disabled={busy} onClick={() => handleAction(a)}>
              <IconifyIcon icon={a.icon} className="" />{a.label}
            </Button>
          ))}
        </div>
      </div>

      <Row>
        <Col xl={8}>
          <Card className="mb-3">
            <CardHeader className="py-2 border-bottom"><span className="fw-medium">Receipt details</span></CardHeader>
            <CardBody>
              <Row>
                <Field label="Type">{receipt.receipt_type_display || receipt.receipt_type}</Field>
                <Field label="Method">{receipt.receipt_method_display || receipt.receipt_method}</Field>
                <Field label="Payer">{receipt.payer_name || '—'}</Field>
                <Field label="Date">{receipt.receipt_date}</Field>
                <Field label="Amount">{fmt(receipt.amount)}</Field>
                <Field label="Allocated">{fmt(receipt.allocated_total)}</Field>
                <Field label="Unapplied">{fmt(receipt.unapplied_amount)}</Field>
                <Field label="Rejection reason">{receipt.rejection_reason || '—'}</Field>
              </Row>
            </CardBody>
          </Card>

          <Card className="mb-3">
            <CardHeader className="py-2 border-bottom"><span className="fw-medium">AR allocations</span></CardHeader>
            <CardBody className="p-0">
              {allocations.length === 0 ? (
                <div className="p-3 text-muted">No allocations — the full amount credits the AR control / advance account.</div>
              ) : (
                <Table className="align-middle mb-0">
                  <thead className="bg-light-subtle">
                    <tr><th>Reference</th><th className="text-end" style={{ width: 160 }}>Allocated</th></tr>
                  </thead>
                  <tbody>
                    {allocations.map((a) => (
                      <tr key={a.id}>
                        <td>{a.reference || a.target_object_id || '—'}</td>
                        <td className="text-end fw-semibold">{fmt(a.allocated_amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </CardBody>
          </Card>

          <Card className="mb-3">
            <CardHeader className="py-2 border-bottom"><span className="fw-medium">Bank cash leg</span></CardHeader>
            <CardBody>
              {bank ? (
                <div className="d-flex align-items-center gap-3 flex-wrap">
                  <span><span className="text-muted">Txn:</span> <strong>{bank.txn_no}</strong></span>
                  <Badge bg="info">{bank.txn_type}</Badge>
                  <Badge bg={bank.status === 'POSTED' ? 'success' : 'secondary'}>{bank.status}</Badge>
                  <span><span className="text-muted">Amount:</span> {fmt(bank.amount)}</span>
                </div>
              ) : cheque ? (
                <div className="d-flex align-items-center gap-3 flex-wrap">
                  <span><span className="text-muted">Cheque:</span> <strong>{cheque.cheque_number}</strong></span>
                  <Badge bg="secondary">{cheque.status}</Badge>
                  <span><span className="text-muted">Amount:</span> {fmt(cheque.amount)}</span>
                  <span className="text-muted small">Bank moves when the cheque clears.</span>
                </div>
              ) : (
                <span className="text-muted">No bank transaction yet — the cash leg posts when the receipt is posted.</span>
              )}
            </CardBody>
          </Card>
        </Col>

        <Col xl={4}>
          <Card className="mb-3">
            <CardHeader className="py-2 border-bottom"><span className="fw-medium">Status history</span></CardHeader>
            <CardBody className="p-0">
              {history.length === 0 ? (
                <div className="p-3 text-muted">No history yet.</div>
              ) : (
                <Table className="align-middle mb-0" size="sm">
                  <tbody>
                    {history.map((h, i) => (
                      <tr key={h.id || i}>
                        <td>
                          <Badge bg={STATUS_COLORS[h.to_status] || 'secondary'}>{h.to_status_display || h.to_status}</Badge>
                          {h.action_note ? <div className="small text-muted mt-1">{h.action_note}</div> : null}
                        </td>
                        <td className="text-end small text-muted">{h.acted_at}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <ReceiptActionModal
        action={action}
        onHide={() => setAction(null)}
        onDone={() => { setAction(null); fetchReceipt() }}
        showAlert={showAlert}
      />
    </div>
  )
}

export default ReceiptDetail
