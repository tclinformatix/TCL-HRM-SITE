import React, { useEffect, useState } from 'react'
import { Row, Col, Spinner, Table, Badge } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import { materialReconciliationApi } from '../../utils/siteApi'
import { showToast } from '@/utils/toast'

const ViewReconciliationModal = ({ show, onHide, reconciliationId }) => {
  const [details, setDetails] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (show && reconciliationId) {
      setLoading(true)
      materialReconciliationApi.get(reconciliationId)
        .then((res) => {
          setDetails(res?.data || res)
        })
        .catch((err) => {
          showToast(err.message || 'Failed to fetch reconciliation details.', 'danger')
        })
        .finally(() => {
          setLoading(false)
        })
    } else {
      setDetails(null)
    }
  }, [show, reconciliationId])

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="lg"
      title={
        <span className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:document-text-broken" className="fs-20" />
          Material Reconciliation Details
        </span>
      }
      showSubmit={false}
      cancelLabel="Close"
    >
      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" role="status" className="mb-2" />
          <div className="text-muted small">Loading details…</div>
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
                <div className="text-muted small mb-1">Period</div>
                <div className="fw-medium text-dark">
                  {details.period_from ? formatDate(details.period_from) : '—'} to {details.period_to ? formatDate(details.period_to) : '—'}
                </div>
              </Col>
              <Col md={6}>
                <div className="text-muted small mb-1">BOQ Code</div>
                <div className="fw-medium text-dark">{details.boq_code || '—'}</div>
              </Col>
              <Col md={6}>
                <div className="text-muted small mb-1">Item Reference</div>
                <div className="fw-medium text-dark">{details.item_display || details.item_ref || '—'}</div>
              </Col>
            </Row>
          </div>

          <div>
            <h6 className="fw-semibold text-muted text-uppercase mb-3" style={{
              fontSize: '0.75rem',
              letterSpacing: '0.05em'
            }}>
              Quantities Logged
            </h6>
            <Table responsive bordered hover className="align-middle mb-0">
              <thead className="bg-light-subtle">
                <tr className="text-muted font-monospace small" style={{ fontSize: '0.75rem' }}>
                  <th className="text-end">Theoretical</th>
                  <th className="text-end">Issued</th>
                  <th className="text-end">Consumed</th>
                  <th className="text-end">Measured Output</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="text-end font-monospace">{details.theoretical_qty != null ? `${Number(details.theoretical_qty).toFixed(3)}` : '0.000'}</td>
                  <td className="text-end font-monospace">{details.issued_qty != null ? `${Number(details.issued_qty).toFixed(3)}` : '0.000'}</td>
                  <td className="text-end font-monospace">{details.consumed_qty != null ? `${Number(details.consumed_qty).toFixed(3)}` : '0.000'}</td>
                  <td className="text-end font-monospace">{details.measured_output_qty != null ? `${Number(details.measured_output_qty).toFixed(3)}` : '0.000'}</td>
                </tr>
              </tbody>
            </Table>
          </div>

          <div>
            <h6 className="fw-semibold text-muted text-uppercase mb-3" style={{
              fontSize: '0.75rem',
              letterSpacing: '0.05em'
            }}>
              Wastage & Value
            </h6>
            <Table responsive bordered hover className="align-middle mb-0">
              <thead className="bg-light-subtle">
                <tr className="text-muted font-monospace small" style={{ fontSize: '0.75rem' }}>
                  <th className="text-end">Wastage Qty</th>
                  <th className="text-center">Wastage %</th>
                  <th className="text-end">Wastage Value</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="text-end font-monospace text-danger">{details.wastage_qty != null ? `${Number(details.wastage_qty).toFixed(3)}` : '0.000'}</td>
                  <td className="text-center">
                    <Badge
                      bg={
                        Number(details.wastage_pct) > 5
                          ? 'danger'
                          : Number(details.wastage_pct) > 2
                            ? 'warning'
                            : 'success'
                      }
                    >
                      {details.wastage_pct ?? '0.000'}%
                    </Badge>
                  </td>
                  <td className="text-end font-monospace fw-semibold">{details.wastage_value != null ? formatAmount(details.wastage_value) : '—'}</td>
                </tr>
              </tbody>
            </Table>
          </div>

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
                  <span>Reconciled By:</span>
                  <strong className="text-dark font-monospace ms-1">{details.reconciled_by || '—'}</strong>
                </div>
              </Col>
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
    </AppModal>
  )
}

export default ViewReconciliationModal
