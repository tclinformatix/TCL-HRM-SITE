import React, { useEffect, useState } from 'react'
import { Modal, Row, Col, Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import { equipmentLogApi } from '../../utils/siteApi'
import { showToast } from '@/utils/toast'
import ModalFooter from '@/components/ui/ModalFooter'

const ViewEquipmentModal = ({ show, onHide, equipmentId }) => {
  const [details, setDetails] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (show && equipmentId) {
      setLoading(true)
      equipmentLogApi.get(equipmentId)
        .then((res) => {
          setDetails(res?.data || res)
        })
        .catch((err) => {
          showToast(err.message || 'Failed to fetch equipment log details.', 'danger')
        })
        .finally(() => {
          setLoading(false)
        })
    } else {
      setDetails(null)
    }
  }, [show, equipmentId])

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton className="border-bottom">
        <Modal.Title className="fs-16 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:document-text-broken" className="fs-20" />
          Equipment Log Details
        </Modal.Title>
      </Modal.Header>

      <Modal.Body className="p-4">
        {loading ? (
          <div className="text-center py-5">
            <Spinner animation="border" variant="primary" role="status" className="mb-2" />
            <div className="text-muted small">Loading equipment log details…</div>
          </div>
        ) : !details ? (
          <div className="text-center py-4 text-muted small">
            No details found.
          </div>
        ) : (
          <div className="d-flex flex-column gap-4">
            <div>
              <h6 className="fw-semibold text-muted text-uppercase mb-3" style={{
                fontSize: '0.75rem',
                letterSpacing: '0.05em'
              }}>
                General Info
              </h6>
              <Row className="g-3">
                <Col md={6}>
                  <div className="text-muted small mb-1">Project</div>
                  <div className="fw-medium text-dark">{details.project_code || details.project || '—'}</div>
                </Col>
                <Col md={6}>
                  <div className="text-muted small mb-1">Log Date</div>
                  <div className="fw-medium text-dark">{details.log_date ? formatDate(details.log_date) : '—'}</div>
                </Col>
                <Col md={6}>
                  <div className="text-muted small mb-1">Resource</div>
                  <div className="fw-medium text-dark">{details.resource_display || details.resource || '—'}</div>
                </Col>
                <Col md={6}>
                  <div className="text-muted small mb-1">Location</div>
                  <div className="fw-medium text-dark">{details.location_display || details.location_ref || '—'}</div>
                </Col>
                <Col md={6}>
                  <div className="text-muted small mb-1">Operator (Employee)</div>
                  <div className="fw-medium text-dark">{details.operator_display || details.operator_ref || '—'}</div>
                </Col>
                <Col md={6}>
                  <div className="text-muted small mb-1">Utilisation Pct</div>
                  <div className="fw-medium text-dark">{details.utilisation_pct != null ? `${Number(details.utilisation_pct).toFixed(2)}%` : '—'}</div>
                </Col>
              </Row>
            </div>

            <div>
              <h6 className="fw-semibold text-muted text-uppercase mb-3" style={{
                fontSize: '0.75rem',
                letterSpacing: '0.05em'
              }}>
                Hours Logged
              </h6>
              <Table responsive bordered hover className="align-middle mb-0">
                <thead className="bg-light-subtle">
                  <tr className="text-muted font-monospace small" style={{ fontSize: '0.75rem' }}>
                    <th className="text-end">Working Hours</th>
                    <th className="text-end">Idle Hours</th>
                    <th className="text-end">Breakdown Hours</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="text-end font-monospace">{details.working_hours != null ? `${Number(details.working_hours).toFixed(3)}h` : '0.000h'}</td>
                    <td className="text-end font-monospace">{details.idle_hours != null ? `${Number(details.idle_hours).toFixed(3)}h` : '0.000h'}</td>
                    <td className="text-end font-monospace">{details.breakdown_hours != null ? `${Number(details.breakdown_hours).toFixed(3)}h` : '0.000h'}</td>
                  </tr>
                </tbody>
              </Table>
            </div>

            <div>
              <h6 className="fw-semibold text-muted text-uppercase mb-3" style={{
                fontSize: '0.75rem',
                letterSpacing: '0.05em'
              }}>
                Fuel & Financials
              </h6>
              <Table responsive bordered hover className="align-middle mb-0">
                <thead className="bg-light-subtle">
                  <tr className="text-muted font-monospace small" style={{ fontSize: '0.75rem' }}>
                    <th className="text-end">Fuel Quantity</th>
                    <th className="text-end">Fuel Cost</th>
                    <th className="text-end">Hire Cost</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="text-end font-monospace">{details.fuel_qty != null ? formatAmount(details.fuel_qty) : '—'}</td>
                    <td className="text-end font-monospace">{details.fuel_cost != null ? formatAmount(details.fuel_cost) : '—'}</td>
                    <td className="text-end font-monospace">{details.hire_cost != null ? formatAmount(details.hire_cost) : '—'}</td>
                  </tr>
                </tbody>
              </Table>
            </div>

            {details.remarks && (
              <div>
                <h6 className="fw-semibold text-muted text-uppercase mb-2" style={{
                  fontSize: '0.75rem',
                  letterSpacing: '0.05em'
                }}>
                  Remarks
                </h6>
                <div className="bg-light p-3 rounded text-secondary small">
                  {details.remarks}
                </div>
              </div>
            )}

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
                    <IconifyIcon icon="solar:calendar-add-broken" className="text-secondary" />
                    <span>Created At:</span>
                    <span className="text-dark ms-1">{details.created_at ? formatDate(details.created_at) : '—'}</span>
                  </div>
                </Col>
                <Col sm={6}>
                  <div className="d-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:calendar-check-broken" className="text-secondary" />
                    <span>Updated At:</span>
                    <span className="text-dark ms-1">{details.updated_at ? formatDate(details.updated_at) : '—'}</span>
                  </div>
                </Col>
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

export default ViewEquipmentModal
