import { useState, useEffect, useCallback } from 'react'
import { Modal, Button, Alert, Spinner, Badge, Collapse, Table, Tabs, Tab } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { purchaseOrderApi } from '../utils/purchaseOrderApi'

const PurchaseOrderStatusHistoryModal = ({ show, onHide, poId, poNo }) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [expandedIds, setExpandedIds] = useState(new Set())
  const [activeTab, setActiveTab] = useState('transaction_log')

  const loadStatusHistory = useCallback(async () => {
    if (!poId) return
    setLoading(true)
    setError('')
    try {
      const res = await purchaseOrderApi.getStatusHistory(poId)
      setData(res)
    } catch (err) {
      setError(err.message || 'Failed to load status history.')
    } finally {
      setLoading(false)
    }
  }, [poId])

  useEffect(() => {
    if (show) {
      loadStatusHistory()
      setActiveTab('transaction_log')
    } else {
      setData(null)
      setError('')
      setExpandedIds(new Set())
    }
  }, [show, loadStatusHistory])

  const toggleRecord = (idx) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      next.has(idx) ? next.delete(idx) : next.add(idx)
      return next
    })
  }

  const renderChanges = (changesObj) => {
    if (!changesObj || Object.keys(changesObj).length === 0) {
      return <p className="text-muted small mb-0 ps-2">No changes recorded.</p>
    }
    return (
      <Table size="sm" bordered className="mb-0 small align-middle">
        <thead className="table-light">
          <tr>
            <th style={{ width: '40%' }}>Field</th>
            <th>Value</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(changesObj).map(([key, val]) => (
            <tr key={key}>
              <td className="fw-semibold text-capitalize">{key.replace(/_/g, ' ')}</td>
              <td>
                {val === null || val === undefined || val === '' ? (
                  <em className="text-muted">—</em>
                ) : typeof val === 'object' ? (
                  <pre className="mb-0 fs-11 bg-light p-1 rounded font-monospace" style={{ whiteSpace: 'pre-wrap' }}>
                    {JSON.stringify(val, null, 2)}
                  </pre>
                ) : (
                  <span className="text-dark font-monospace fs-12">{String(val)}</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    )
  }

  const historyList = data?.history || []
  const transactionLogs = data?.transaction_log || []

  return (
    <Modal show={show} onHide={onHide} size="xl" centered scrollable>
      <Modal.Header closeButton className="border-bottom">
        <Modal.Title className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:document-bold-duotone" className="text-primary fs-20" />
          Status History
          {poNo && <span className="text-muted small fw-normal">— {poNo}</span>}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body className={loading ? 'p-5' : 'p-4'}>
        {loading && (
          <div className="text-center py-5">
            <Spinner animation="border" variant="primary" />
            <p className="mt-3 text-muted small mb-0">Loading status history logs…</p>
          </div>
        )}

        {error && (
          <Alert variant="danger" dismissible onClose={() => setError('')} className="mb-0">
            <IconifyIcon icon="solar:danger-triangle-bold" className="me-2" />
            {error}
          </Alert>
        )}

        {!loading && !error && data && (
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
                <span className="text-muted small d-block">PO Number</span>
                <span className="fw-semibold font-monospace text-dark fs-14">{data.po_no || poNo}</span>
              </div>
            </div>

            {/* Tabs */}
            <Tabs
              activeKey={activeTab}
              onSelect={(k) => setActiveTab(k || 'transaction_log')}
              className="mb-3 border-bottom"
              variant="tabs"
            >
              <Tab
                eventKey="transaction_log"
                title={
                  <span className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:transmission-broken" />
                    Transaction Logs
                    <Badge bg="soft-info" text="info" pill className="border">
                      {transactionLogs.length}
                    </Badge>
                  </span>
                }
              >
                <div className="pt-2">
                  {transactionLogs.length === 0 ? (
                    <Alert variant="info" className="mb-0">
                      <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                      No status transition transactions logged.
                    </Alert>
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
                                {log.performed_at ? new Date(log.performed_at).toLocaleString('en-GB') : '—'}
                              </td>
                              <td className="fw-medium text-dark">{log.performed_by_name || '—'}</td>
                              <td>
                                <Badge bg="info" className="bg-opacity-10 text-info fw-semibold border border-info-subtle">
                                  {log.transaction_type_display || log.transaction_type || '—'}
                                </Badge>
                              </td>
                              <td className="text-muted text-wrap" style={{ minWidth: '250px' }}>
                                {log.description || '—'}
                              </td>
                              <td className="pe-3 font-monospace text-muted small">{log.ip_address || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </div>
                  )}
                </div>
              </Tab>

              <Tab
                eventKey="history"
                title={
                  <span className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:document-text-broken" />
                    Audit Changes
                    <Badge bg="soft-secondary" text="secondary" pill className="border">
                      {historyList.length}
                    </Badge>
                  </span>
                }
              >
                <div className="pt-2">
                  {historyList.length === 0 ? (
                    <Alert variant="info" className="mb-0">
                      <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                      No field-level changes recorded.
                    </Alert>
                  ) : (
                    historyList.map((item, idx) => {
                      const isExpanded = expandedIds.has(idx)
                      return (
                        <div key={idx} className="border rounded mb-2 overflow-hidden shadow-none bg-white">
                          <div
                            className="d-flex align-items-center justify-content-between px-3 py-2 bg-light-subtle"
                            onClick={() => toggleRecord(idx)}
                            style={{ cursor: 'pointer', userSelect: 'none' }}
                          >
                            <div className="d-flex align-items-center gap-2 flex-wrap">
                              <IconifyIcon
                                icon={isExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                                style={{ fontSize: '0.8rem', color: '#6c757d' }}
                              />
                              <Badge bg={item.action === 'CREATE' ? 'success' : 'primary'} className="d-flex align-items-center gap-1">
                                {item.action || 'UPDATE'}
                              </Badge>
                              <span className="small text-muted">
                                <IconifyIcon icon="solar:user-bold" className="me-1" />
                                {item.changed_by || '—'}
                              </span>
                            </div>
                            <span className="small text-muted font-monospace">
                              {item.timestamp ? new Date(item.timestamp).toLocaleString('en-GB') : '—'}
                            </span>
                          </div>
                          <Collapse in={isExpanded}>
                            <div>
                              <div className="px-3 py-3 border-top bg-white">
                                {renderChanges(item.changes)}
                              </div>
                            </div>
                          </Collapse>
                        </div>
                      )
                    })
                  )}
                </div>
              </Tab>
            </Tabs>
          </>
        )}
      </Modal.Body>

      <Modal.Footer className="border-top">
        <Button variant="soft-danger" onClick={onHide}>
          <IconifyIcon icon="solar:close-circle-bold" className="me-1" />
          Close
        </Button>
        {!loading && (
          <Button variant="soft-primary" onClick={loadStatusHistory}>
            <IconifyIcon icon="solar:refresh-bold" className="me-1" />
            Refresh
          </Button>
        )}
      </Modal.Footer>
    </Modal>
  )
}

export default PurchaseOrderStatusHistoryModal
