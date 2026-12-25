'use client'

import { useState, useEffect, useCallback } from 'react'
import { Modal, Spinner, Badge, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { showToast } from '@/utils/toast'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * Shared modal rendering a document's current status and transaction transition log.
 */
const StatusHistoryModal = ({
  show,
  onHide,
  title = 'Status History',
  documentId,
  documentNo,
  documentLabel = 'Document Number',
  documentNoField = 'doc_no',
  fetchHistory,
  emptyText = 'No status transition transactions logged.',
}) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  const loadStatusHistory = useCallback(async () => {
    if (!documentId || typeof fetchHistory !== 'function') return
    setLoading(true)
    try {
      const res = await fetchHistory(documentId)
      setData(res)
    } catch (err) {
      showToast(err?.message || 'Failed to load status history.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [documentId, fetchHistory])

  useEffect(() => {
    if (show) {
      loadStatusHistory()
    } else {
      setData(null)
    }
  }, [show, loadStatusHistory])

  const transactionLogs = data?.transaction_log || []
  const resolvedDocumentNo =
    (documentNoField && data?.[documentNoField]) ||
    data?.po_no ||
    data?.rfq_no ||
    documentNo

  return (
    <Modal show={show} onHide={onHide} size="xl" centered scrollable>
      <Modal.Header closeButton className="border-bottom">
        <Modal.Title className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:document-bold-duotone" className="text-primary fs-20" />
          {title}
          {resolvedDocumentNo && (
            <span className="text-muted small fw-normal">— {resolvedDocumentNo}</span>
          )}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body className={loading ? 'p-5' : 'p-4'}>
        {loading && (
          <div className="text-center py-5">
            <Spinner animation="border" variant="primary" />
            <p className="mt-3 text-muted small mb-0">Loading status history logs…</p>
          </div>
        )}

        {!loading && data && (
          <>
            {/* Header Stats */}
            <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2 bg-light p-3 rounded border">
              <div>
                <span className="text-muted small d-block">Current Status</span>
                <Badge bg="primary" className="fs-13 fw-semibold">
                  {data.current_status || 'Draft'}
                </Badge>
              </div>
              <div className="text-end">
                <span className="text-muted small d-block">{documentLabel}</span>
                <span className="fw-semibold font-monospace text-dark fs-14">
                  {resolvedDocumentNo || '—'}
                </span>
              </div>
            </div>

            {/* Transaction Logs */}
            <div className="pt-2">
              {transactionLogs.length === 0 ? (
                <div className="alert alert-info mb-0">
                  <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                  {emptyText}
                </div>
              ) : (
                <div className="table-responsive border rounded">
                  <Table className="table-sm table-hover mb-0 align-middle fs-13">
                    <thead className="table-light">
                      <tr>
                        <th style={{ width: 180 }} className="ps-3">Performed At</th>
                        <th style={{ width: 200 }}>Performed By</th>
                        <th style={{ width: 180 }}>Action Type</th>
                        <th>Description</th>
                        <th style={{ width: 120 }} className="pe-3">IP Address</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactionLogs.map((log) => (
                        <tr key={log.id}>
                          <td className="ps-3 text-muted font-monospace">
                            {log.performed_at
                              ? new Date(log.performed_at).toLocaleString('en-GB')
                              : '—'}
                          </td>
                          <td className="fw-medium text-dark">{log.performed_by_name || '—'}</td>
                          <td>
                            <Badge
                              bg="info"
                              className="bg-opacity-10 text-info fw-semibold border border-info-subtle"
                            >
                              {log.transaction_type_display || log.transaction_type || '—'}
                            </Badge>
                          </td>
                          <td className="text-muted text-wrap" style={{ minWidth: '250px' }}>
                            {log.description || '—'}
                          </td>
                          <td className="pe-3 font-monospace text-muted small">
                            {log.ip_address || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )}
            </div>
          </>
        )}
      </Modal.Body>

      <Modal.Footer className="border-top">
        <AppButton variant="soft-danger" onClick={onHide}>
          <IconifyIcon icon="solar:close-circle-bold" className="me-1" />
          Close
        </AppButton>
        {!loading && (
          <AppButton variant="soft-primary" onClick={loadStatusHistory}>
            <IconifyIcon icon="solar:refresh-bold" className="me-1" />
            Refresh
          </AppButton>
        )}
      </Modal.Footer>
    </Modal>
  )
}

export default StatusHistoryModal
