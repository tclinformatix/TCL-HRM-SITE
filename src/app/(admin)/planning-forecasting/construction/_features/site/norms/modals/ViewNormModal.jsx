import React, { useEffect, useState } from 'react'
import { Row, Col, Spinner, Table, Badge } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatDate from '@/utils/formatDate'
import { productivityNormApi } from '../../utils/siteApi'
import { showToast } from '@/utils/toast'

const ViewNormModal = ({ show, onHide, normId }) => {
  const [details, setDetails] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (show && normId) {
      setLoading(true)
      productivityNormApi.get(normId)
        .then((res) => {
          setDetails(res?.data || res)
        })
        .catch((err) => {
          showToast(err.message || 'Failed to fetch productivity norm details.', 'danger')
        })
        .finally(() => {
          setLoading(false)
        })
    } else {
      setDetails(null)
    }
  }, [show, normId])

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="lg"
      title={
        <span className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:document-text-broken" className="fs-20" />
          Productivity Norm Details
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
                <div className="text-muted small mb-1">Status</div>
                <div className="fw-medium text-dark">
                  <Badge bg={details.is_active ? 'success' : 'secondary'}>
                    {details.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
              </Col>
              <Col md={6}>
                <div className="text-muted small mb-1">BOQ Code</div>
                <div className="fw-medium text-dark">{details.boq_code || details.boq_line || '—'}</div>
              </Col>
              <Col md={6}>
                <div className="text-muted small mb-1">Work Breakdown (WBS)</div>
                <div className="fw-medium text-dark">{details.work_breakdown || '—'}</div>
              </Col>
            </Row>
          </div>

          <div>
            <h6 className="fw-semibold text-muted text-uppercase mb-3" style={{
              fontSize: '0.75rem',
              letterSpacing: '0.05em'
            }}>
              Crew & Output
            </h6>
            <Table responsive bordered hover className="align-middle mb-0">
              <thead className="bg-light-subtle">
                <tr className="text-muted font-monospace small" style={{ fontSize: '0.75rem' }}>
                  <th>Crew Definition</th>
                  <th className="text-end">Expected Output / Day</th>
                  <th>Unit</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{details.crew_definition || '—'}</td>
                  <td className="text-end font-monospace">{details.expected_output_per_day != null ? `${Number(details.expected_output_per_day).toFixed(3)}` : '0.000'}</td>
                  <td>{details.unit || '—'}</td>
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

export default ViewNormModal
