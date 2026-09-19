'use client'

import { useCallback, useEffect, useState } from 'react'
import { Alert, Badge, Card, CardBody, CardHeader, Col, Form, Modal, Row, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import LoadingComponent from '@/components/ui/LoadingComponent'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { useModal } from '@/hooks/useModalView'
import useActionConfirm from '@/hooks/useActionConfirm'
import { formatAmount as fmt } from '@/utils/numberFormatter'
import AdjustmentModal from '../modals/AdjustmentModal'
import { vendorAdjustmentApi, ADJUSTMENT_STATUS_COLORS } from '../utils/vendorAdjustmentApi'

const Field = ({ label, children }) => (
  <Col md={3} className="mb-3">
    <div className="text-muted small">{label}</div>
    <div className="fw-semibold">{children ?? '—'}</div>
  </Col>
)

const hasSignatoryChain = (details) => Boolean(details && Object.keys(details).length)

/** Reason (and, for a reversal, a date) for the transitions that need one. */
const ReasonModal = ({ action, onHide, onConfirm, busy }) => {
  const [reason, setReason] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  useEffect(() => { setReason('') }, [action])
  if (!action) return null
  return (
    <Modal show onHide={onHide} centered>
      <Modal.Header closeButton><Modal.Title>{action.label}</Modal.Title></Modal.Header>
      <Modal.Body>
        {action.key === 'reverse' && (
          <Form.Group className="mb-2">
            <Form.Label>Reversal date</Form.Label>
            <UniversalDatePicker type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            <Form.Text className="text-muted">Posts a mirror voucher and puts the amounts back on the bills and credits.</Form.Text>
          </Form.Group>
        )}
        <Form.Label>Reason <span className="text-danger">*</span></Form.Label>
        <Form.Control as="textarea" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Modal.Body>
      <Modal.Footer>
        <AppButton variant="secondary" onClick={onHide} disabled={busy}>Close</AppButton>
        <AppButton variant="primary" disabled={busy || !reason.trim()} onClick={() => onConfirm(reason, date)}>
          Confirm {action.label}
        </AppButton>
      </Modal.Footer>
    </Modal>
  )
}

/**
 * Vendor Adjustment detail: which credit settled which bill (AP part + AIT released), the voucher,
 * the maker-checker lifecycle and its history.
 */
const AdjustmentDetail = ({ adjustmentId, companyId, can = {}, showAlert, onBack }) => {
  const [adj, setAdj] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [reasonAction, setReasonAction] = useState(null)
  const editModal = useModal()
  const { triggerConfirm, confirmModalProps } = useActionConfirm()

  const load = useCallback(async () => {
    try {
      setLoading(true)
      setAdj(await vendorAdjustmentApi.adjustments.detail(adjustmentId))
    } catch (e) {
      showAlert?.(`Failed to load adjustment: ${e.message}`, 'danger')
    } finally {
      setLoading(false)
    }
  }, [adjustmentId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load() }, [load])

  const run = async (fn, done) => {
    try {
      setBusy(true)
      await fn()
      showAlert?.(done, 'success')
      setReasonAction(null)
      await load()
    } catch (e) {
      showAlert?.(e.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <LoadingComponent subName="Procurement" title="Vendor Adjustment" message="Loading…" />
  if (!adj) return <div className="p-4 text-muted">Adjustment not found.</div>

  const s = adj.status
  const chain = hasSignatoryChain(adj.signatory_details)
  const confirm = (label, message, variant, fn, done) => triggerConfirm({ actionName: label, message, variant, onConfirm: () => run(fn, done) })
  const totals = (adj.lines || []).reduce((acc, l) => ({
    amount: acc.amount + (parseFloat(l.amount) || 0),
    ait: acc.ait + (parseFloat(l.ait_released) || 0),
    ap: acc.ap + (parseFloat(l.ap_settled) || 0),
  }), { amount: 0, ait: 0, ap: 0 })

  return (
    <div className="p-3">
      <DetailsPageHeader
        record={{ id: adj.id, adjustment_no: adj.adjustment_no, status: s, status_display: adj.status_display }}
        can={{ ...can, auditView: can.auditView }}
        api={vendorAdjustmentApi.adjustments}
        modelName="Vendor Adjustment"
        title={
          <div className="d-flex align-items-center gap-2">
            {/* The header renders the status badge from `record`; only the extra flag goes here. */}
            <span className="font-monospace">{adj.adjustment_no}</span>
            {adj.is_system_suggested && <Badge bg="info">Suggested by the system</Badge>}
          </div>
        }
        subTitle={adj.supplier_name ? `Supplier: ${adj.supplier_name}` : ''}
        onBack={onBack}
        actions={['history']}
        canHistory={can.auditView}
        showDelete={false}
        historyFetchData={() => vendorAdjustmentApi.adjustments.getHistory(adj.id)}
        historyModelName={`Vendor Adjustment: ${adj.adjustment_no}`}
        // The chain's own approve / reject live in this header's Actions menu; the plain
        // maker-checker buttons below only appear when no chain is configured.
        signatory_details={adj.signatory_details ?? {}}
        signatory_history={adj.signatory_history ?? {}}
        signatoryModelName="vendoradjustment"
        signatoryObjectId={adj.id}
        signatoryStatus={s}
        onSignatorySuccess={load}
        extraActions={
          <>
          {s === 'DRAFT' && can.create && <AppButton variant="soft-primary" size="sm" icon="solar:pen-broken" onClick={editModal.show}>Edit</AppButton>}
          {/* With a signatory chain the card below drives submission; without one (plain
              maker-checker) this is the only way to send a draft for approval. */}
          {s === 'DRAFT' && !chain && can.submit && (
            <AppButton variant="primary" size="sm" icon="solar:square-arrow-right-up-broken" disabled={busy}
              onClick={() => confirm('Submit', 'Submit this adjustment for approval? The approver must be someone other than you.', 'primary',
                () => vendorAdjustmentApi.adjustments.submit(adj.id), 'Submitted')}>Submit</AppButton>
          )}
          {s === 'SUBMITTED' && !chain && can.approve && (
            <AppButton variant="info" size="sm" icon="solar:check-circle-broken" disabled={busy}
              onClick={() => confirm('Approve', 'Approve this adjustment? The approver must be someone other than the submitter.', 'info',
                () => vendorAdjustmentApi.adjustments.approve(adj.id), 'Approved')}>Approve</AppButton>
          )}
          {['SUBMITTED', 'APPROVED'].includes(s) && !chain && can.reject && (
            <AppButton variant="soft-danger" size="sm" icon="solar:close-square-broken" disabled={busy}
              onClick={() => setReasonAction({ key: 'reject', label: 'Reject' })}>Reject</AppButton>
          )}
          {s === 'APPROVED' && can.post && (
            <AppButton variant="success" size="sm" icon="solar:check-circle-broken" disabled={busy}
              onClick={() => confirm('Post', 'Post this adjustment to the general ledger? It settles the bills from the advances and cannot be edited afterwards.', 'success',
                () => vendorAdjustmentApi.adjustments.post(adj.id), 'Posted')}>Post</AppButton>
          )}
          {['DRAFT', 'SUBMITTED', 'APPROVED'].includes(s) && can.cancel && (
            <AppButton variant="soft-secondary" size="sm" icon="solar:close-circle-broken" disabled={busy}
              onClick={() => setReasonAction({ key: 'cancel', label: 'Cancel' })}>Cancel</AppButton>
          )}
          {s === 'POSTED' && can.reverse && (
            <AppButton variant="soft-danger" size="sm" icon="solar:undo-left-round-broken" disabled={busy}
              onClick={() => setReasonAction({ key: 'reverse', label: 'Reverse' })}>Reverse</AppButton>
          )}
          </>
        }
      />

      {adj.rejection_reason && s === 'DRAFT' && <Alert variant="warning">Sent back: {adj.rejection_reason}</Alert>}

      <Card className="mb-3">
        <CardHeader className="py-2 border-bottom"><span className="fw-medium">Adjustment</span></CardHeader>
        <CardBody>
          <Row>
            <Field label="Supplier">{adj.supplier_name}</Field>
            <Field label="Date">{adj.adjustment_date}</Field>
            <Field label="Credit used">{fmt(totals.amount)}</Field>
            <Field label="Voucher">{adj.journal_entry_no || (s === 'POSTED' ? 'No GL movement (AP credit on same cost center)' : '—')}</Field>
            <Field label="AP settled on bills">{fmt(totals.ap)}</Field>
            <Field label="Bill AIT released">{fmt(totals.ait)}</Field>
            <Field label="Narration">{adj.narration || '—'}</Field>
          </Row>
        </CardBody>
      </Card>

      <Card className="mb-3">
        <CardHeader className="py-2 border-bottom"><span className="fw-medium">Lines</span></CardHeader>
        <CardBody className="p-0">
          <Table className="align-middle mb-0">
            <thead className="bg-light-subtle small">
              <tr><th>#</th><th>Advance / credit</th><th>Bill</th><th className="text-end">Used</th><th className="text-end">AIT released</th><th className="text-end">AP settled</th></tr>
            </thead>
            <tbody>
              {(adj.lines || []).map((l) => (
                <tr key={l.id}>
                  <td className="text-muted small">{l.sequence}</td>
                  <td>
                    <div className="fw-semibold">{l.advance_no}</div>
                    <Badge bg="light" text="dark">{l.advance_kind === 'AP_CREDIT' ? 'AP credit' : 'Advance'}</Badge>
                  </td>
                  <td><div className="fw-semibold">{l.bill_no}</div><div className="small text-muted">Inv {l.supplier_invoice_no}{l.po_no ? ` · PO ${l.po_no}` : ''}</div></td>
                  <td className="text-end">{fmt(l.amount)}</td>
                  <td className="text-end">{fmt(l.ait_released)}</td>
                  <td className="text-end fw-semibold">{fmt(l.ap_settled)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </CardBody>
      </Card>

      <Card>
        <CardHeader className="py-2 border-bottom"><span className="fw-medium">Status history</span></CardHeader>
        <CardBody className="p-0">
          <Table size="sm" className="mb-0">
            <tbody>
              {(adj.status_history || []).map((h, i) => (
                // eslint-disable-next-line react/no-array-index-key
                <tr key={i}><td className="small text-muted" style={{ width: 200 }}>{new Date(h.acted_at).toLocaleString()}</td>
                  <td>{h.from_status} → <strong>{h.to_status}</strong></td><td className="small">{h.action_note}</td></tr>
              ))}
            </tbody>
          </Table>
        </CardBody>
      </Card>

      <ReasonModal action={reasonAction} busy={busy} onHide={() => setReasonAction(null)}
        onConfirm={(reason, date) => {
          const api = vendorAdjustmentApi.adjustments
          if (reasonAction.key === 'reject') run(() => api.reject(adj.id, reason), 'Rejected')
          else if (reasonAction.key === 'cancel') run(() => api.cancel(adj.id, reason), 'Cancelled')
          else run(() => api.reverse(adj.id, { reversal_date: date, reason }), 'Reversed')
        }} />
      <ActionConfirmModal {...confirmModalProps} submitting={busy} />
      <AdjustmentModal show={editModal.open} companyId={companyId || adj.company} adjustment={adj}
        onHide={editModal.hide} onSaved={() => { editModal.hide(); load() }} />
    </div>
  )
}

export default AdjustmentDetail
