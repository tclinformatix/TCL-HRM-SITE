import { useEffect, useState } from 'react'
import { Col, Modal, Row, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import StatusBadge from '@/components/planning/StatusBadge'
import formatDate from '@/utils/formatDate'
import { actionItemApi } from '../../utils/stakeholderApi'

export default function ActionItemDetailModal({ show, onHide, actionItemId, stakeholderUtils, risks, issues }) {
  const [loading, setLoading] = useState(false)
  const [detail, setDetail] = useState(null)

  useEffect(() => {
    if (show && actionItemId) {
      setLoading(true)
      actionItemApi.get(actionItemId)
        .then(res => setDetail(res?.data || res))
        .catch(() => {})
        .finally(() => setLoading(false))
    }
  }, [show, actionItemId])

  // Lookups
  const ownerName = (() => {
    if (!detail?.owner || !stakeholderUtils?.employee) return '—'
    const emp = stakeholderUtils.employee.find(e => String(e.employee_id) === String(detail.owner))
    return emp ? `${emp.employee_full_name} (${emp.employee_id})` : detail.owner
  })()

  const linkedRiskName = (() => {
    if (!detail?.linked_risk || !risks) return null
    const rk = risks.find(r => String(r.id) === String(detail.linked_risk))
    return rk ? `Risk: ${rk.title}` : null
  })()

  const linkedIssueName = (() => {
    if (!detail?.linked_issue || !issues) return null
    const is = issues.find(i => String(i.id) === String(detail.linked_issue))
    return is ? `Issue: ${is.title}` : null
  })()

  const linkedName = linkedRiskName || linkedIssueName || '—'

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          Action Item Details
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {loading ? (
          <div className="text-center py-4 text-muted">
            <Spinner animation="border" size="sm" className="me-2" />
            Loading details…
          </div>
        ) : !detail ? (
          <div className="text-center py-4 text-muted">Failed to load action item details.</div>
        ) : (
          <Row className="g-3">
            <Col xs={12}>
              <div className="text-muted small uppercase fw-semibold mb-1">Description</div>
              <div className="fs-14 text-dark p-2 bg-light rounded text-wrap text-break">{detail.description || '—'}</div>
            </Col>
            
            <Col md={6}>
              <div className="text-muted small uppercase fw-semibold mb-1">Owner</div>
              <div className="fs-14 text-dark">{ownerName}</div>
            </Col>
            <Col md={6}>
              <div className="text-muted small uppercase fw-semibold mb-1">Due Date</div>
              <div className="fs-14 text-dark">{detail.due_date ? formatDate(detail.due_date) : '—'}</div>
            </Col>

            <Col md={6}>
              <div className="text-muted small uppercase fw-semibold mb-1">Status</div>
              <div><StatusBadge value={detail.status} /></div>
            </Col>
            <Col md={6}>
              <div className="text-muted small uppercase fw-semibold mb-1">Linked Asset</div>
              <div className="fs-14 text-dark">{linkedName}</div>
            </Col>

            <Col md={6}>
              <div className="text-muted small uppercase fw-semibold mb-1">Created At</div>
              <div className="fs-14 text-dark">{detail.created_at ? formatDate(detail.created_at, true) : '—'}</div>
            </Col>
            <Col md={6}>
              <div className="text-muted small uppercase fw-semibold mb-1">Updated At</div>
              <div className="fs-14 text-dark">{detail.updated_at ? formatDate(detail.updated_at, true) : '—'}</div>
            </Col>
          </Row>
        )}
      </Modal.Body>
      <Modal.Footer className="bg-light py-2">
        <AppButton variant="light" onClick={onHide}>Close</AppButton>
      </Modal.Footer>
    </Modal>
  )
}
