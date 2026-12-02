'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Row, Col, Table, Badge } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import AppModal from '@/components/ui/AppModal'
import LoadingComponent from '@/components/ui/LoadingComponent'
import StatusBadge from '@/components/ui/StatusBadge'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useModal } from '@/hooks/useModalView'
import useActionConfirm from '@/hooks/useActionConfirm'
import LifecycleActionModal from '@/components/modals/LifecycleActionModal'
import { receiptApi } from '../utils/receiptApi'
import { fmt, STATUS_COLORS, allowedActions, getReceiptLifecycleModalProps } from '../utils/helper'

const RECEIPT_LIFECYCLE_MODAL_PROPS = getReceiptLifecycleModalProps(receiptApi)

const CONFIRM_COPY = {
  submit: {
    variant: 'primary',
    message: 'Submit this receipt for approval? This submits the collection for maker-checker review.',
  },
  approve: {
    variant: 'info',
    message: 'Approve this receipt? As a maker-checker approver, you confirm the collected funds have been verified.',
  },
  post: {
    variant: 'success',
    message: 'Post this receipt to the general ledger and settle the linked accounts? This action posts financial journals and cannot be directly undone without reversal.',
  },
}

/**
 * Receipt detail — standard DetailsPage architecture with DetailsPageHeader,
 * DetailsCard specifications, AR allocations, Bank/Cheque cash leg, Status History modal,
 * confirmed maker-checker lifecycle actions, and audit trail.
 */
const ReceiptDetail = ({ receiptId, can = {}, showAlert, onBack }) => {
  const [receipt, setReceipt] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [action, setAction] = useState(null) // cancel / reject / reverse input modal
  const historyModal = useModal()
  const statusHistoryModal = useModal()
  const { triggerConfirm, confirmModalProps } = useActionConfirm()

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
  }, [receiptId, showAlert])

  useEffect(() => {
    fetchReceipt()
  }, [fetchReceipt])

  const runSimpleAction = useCallback(async (key) => {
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
  }, [receipt, fetchReceipt, showAlert])

  const handleAction = (act) => {
    if (act.needs) {
      // cancel / reject / reverse need extra input → dedicated modal
      setAction({ receipt, ...act })
    } else {
      // submit / approve / post → confirm first
      const copy = CONFIRM_COPY[act.key] || {}
      triggerConfirm({
        actionName: act.label,
        variant: copy.variant || 'primary',
        message: copy.message || `Are you sure you want to ${act.label.toLowerCase()} this receipt?`,
        onConfirm: () => runSimpleAction(act.key),
      })
    }
  }

  // Gate each lifecycle action by permission grant
  const permByKey = useMemo(() => ({
    submit: can.submit,
    approve: can.approve,
    reject: can.reject,
    post: can.post,
    cancel: can.cancel,
    reverse: can.reverse,
  }), [can])

  if (loading) return <LoadingComponent subName="Accounting" title="Receipt" message="Loading receipt…" />
  if (!receipt) return <div className="p-4 text-muted">Receipt not found.</div>

  const acts = allowedActions(receipt).filter((a) => permByKey[a.key])
  const bank = receipt.bank_transaction_info
  const cheque = receipt.cheque_info || receipt.incoming_cheque_info
  const allocations = receipt.allocations || []
  const history = receipt.status_history || []

  return (
    <div className="p-3">
      <DetailsPageHeader
        record={receipt}
        can={can}
        modelName="Receipt"
        title={receipt.receipt_no}
        onBack={onBack}
        signatory_details={receipt.signatory_details}
        signatory_history={receipt.signatory_history}
        signatoryModelName="receipt"
        signatoryObjectId={receipt.id}
        signatoryStatus={receipt.status}
        onSignatorySuccess={fetchReceipt}
        extraActions={
          <div className="d-flex gap-1 flex-wrap">
            <AppButton
              variant="soft-secondary"
              size="sm"
              icon="solar:history-broken"
              onClick={statusHistoryModal.show}
            >
              Status History
            </AppButton>
            {can.auditView && (
              <AppButton
                variant="soft-secondary"
                size="sm"
                icon="solar:document-text-outline"
                onClick={historyModal.show}
              >
                Audit Logs
              </AppButton>
            )}
            {acts.map((a) => (
              <AppButton
                key={a.key}
                variant={a.variant}
                size="sm"
                icon={a.icon}
                disabled={busy}
                onClick={() => handleAction(a)}
              >
                {a.label}
              </AppButton>
            ))}
          </div>
        }
      />

      <Row className="g-3">
        <Col xl={12}>
          <DetailsCard title="Receipt Details">
            <Row className="g-3">
              <DetailsField label="Type" value={receipt.receipt_type_display || receipt.receipt_type} />
              <DetailsField label="Method" value={receipt.receipt_method_display || receipt.receipt_method} />
              <DetailsField label="Payer" value={receipt.payer_display || receipt.payer_name || '—'} />
              <DetailsField label="Date" value={receipt.receipt_date} />
              <DetailsField label="Amount" value={fmt(receipt.amount)} fontMonospace />
              <DetailsField label="Allocated" value={fmt(receipt.allocated_total)} fontMonospace />
              <DetailsField label="Unapplied" value={fmt(receipt.unapplied_amount)} fontMonospace />
              <DetailsField label="Bank Account" value={[receipt.bank_account_number, receipt.bank_account_name].filter(Boolean).join(' · ') || '—'} />
              <DetailsField label="Cost Center" value={receipt.cost_center_name || '—'} />
              <DetailsField label="FX Rate" value={receipt.fx_rate || '1.0'} />
              <DetailsField label="Rejection Reason" value={receipt.rejection_reason || '—'} />
              <DetailsField label="Narration" value={receipt.narration || '—'} xl={12} lg={12} md={12} sm={12} />
            </Row>
          </DetailsCard>
        </Col>

        <Col xl={12}>
          <DetailsCard title="AR Allocations">
            {allocations.length === 0 ? (
              <div className="p-3 text-muted">
                No allocations — the full amount credits the AR control / advance account.
              </div>
            ) : (
              <Table className="align-middle mb-0" hover responsive size="sm">
                <thead className="bg-light-subtle">
                  <tr>
                    <th>Reference (Invoice / IPC No.)</th>
                    <th className="text-end" style={{ width: 180 }}>Allocated Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {allocations.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <span className="fw-medium">{a.reference || a.target_object_id || '—'}</span>
                      </td>
                      <td className="text-end font-monospace fw-semibold">
                        {fmt(a.allocated_amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </DetailsCard>
        </Col>

        <Col xl={12}>
          <DetailsCard title="Bank Cash Leg">
            {bank ? (
              <div className="d-flex align-items-center gap-3 flex-wrap p-2 border rounded bg-light-subtle">
                <span>
                  <span className="text-muted small">Txn:</span>{' '}
                  <strong className="font-monospace">{bank.txn_no}</strong>
                </span>
                <Badge bg="info">{bank.txn_type}</Badge>
                <StatusBadge value={bank.status} />
                <span>
                  <span className="text-muted small">Amount:</span>{' '}
                  <strong className="font-monospace">{fmt(bank.amount)}</strong>
                </span>
              </div>
            ) : cheque ? (
              <div className="d-flex align-items-center gap-3 flex-wrap p-2 border rounded bg-light-subtle">
                <span>
                  <span className="text-muted small">Cheque:</span>{' '}
                  <strong className="font-monospace">{cheque.cheque_number}</strong>
                </span>
                <StatusBadge value={cheque.status} />
                <span>
                  <span className="text-muted small">Amount:</span>{' '}
                  <strong className="font-monospace">{fmt(cheque.amount)}</strong>
                </span>
                <span className="text-muted small">Bank moves when the cheque clears.</span>
              </div>
            ) : (
              <div className="p-2 text-muted small">
                No bank transaction yet — the cash leg posts when the receipt is posted.
              </div>
            )}
          </DetailsCard>
        </Col>
      </Row>

      {/* Status History Modal */}
      <AppModal
        show={statusHistoryModal.open}
        onHide={statusHistoryModal.hide}
        title={`Status History — ${receipt.receipt_no}`}
        size="lg"
        showSubmit={false}
        cancelLabel="Close"
      >
        {history.length === 0 ? (
          <div className="text-center py-4 text-muted">
            <IconifyIcon icon="solar:history-broken" className="fs-32 mb-2 d-block mx-auto text-muted" />
            No status history recorded yet.
          </div>
        ) : (
          <Table className="align-middle mb-0" hover responsive size="sm">
            <thead className="bg-light-subtle">
              <tr>
                <th style={{ width: 140 }}>Status</th>
                <th>Action / Note</th>
                <th className="text-end" style={{ width: 220 }}>Date &amp; Time</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h, i) => (
                <tr key={h.id || i}>
                  <td className="py-2">
                    <StatusBadge
                      value={h.to_status}
                      status_display={h.to_status_display}
                    />
                  </td>
                  <td className="py-2">
                    {h.action_note ? (
                      <span className="text-dark fs-13">{h.action_note}</span>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                    {h.acted_by && (
                      <div className="text-muted fs-11 mt-0.5">By: {h.acted_by}</div>
                    )}
                  </td>
                  <td className="text-end small text-muted py-2 font-monospace">
                    {h.acted_at}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </AppModal>

      <ActionConfirmModal {...confirmModalProps} />

      <RecordHistoryModal
        show={historyModal.open}
        onHide={historyModal.hide}
        fetchData={() => receiptApi.receipts.getHistory(receiptId)}
        modelName="Receipt"
      />

      <LifecycleActionModal
        action={action}
        onHide={() => setAction(null)}
        onDone={() => {
          setAction(null)
          fetchReceipt()
        }}
        showAlert={showAlert}
        {...RECEIPT_LIFECYCLE_MODAL_PROPS}
      />
    </div>
  )
}

export default ReceiptDetail
