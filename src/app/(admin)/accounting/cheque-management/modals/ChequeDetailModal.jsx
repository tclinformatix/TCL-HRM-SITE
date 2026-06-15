import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Modal, Spinner, Badge, Row, Col } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { chequeApi } from '../utils/chequeApi'
import { chequePrintApi } from '../utils/chequePrintApi'
import { toArray, fmt, STATUS_COLORS } from '../utils/helper'
import { showToast } from '@/utils/toast'
import AppButton from '@/components/AppButton'

const Field = ({ label, children }) => (
  <div className="mb-2">
    <div className="text-muted small">{label}</div>
    <div className="fw-semibold">{children ?? '—'}</div>
  </div>
)

/** Read-only cheque detail with status-history timeline and links to its GL entries. */
const ChequeDetailModal = ({ chequeId, onHide }) => {
  const [cheque, setCheque] = useState(null)
  const [printLogs, setPrintLogs] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!chequeId) { setCheque(null); setPrintLogs([]); return }
    ;(async () => {
      try {
        setLoading(true)
        const [data, logs] = await Promise.all([
          chequeApi.cheques.get(chequeId),
          chequePrintApi.cheque.printLog(chequeId).catch(() => ({ results: [] })),
        ])
        setCheque(data?.data ?? data)
        setPrintLogs(toArray(logs?.results ?? logs?.data ?? logs))
      } catch (e) {
        showToast(e.message || 'Failed to fetch cheque details', 'danger')
      } finally {
        setLoading(false)
      }
    })()
  }, [chequeId]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Modal show={!!chequeId} onHide={onHide} size="lg" centered>
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon="solar:bill-list-broken" className="me-2" />
          Cheque {cheque ? `#${cheque.cheque_number}` : ''}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {loading || !cheque ? (
          <div className="text-center py-4"><Spinner animation="border" variant="primary" /></div>
        ) : (
          <>
            <div className="d-flex align-items-center gap-2 mb-3">
              <Badge bg={STATUS_COLORS[cheque.status] || 'secondary'}>{cheque.status}</Badge>
              <Badge bg={cheque.direction === 'ISSUED' ? 'primary' : 'info'}>{cheque.direction}</Badge>
              {cheque.is_post_dated && <Badge bg="warning">PDC</Badge>}
              <span className="ms-auto h5 mb-0">{fmt(cheque.amount)}</span>
            </div>

            <Row>
              <Col md={4}><Field label="Payee">{cheque.payee_name}</Field></Col>
              <Col md={4}><Field label="Drawer">{cheque.drawer_name}</Field></Col>
              <Col md={4}><Field label="Print count">{cheque.print_count ?? 0}</Field></Col>
              <Col md={4}><Field label="Cheque date">{cheque.cheque_date}</Field></Col>
              <Col md={4}><Field label="Received / issued">{cheque.received_or_issued_date}</Field></Col>
              <Col md={4}><Field label="Clearing date">{cheque.clearing_date}</Field></Col>
              <Col md={4}><Field label="Presented">{cheque.presented_date}</Field></Col>
              <Col md={4}><Field label="Deposited">{cheque.deposited_date}</Field></Col>
              <Col md={4}><Field label="Cleared">{cheque.cleared_date}</Field></Col>
              {cheque.bounce_reason && <Col md={12}><Field label="Bounce">{cheque.bounce_reason} — {cheque.bounce_note}</Field></Col>}
              {cheque.remarks && <Col md={12}><Field label="Remarks">{cheque.remarks}</Field></Col>}
            </Row>

            {/* Cross-links to the GL entries this cheque posted */}
            <div className="d-flex gap-2 flex-wrap my-3">
              {cheque.posted_journal_id && (
                <Link href={`/accounting/voucher-details/${cheque.posted_journal_id}`} className="btn btn-soft-primary btn-sm">
                  <IconifyIcon icon="solar:notebook-broken" className="me-1" />Stage-1 journal entry
                </Link>
              )}
              {cheque.clearing_journal_entry && (
                <Link href={`/accounting/voucher-details/${cheque.clearing_journal_entry}`} className="btn btn-soft-success btn-sm">
                  <IconifyIcon icon="solar:check-circle-broken" className="me-1" />Clearing journal entry
                </Link>
              )}
            </div>

            <h6 className="mt-3">Status history</h6>
            {(cheque.status_history || []).length === 0 ? (
              <p className="text-muted small mb-0">No history.</p>
            ) : (
              <ul className="list-unstyled mb-0">
                {cheque.status_history.map((h, i) => (
                  <li key={i} className="d-flex gap-2 align-items-start mb-2">
                    <IconifyIcon icon="solar:round-arrow-right-broken" className="text-primary mt-1" />
                    <div>
                      <div className="small">
                        <Badge bg="light" text="dark">{h.from_status || '—'}</Badge>
                        {' → '}
                        <Badge bg={STATUS_COLORS[h.to_status] || 'secondary'}>{h.to_status}</Badge>
                        {h.action_note ? ` · ${h.action_note}` : ''}
                      </div>
                      <div className="text-muted small">{h.acted_by_name || 'System'} · {h.acted_at ? new Date(h.acted_at).toLocaleString() : ''}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {printLogs.length > 0 && (
              <>
                <h6 className="mt-3">Print history</h6>
                <ul className="list-unstyled mb-0">
                  {printLogs.map((p) => (
                    <li key={p.id} className="d-flex gap-2 align-items-start mb-2">
                      <IconifyIcon icon={p.is_reprint ? 'solar:refresh-square-broken' : 'solar:printer-broken'} className={p.is_reprint ? 'text-warning mt-1' : 'text-info mt-1'} />
                      <div>
                        <div className="small">
                          <Badge bg={p.is_reprint ? 'warning' : 'info'}>{p.is_reprint ? 'Reprint' : 'Print'}</Badge>
                          {p.template_name ? ` · ${p.template_name}` : ''}
                          {p.reason ? ` · ${p.reason}` : ''}
                        </div>
                        <div className="text-muted small">{p.printed_by_name || 'System'} · {p.printed_at ? new Date(p.printed_at).toLocaleString() : ''}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </Modal.Body>
      <Modal.Footer>
        <AppButton variant="outline-secondary" onClick={onHide}>Close</AppButton>
      </Modal.Footer>
    </Modal>
  )
}

export default ChequeDetailModal
