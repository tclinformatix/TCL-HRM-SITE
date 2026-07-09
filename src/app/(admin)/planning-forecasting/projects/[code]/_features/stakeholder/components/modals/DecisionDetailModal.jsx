import { Col, Modal, Row } from 'react-bootstrap'
import StatusBadge from '@/components/planning/StatusBadge'
import formatDate from '@/utils/formatDate'
import ModalFooter from '@/components/ui/ModalFooter'

export default function DecisionDetailModal({
  show,
  onHide,
  record,
  employeeOptions = [],
  portfolioOptions = [],
  programOptions = [],
  meetingsOptions = []
}) {
  if (!record) return null

  // Resolve lookups
  const decidedByName = (() => {
    if (!record.decided_by) return '—'
    const emp = employeeOptions.find((e) => String(e.value) === String(record.decided_by))
    return emp ? emp.label : record.decided_by
  })()

  const portfolioName = (() => {
    if (!record.portfolio) return null
    const port = portfolioOptions.find((p) => String(p.value) === String(record.portfolio))
    return port ? port.label : record.portfolio
  })()

  const programName = (() => {
    if (!record.program) return null
    const prog = programOptions.find((p) => String(p.value) === String(record.program))
    return prog ? prog.label : record.program
  })()

  const meetingName = (() => {
    if (!record.linked_meeting) return null
    const mt = meetingsOptions.find((m) => String(m.value) === String(record.linked_meeting))
    return mt ? mt.label : record.linked_meeting
  })()

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          Decision Details: {record.decision_ref || '—'}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Row className="g-3">
          <Col xs={12}>
            <div className="text-muted small uppercase fw-semibold mb-1">Title</div>
            <div className="fs-15 fw-medium text-dark">{record.title}</div>
          </Col>

          <Col md={4}>
            <div className="text-muted small uppercase fw-semibold mb-1">Level</div>
            <div className="fs-14 text-dark text-capitalize">{record.level || 'Project'}</div>
          </Col>

          <Col md={4}>
            <div className="text-muted small uppercase fw-semibold mb-1">Type</div>
            <div className="fs-14 text-dark text-capitalize">{record.decision_type || '—'}</div>
          </Col>

          <Col md={4}>
            <div className="text-muted small uppercase fw-semibold mb-1">Status</div>
            <div>
              <StatusBadge value={record.status} />
            </div>
          </Col>

          {portfolioName && (
            <Col md={6}>
              <div className="text-muted small uppercase fw-semibold mb-1">Portfolio</div>
              <div className="fs-14 text-dark">{portfolioName}</div>
            </Col>
          )}

          {programName && (
            <Col md={6}>
              <div className="text-muted small uppercase fw-semibold mb-1">Program</div>
              <div className="fs-14 text-dark">{programName}</div>
            </Col>
          )}

          <Col md={6}>
            <div className="text-muted small uppercase fw-semibold mb-1">Decided By</div>
            <div className="fs-14 text-dark">{decidedByName}</div>
          </Col>

          <Col md={6}>
            <div className="text-muted small uppercase fw-semibold mb-1">Decision Date</div>
            <div className="fs-14 text-dark">
              {record.decision_date ? formatDate(record.decision_date) : '—'}
            </div>
          </Col>

          {meetingName && (
            <Col md={12}>
              <div className="text-muted small uppercase fw-semibold mb-1">Linked Meeting</div>
              <div className="fs-14 text-dark">{meetingName}</div>
            </Col>
          )}

          <Col xs={12}>
            <div className="text-muted small uppercase fw-semibold mb-1">Description</div>
            <div className="fs-14 text-dark p-2 bg-light rounded text-wrap text-break">
              {record.description || '—'}
            </div>
          </Col>

          <Col xs={12}>
            <div className="text-muted small uppercase fw-semibold mb-1">Rationale</div>
            <div className="fs-14 text-dark p-2 bg-light rounded text-wrap text-break">
              {record.rationale || '—'}
            </div>
          </Col>

          <Col xs={12}>
            <div className="text-muted small uppercase fw-semibold mb-1">Impact</div>
            <div className="fs-14 text-dark p-2 bg-light rounded text-wrap text-break">
              {record.impact || '—'}
            </div>
          </Col>
        </Row>
        <ModalFooter
          onCancel={onHide}
          cancelLabel="Close"
          showSubmit={false}
        />
      </Modal.Body>
    </Modal>
  )
}
