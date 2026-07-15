import React, { useEffect, useState } from 'react'
import { Modal, Row, Col, Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import StatusBadge from '@/components/planning/StatusBadge'
import ApprovalSummary from '@/components/planning/ApprovalSummary'
import GLPreviewPanel from '@/components/planning/GLPreviewPanel'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import { ipcApi } from '../../../../utils/constructionApi'
import { showToast } from '@/utils/toast'
import ModalFooter from '@/components/ui/ModalFooter'

const n = (v) => Number(v) || 0

const ipcGlLines = (ipc) => [
  {
    account: 'Accounts Receivable',
    debit: n(ipc.net_certified_amount),
    description: 'Net certified',
  },
  n(ipc.retention_amount) ? {
    account: 'Retention Receivable',
    debit: n(ipc.retention_amount),
  } : null,
  n(ipc.advance_recovery_amount) ? {
    account: 'Advance Recovery',
    debit: n(ipc.advance_recovery_amount),
  } : null,
  n(ipc.tax_amount) ? {
    account: 'Withholding Tax (AIT) Receivable',
    debit: n(ipc.tax_amount),
  } : null,
  {
    account: 'Contract Revenue',
    credit: n(ipc.gross_work_value) + n(ipc.escalation_amount),
    description: 'Gross + escalation',
  },
  n(ipc.vat_amount) ? {
    account: 'VAT Output',
    credit: n(ipc.vat_amount),
  } : null,
].filter(Boolean)

const Amount = ({ label, value, sign, bold }) => (
  <Col md={3} xs={6} className="mb-2">
    <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.6rem' }}>{label}</div>
    <div className={bold ? 'fw-bold text-primary-emphasis fs-14' : 'fs-13'}>{sign && value ? sign : ''}{value != null ? formatAmount(value) : '—'}</div>
  </Col>
)

const ViewIpcModal = ({ show, onHide, ipcId, details: prefetchedDetails }) => {
  const [details, setDetails] = useState(null)
  const [loading, setLoading] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    if (show) {
      setRefreshKey((k) => k + 1)
      if (prefetchedDetails) {
        setDetails(prefetchedDetails)
      } else if (ipcId) {
        setLoading(true)
        ipcApi.get(ipcId)
          .then((res) => {
            setDetails(res?.data || res)
          })
          .catch((err) => {
            showToast(err.message || 'Failed to fetch IPC details.', 'danger')
          })
          .finally(() => {
            setLoading(false)
          })
      }
    } else {
      setDetails(null)
    }
  }, [show, ipcId, prefetchedDetails])

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton className="border-bottom">
        <Modal.Title className="fs-16 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:document-text-broken" className="fs-20" />
          IPC Details — {details?.ipc_no || 'Loading…'}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body className="p-4" style={{
 maxHeight: 'calc(100vh - 200px)',
overflowY: 'auto' 
}}>
        {loading ? (
          <div className="text-center py-5">
            <Spinner animation="border" variant="primary" role="status" className="mb-2" />
            <div className="text-muted small">Loading IPC details…</div>
          </div>
        ) : !details ? (
          <div className="text-center py-4 text-muted small">
            No IPC details found.
          </div>
        ) : (
          <div className="d-flex flex-column gap-4">
            {/* Top overview row */}
            <div className="d-flex flex-wrap justify-content-between align-items-center bg-light p-3 rounded gap-3">
              <div className="d-flex align-items-center gap-2">
                <span className="text-muted small">Status:</span>
                <StatusBadge value={details.status} status_display={details.status_display} />
              </div>
              <div className="d-flex align-items-center gap-2 small text-muted">
                <IconifyIcon icon="solar:calendar-date-broken" className="fs-16 text-primary" />
                <span>Period:</span>
                <span className="fw-semibold text-dark">
                  {details.period_from ? formatDate(details.period_from) : '—'} to {details.period_to ? formatDate(details.period_to) : '—'}
                </span>
              </div>
            </div>

            {/* Financial Summary */}
            <div>
              <h6 className="fw-semibold text-muted text-uppercase mb-3" style={{
 fontSize: '0.75rem',
letterSpacing: '0.05em' 
}}>
                Financial Summary
              </h6>
              <Row>
                <Amount label="Gross Work" value={details.gross_work_value} />
                <Amount label="Escalation" value={details.escalation_amount} sign="+" />
                <Amount label="Retention" value={details.retention_amount} sign="−" />
                <Amount label="Advance Recovery" value={details.advance_recovery_amount} sign="−" />
                <Amount label="VAT" value={details.vat_amount} sign="+" />
                <Amount label="Withholding Tax" value={details.tax_amount} sign="−" />
                <Amount label="Net Certified" value={details.net_certified_amount} bold />
                <Amount label="Previous Cum." value={details.previous_cum_value} />
              </Row>
            </div>

            {/* Integration Reference */}
            {(details.journal_doc_no || details.receipt_no) && (
              <div>
                <h6 className="fw-semibold text-muted text-uppercase mb-2" style={{
 fontSize: '0.75rem',
letterSpacing: '0.05em' 
}}>
                  Integration References
                </h6>
                <div className="d-flex gap-4 small">
                  {details.journal_doc_no && (
                    <div className="d-flex align-items-center gap-1">
                      <IconifyIcon icon="solar:clipboard-list-broken" className="text-secondary" />
                      <span>Journal Doc:</span>
                      <strong className="text-dark font-monospace">{details.journal_doc_no}</strong>
                    </div>
                  )}
                  {details.receipt_no && (
                    <div className="d-flex align-items-center gap-1">
                      <IconifyIcon icon="solar:hand-money-broken" className="text-secondary" />
                      <span>Receipt:</span>
                      <strong className="text-dark font-monospace">{details.receipt_no}</strong>
                      <span className="text-muted">({details.receipt_status})</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Signatory Approvals */}
            <div>
              <h6 className="fw-semibold text-muted text-uppercase mb-2" style={{
 fontSize: '0.75rem',
letterSpacing: '0.05em' 
}}>
                Approval Progress
              </h6>
              <ApprovalSummary
                modelName="InterimPaymentCertificate"
                objectId={details.id}
                status={details.status}
                refreshKey={refreshKey}
              />
            </div>

            {/* GL Preview */}
            {details.status === 'draft' && (
              <GLPreviewPanel
                lines={ipcGlLines(details)}
                title="GL Preview — on certification"
                note="Posts Dr AR / Cr Revenue when the signatory approves."
              />
            )}

            {/* Billed Measurements */}
            <div>
              <h6 className="fw-semibold text-muted text-uppercase mb-2 d-flex align-items-center gap-2" style={{
 fontSize: '0.75rem',
letterSpacing: '0.05em' 
}}>
                <IconifyIcon icon="solar:ruler-broken" className="text-primary fs-16" />
                Billed Measurements
              </h6>
              {(details.billing_measurements || []).length === 0 ? (
                <div className="text-muted small py-2 bg-light-subtle rounded border text-center">No billed measurements associated with this Certificate.</div>
              ) : (
                <Table responsive bordered hover className="align-middle mb-0">
                  <thead className="bg-light-subtle">
                    <tr className="text-muted" style={{ fontSize: '0.76rem' }}>
                      <th>WM No</th>
                      <th>BOQ Line</th>
                      <th className="text-end">Billed Qty</th>
                      <th className="text-end">Billed Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {details.billing_measurements.map((b) => (
                      <tr key={b.id}>
                        <td className="font-monospace small">{b.measurement_no || '—'}</td>
                        <td className="small">{b.boq_code || '—'}</td>
                        <td className="text-end font-monospace">{b.billed_qty != null ? formatAmount(b.billed_qty) : '—'}</td>
                        <td className="text-end font-monospace">{b.billed_value != null ? formatAmount(b.billed_value) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </div>
          </div>
        )}
      </Modal.Body>

      <ModalFooter
        showSubmit={false}
        cancelLabel="Close"
        onCancel={onHide}
        cancelVariant="light"
      />
    </Modal>
  )
}

export default ViewIpcModal
