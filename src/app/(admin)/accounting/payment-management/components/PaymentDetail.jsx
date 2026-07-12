'use client'

import { useState, useEffect, useCallback } from 'react'
import Button from '@/components/ui/AppButton';
import { Row, Col, Card, CardBody, CardHeader, Badge, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import LoadingComponent from '@/components/ui/LoadingComponent'
import PaymentTrace from './PaymentTrace'
import PaymentActionModal from '../modals/PaymentActionModal'
import { paymentApi } from '../utils/paymentApi'
import { fmt, STATUS_COLORS, allowedActions } from '../utils/helper'

const Field = ({ label, children }) => (
  <Col md={3} className="mb-3">
    <div className="text-muted small">{label}</div>
    <div className="fw-semibold">{children ?? '—'}</div>
  </Col>
)

/**
 * Payment detail — header, lifecycle actions, source-document trace per allocation,
 * the bank/cheque cash leg, and the dynamic signatory approval chain (SignatoryCard).
 */
const PaymentDetail = ({ paymentId, uiPermissions, showAlert, onBack }) => {
  const [payment, setPayment] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [action, setAction] = useState(null)

  const fetchPayment = useCallback(async () => {
    try {
      setLoading(true)
      const res = await paymentApi.payments.get(paymentId)
      setPayment(res?.data ?? res)
    } catch (e) {
      showAlert(`Failed to load payment: ${e.message}`, 'danger')
    } finally {
      setLoading(false)
    }
  }, [paymentId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetchPayment() }, [fetchPayment])

  const runSimpleAction = async (key) => {
    try {
      setBusy(true)
      await paymentApi.payments[key](payment.id)
      showAlert('Done', 'success')
      await fetchPayment()
    } catch (e) {
      showAlert(e.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const handleAction = (act) => {
    if (act.needs) setAction({
 payment,
...act 
})
    else runSimpleAction(act.key)
  }

  if (loading) return <LoadingComponent subName="Accounting" title="Payment" message="Loading payment…" />
  if (!payment) return <div className="p-4 text-muted">Payment not found.</div>

  const acts = uiPermissions.canUpdate ? allowedActions(payment) : []
  const bank = payment.bank_transaction_info
  const cheque = payment.cheque_info
  const allocations = payment.allocations || []

  return (
    <div className="p-3">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div className="d-flex align-items-center gap-2">
          <Button variant="soft-secondary" size="sm" onClick={onBack}>
            <IconifyIcon icon="solar:arrow-left-broken" className="" /> Back
          </Button>
          <h5 className="mb-0">{payment.payment_no}</h5>
          <Badge bg={STATUS_COLORS[payment.status] || 'secondary'}>{payment.status_display || payment.status}</Badge>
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
            <CardHeader className="py-2 border-bottom"><span className="fw-medium">Payment details</span></CardHeader>
            <CardBody>
              <Row>
                <Field label="Type">{payment.payment_type}</Field>
                <Field label="Method">{payment.payment_method}</Field>
                <Field label="Payee">{payment.payee_name || '—'}</Field>
                <Field label="Date">{payment.payment_date}</Field>
                <Field label="Amount">{fmt(payment.amount)}</Field>
                <Field label="Allocated">{fmt(payment.allocated_total)}</Field>
                <Field label="Withheld AIT">{fmt(payment.withheld_ait)}</Field>
                <Field label="Rejection reason">{payment.rejection_reason || '—'}</Field>
              </Row>
            </CardBody>
          </Card>

          <Card className="mb-3">
            <CardHeader className="py-2 border-bottom"><span className="fw-medium">Allocations &amp; source trace</span></CardHeader>
            <CardBody className="p-0">
              {allocations.length === 0 ? (
                <div className="p-3 text-muted">No allocations.</div>
              ) : (
                <Table className="align-middle mb-0">
                  <thead className="bg-light-subtle">
                    <tr><th style={{ width: 140 }} className="text-end">Allocated</th><th>Procure-to-Pay trace</th></tr>
                  </thead>
                  <tbody>
                    {allocations.map((a) => (
                      <tr key={a.id}>
                        <td className="text-end fw-semibold">{fmt(a.allocated_amount)}</td>
                        <td><PaymentTrace trace={a.payable_trace} /></td>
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
                <span className="text-muted">No bank transaction yet — the cash leg posts when the payment is posted.</span>
              )}
            </CardBody>
          </Card>
        </Col>

        <Col xl={4}>
          <SignatoryCard
            signatory_details={payment.signatory_details ?? {}}
            signatory_history={payment.signatory_history ?? {}}
            objectId={payment.id}
            modelName="payment"
            status={payment.status}
            uiPermissions={uiPermissions}
            onActionSuccess={fetchPayment}
          />
        </Col>
      </Row>

      <PaymentActionModal
        action={action}
        onHide={() => setAction(null)}
        onDone={() => { setAction(null); fetchPayment() }}
        showAlert={showAlert}
      />
    </div>
  )
}

export default PaymentDetail
