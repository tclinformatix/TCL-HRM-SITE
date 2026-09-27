import React, { useEffect, useState } from 'react'
import { Modal, Row, Col, Spinner, Table, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import StatusBadge from '@/components/planning/StatusBadge'
import formatDate from '@/utils/formatDate'
import { formatAmount, formatMoney } from '@/utils/numberFormatter'
import { measurementApi } from '../../../utils/constructionApi'
import { showToast } from '@/utils/toast'
import ModalFooter from '@/components/ui/ModalFooter'

const ViewMeasurementModal = ({ show, onHide, measurementId, details: prefetchedDetails }) => {
  const [details, setDetails] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (show) {
      if (prefetchedDetails) {
        setDetails(prefetchedDetails)
      } else if (measurementId) {
        setLoading(true)
        measurementApi.get(measurementId)
          .then((res) => {
            setDetails(res?.data || res)
          })
          .catch((err) => {
            showToast(err.message || 'Failed to fetch measurement details.', 'danger')
          })
          .finally(() => {
            setLoading(false)
          })
      }
    } else {
      setDetails(null)
    }
  }, [show, measurementId, prefetchedDetails])

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton className="border-bottom">
        <Modal.Title className="fs-16 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:document-text-broken" className="fs-20" />
          Work Measurement Details — {details?.measurement_no || 'Loading…'}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body className="p-4">
        {loading ? (
          <div className="text-center py-5">
            <Spinner animation="border" variant="primary" role="status" className="mb-2" />
            <div className="text-muted small">Loading measurement details…</div>
          </div>
        ) : !details ? (
          <div className="text-center py-4 text-muted small">
            No measurement details found.
          </div>
        ) : (
          <div className="d-flex flex-column gap-4">
            {/* Top overview row */}
            <div className="d-flex flex-wrap justify-content-between align-items-center bg-light p-3 rounded gap-3">
              <div className="d-flex align-items-center gap-2">
                <span className="text-muted small">Status:</span>
                <StatusBadge value={details.status} status_display={details.status_display} />
                {details.is_joint_measurement && (
                  <Badge bg="success-subtle" className="text-success border border-success-subtle py-1 px-2">
                    <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-1" />
                    Joint Measurement
                  </Badge>
                )}
              </div>
              <div className="d-flex align-items-center gap-2 small text-muted">
                <IconifyIcon icon="solar:calendar-date-broken" className="fs-16 text-primary" />
                <span>Period:</span>
                <span className="fw-semibold text-dark">
                  {details.period_from ? formatDate(details.period_from) : '—'} to {details.period_to ? formatDate(details.period_to) : '—'}
                </span>
              </div>
            </div>

            {/* Scope / Location details */}
            <div>
              <h6 className="fw-semibold text-muted text-uppercase mb-3" style={{
 fontSize: '0.75rem',
letterSpacing: '0.05em' 
}}>
                Scope & Location
              </h6>
              <Row className="g-3">
                <Col md={6}>
                  <div className="text-muted small mb-1">Project</div>
                  <div className="fw-medium text-dark">{details.project_code || details.project || '—'}</div>
                </Col>
                <Col md={6}>
                  <div className="text-muted small mb-1">Location Reference</div>
                  <div className="fw-medium text-dark">{details.location_ref || '—'}</div>
                </Col>
                <Col md={6}>
                  <div className="text-muted small mb-1">BOQ Line</div>
                  <div className="fw-medium text-dark">
                    <code className="text-primary me-2">{details.boq_code || '—'}</code>
                    {details.boq_description && <span className="text-secondary small">({details.boq_description})</span>}
                  </div>
                </Col>
                <Col md={6}>
                  <div className="text-muted small mb-1">Schedule Task</div>
                  <div className="fw-medium text-dark">
                    {details.schedule_task ? (
                      typeof details.schedule_task === 'object' ? (
                        `${details.schedule_task.wbs_code || ''} - ${details.schedule_task.task_name || ''}`
                      ) : (
                        details.schedule_task
                      )
                    ) : (
                      '—'
                    )}
                  </div>
                </Col>
              </Row>
            </div>

            {/* Quantities & Financials */}
            <div>
              <h6 className="fw-semibold text-muted text-uppercase mb-3" style={{
 fontSize: '0.75rem',
letterSpacing: '0.05em' 
}}>
                Quantities & Measured Value
              </h6>
              <Table responsive bordered hover className="align-middle mb-0">
                <thead className="bg-light-subtle">
                  <tr className="text-muted font-monospace small" style={{ fontSize: '0.75rem' }}>
                    <th className="text-end">BOQ Qty</th>
                    <th className="text-end">Previous Cum Qty</th>
                    <th className="text-end text-primary">Current Qty</th>
                    <th className="text-end">Cumulative Qty</th>
                    <th className="text-end">Rate Snapshot</th>
                    <th className="text-end fw-semibold">Measured Value</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="text-end font-monospace">{details.boq_quantity != null ? formatAmount(details.boq_quantity) : '—'}</td>
                    <td className="text-end font-monospace">{details.previous_cum_qty != null ? formatAmount(details.previous_cum_qty) : '—'}</td>
                    <td className="text-end font-monospace text-primary fw-medium">{details.current_qty != null ? formatAmount(details.current_qty) : '—'}</td>
                    <td className="text-end font-monospace fw-medium">{details.cumulative_qty != null ? formatAmount(details.cumulative_qty) : '—'}</td>
                    <td className="text-end font-monospace">{details.rate_snapshot != null ? formatMoney(details.rate_snapshot) : '—'}</td>
                    <td className="text-end font-monospace fw-bold text-success">{details.measured_value != null ? formatMoney(details.measured_value) : '—'}</td>
                  </tr>
                </tbody>
              </Table>
            </div>

            {/* Audit Logs */}
            <div className="bg-light-subtle border p-3 rounded">
              <h6 className="fw-semibold text-muted text-uppercase mb-2" style={{
 fontSize: '0.75rem',
letterSpacing: '0.05em' 
}}>
                Record Metadata
              </h6>
              <Row className="g-2 text-muted small">
                <Col sm={6}>
                  <div className="d-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:user-broken" className="text-secondary" />
                    <span>Measured By:</span>
                    <strong className="text-dark font-monospace ms-1">{details.measured_by || '—'}</strong>
                  </div>
                </Col>
                <Col sm={6}>
                  <div className="d-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:calendar-add-broken" className="text-secondary" />
                    <span>Created At:</span>
                    <span className="text-dark ms-1">{details.created_at ? formatDate(details.created_at) : '—'}</span>
                  </div>
                </Col>
                {details.verified_by && (
                  <>
                    <Col sm={6}>
                      <div className="d-flex align-items-center gap-1">
                        <IconifyIcon icon="solar:shield-check-broken" className="text-success" />
                        <span>Verified By:</span>
                        <strong className="text-dark font-monospace ms-1">{details.verified_by || '—'}</strong>
                      </div>
                    </Col>
                    <Col sm={6}>
                      <div className="d-flex align-items-center gap-1">
                        <IconifyIcon icon="solar:calendar-check-broken" className="text-success" />
                        <span>Verified At:</span>
                        <span className="text-dark ms-1">{details.verified_at ? formatDate(details.verified_at) : '—'}</span>
                      </div>
                    </Col>
                  </>
                )}
              </Row>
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

export default ViewMeasurementModal
