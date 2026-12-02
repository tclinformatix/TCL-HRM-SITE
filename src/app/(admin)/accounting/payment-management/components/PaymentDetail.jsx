'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import AppButton from '@/components/ui/AppButton'
import { Row, Col, Card, CardBody, CardHeader, Badge, Table } from 'react-bootstrap'
import SignatoryCard, { hasSignatoryData } from '@/components/signatory/SignatoryCard'
import LoadingComponent from '@/components/ui/LoadingComponent'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import { useModal } from '@/hooks/useModalView'
import useActionConfirm from '@/hooks/useActionConfirm'
import PaymentTrace from './PaymentTrace'
import LifecycleActionModal from '@/components/modals/LifecycleActionModal'
import { paymentApi } from '../utils/paymentApi'
import { fmt, STATUS_COLORS, allowedActions, getPaymentLifecycleModalProps } from '../utils/helper'

const PAYMENT_LIFECYCLE_MODAL_PROPS = getPaymentLifecycleModalProps(paymentApi)

const Field = ({ label, children }) => (
  <Col md={3} className="mb-3">
    <div className="text-muted small">{label}</div>
    <div className="fw-semibold">{children ?? '—'}</div>
  </Col>
)

// Sensitive transitions get a plain confirm; irreversible ones say so.
const CONFIRM_COPY = {
  submit: {
 variant: 'primary',
message: 'Submit this payment for approval? This starts the signatory approval chain.' 
},
  release: {
 variant: 'info',
message: 'Release this payment? For cheque payments this issues the linked cheque.' 
},
  post: {
 variant: 'success',
message: 'Post this payment to the general ledger and settle the linked payables? This cannot be undone.' 
},
}

/**
 * Payment detail — header + confirmed lifecycle actions, source-document trace per allocation,
 * the bank/cheque cash leg, the signatory approval chain, and the audit history.
 */
const PaymentDetail = ({ paymentId, can = {}, showAlert, onBack }) => {
  const [payment, setPayment] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [action, setAction] = useState(null) // cancel/reverse input modal
  const historyModal = useModal()
  const { triggerConfirm, confirmModalProps } = useActionConfirm()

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

  const runSimpleAction = useCallback(async (key) => {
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
  }, [payment, fetchPayment, showAlert])

  const handleAction = (act) => {
    if (act.needs) {
      // cancel / reverse need extra input → dedicated modal
      setAction({
 payment,
...act 
})
    } else {
      // submit / release / post → confirm first (sensitive, some irreversible)
      const copy = CONFIRM_COPY[act.key] || {}
      triggerConfirm({
        actionName: act.label,
        variant: copy.variant || 'primary',
        message: copy.message || `Are you sure you want to ${act.label.toLowerCase()} this payment?`,
        onConfirm: () => runSimpleAction(act.key),
      })
    }
  }

  // Gate each lifecycle action by its own permission grant.
  const permByKey = useMemo(() => ({
    submit: can.submit,
release: can.release,
post: can.post,
cancel: can.cancel,
reverse: can.reverse,
  }), [can])

  if (loading) return <LoadingComponent subName="Accounting" title="Payment" message="Loading payment…" />
  if (!payment) return <div className="p-4 text-muted">Payment not found.</div>

  const acts = allowedActions(payment).filter((a) => permByKey[a.key])
  const bank = payment.bank_transaction_info
  const cheque = payment.cheque_info
  const allocations = payment.allocations || []

  return (
    <div className="p-3">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div className="d-flex align-items-center gap-2">
          <AppButton variant="soft-secondary" size="sm" icon="solar:arrow-left-broken" onClick={onBack}>
            Back
          </AppButton>
          <h5 className="mb-0">{payment.payment_no}</h5>
          <Badge bg={STATUS_COLORS[payment.status] || 'secondary'}>{payment.status_display || payment.status}</Badge>
        </div>
        <div className="d-flex gap-1 flex-wrap">
          {can.auditView && (
            <AppButton variant="soft-secondary" size="sm" icon="solar:history-broken" onClick={historyModal.show}>
              History
            </AppButton>
          )}
          {acts.map((a) => (
            <AppButton key={a.key} variant={a.variant} size="sm" icon={a.icon} disabled={busy} onClick={() => handleAction(a)}>
              {a.label}
            </AppButton>
          ))}
        </div>
      </div>

      <Row>
        <Col xs={12}>
          <Card className="mb-3">
            <CardHeader className="py-2 border-bottom"><span className="fw-medium">Payment details</span></CardHeader>
            <CardBody>
              <Row>
                <Field label="Type">{payment.payment_type_display || payment.payment_type}</Field>
                <Field label="Method">{payment.payment_method}</Field>
                <Field label="Payee">{payment.payee_name || payment.supplier_name || '—'}</Field>
                <Field label="Date">{payment.payment_date}</Field>
                <Field label="Amount">{fmt(payment.amount)}</Field>
                <Field label="Allocated">{fmt(payment.allocated_total)}</Field>
                <Field label="Withheld AIT">{fmt(payment.withheld_ait)}</Field>
                <Field label={payment.payment_method === 'CHEQUE' ? 'Net paid (cheque amount)' : 'Net paid from bank'}>
                  {fmt(payment.net_amount)}
                </Field>
                <Field label="Rejection reason">{payment.rejection_reason || '—'}</Field>
                {parseFloat(payment.advance_amount) > 0 && (
                  <Field label="Advance (before billing)">{fmt(payment.advance_amount)}</Field>
                )}
                {payment.payment_type === 'VENDOR' && (
                  <Field label="Bills chosen">
                    {payment.allocation_strategy === 'FIFO'
                      ? <Badge bg="info">Oldest first</Badge>
                      : <Badge bg="light" text="dark">By hand</Badge>}
                  </Field>
                )}
              </Row>
              {parseFloat(payment.advance_amount) > 0 && (
                <div className="border rounded p-2 mt-2 bg-light-subtle small">
                  <div className="fw-semibold mb-1">Advance to supplier</div>
                  <div>
                    Usable on: {payment.advance_purchase_order_no ? `PO ${payment.advance_purchase_order_no}` : 'any bill'}
                    {payment.advance_project_name ? ` · project ${payment.advance_project_name}` : ''}
                  </div>
                  {payment.advance_po_headroom != null && (
                    <div>PO value not yet billed or advanced (excluding this payment): <strong>{fmt(payment.advance_po_headroom)}</strong></div>
                  )}
                  {payment.advance_over_cap_reason && (
                    <div className="text-warning-emphasis">Over the PO headroom because: {payment.advance_over_cap_reason}</div>
                  )}
                  {(payment.vendor_advances || []).map((a) => (
                    <div key={a.id} className="mt-1">
                      Credit <strong>{a.advance_no}</strong> — {fmt(a.amount)}, adjusted {fmt(a.adjusted_amount)},
                      refunded {fmt(a.refunded_amount)}, balance <strong>{fmt(a.balance)}</strong> <Badge bg="secondary">{a.status}</Badge>
                    </div>
                  ))}
                </div>
              )}

              {/* The approval chain, approvable in place (SignatoryApprovalButton is a deprecated stub that renders nothing). */}
              {hasSignatoryData(payment.signatory_details) && (
                <>
                  <hr className="my-2" />
                  <SignatoryCard
                    signatory_details={payment.signatory_details ?? {}}
                    signatory_history={payment.signatory_history ?? {}}
                    objectId={payment.id}
                    modelName="payment"
                    status={payment.status}
                    uiPermissions={{
                      canSubmit: can.submit,
                      canResubmit: can.submit,
                      canAuditView: can.auditView,
                    }}
                    onActionSuccess={fetchPayment}
                  />
                </>
              )}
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
                    <tr><th style={{ width: 40 }}>#</th><th style={{ width: 140 }} className="text-end">Allocated</th><th>Procure-to-Pay trace</th></tr>
                  </thead>
                  <tbody>
                    {allocations.map((a) => (
                      <tr key={a.id}>
                        <td className="text-muted small">{a.sequence || '—'}</td>
                        <td className="text-end fw-semibold">{fmt(a.allocated_amount)}</td>
                        <td><PaymentTrace trace={a.bill_trace || a.payable_trace} /></td>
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
      </Row>

      <LifecycleActionModal
        action={action}
        onHide={() => setAction(null)}
        onDone={() => { setAction(null); fetchPayment() }}
        showAlert={showAlert}
        {...PAYMENT_LIFECYCLE_MODAL_PROPS}
      />

      <ActionConfirmModal {...confirmModalProps} submitting={busy} />

      <RecordHistoryModal
        show={historyModal.open}
        onHide={historyModal.hide}
        fetchData={() => paymentApi.payments.getHistory(payment.id)}
        modelName={`Payment: ${payment.payment_no}`}
      />
    </div>
  )
}

export default PaymentDetail
