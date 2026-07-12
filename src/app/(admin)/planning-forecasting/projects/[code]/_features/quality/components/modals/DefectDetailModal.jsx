'use client'

import { useEffect, useState } from 'react'
import { Col, Modal, Row, Spinner } from 'react-bootstrap'
import StatusBadge from '@/components/planning/StatusBadge'
import formatDate from '@/utils/formatDate'
import { defectApi } from '../../qualityApi'
import ModalFooter from '@/components/ui/ModalFooter'

const prettify = (v) =>
  String(v ?? '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())

const SeverityBadge = ({ value }) => {
  const sev = String(value ?? '').toLowerCase()
  const severityStyles = {
    critical: {
 bg: 'rgba(239, 68, 68, 0.08)',
text: '#dc3545',
border: '1px solid rgba(239, 68, 68, 0.2)' 
},
    blocker: {
 bg: 'rgba(239, 68, 68, 0.08)',
text: '#dc3545',
border: '1px solid rgba(239, 68, 68, 0.2)' 
},
    major: {
 bg: 'rgba(245, 158, 11, 0.08)',
text: '#d97706',
border: '1px solid rgba(245, 158, 11, 0.2)' 
},
    high: {
 bg: 'rgba(245, 158, 11, 0.08)',
text: '#d97706',
border: '1px solid rgba(245, 158, 11, 0.2)' 
},
    minor: {
 bg: 'rgba(15, 98, 254, 0.08)',
text: '#0f62fe',
border: '1px solid rgba(15, 98, 254, 0.2)' 
},
    low: {
 bg: 'rgba(100, 116, 139, 0.08)',
text: '#64748b',
border: '1px solid rgba(100, 116, 139, 0.2)' 
},
  }
  const style = severityStyles[sev] || severityStyles.low
  return (
    <span
      className="text-capitalize px-2 py-0.5 rounded fw-semibold d-inline-block"
      style={{
        fontSize: '11px',
        backgroundColor: style.bg,
        color: style.text,
        border: style.border,
      }}
    >
      {sev}
    </span>
  )
}

export default function DefectDetailModal({ show, onHide, defectId, projectCode }) {
  const [loading, setLoading] = useState(false)
  const [detail, setDetail] = useState(null)
  const [utilsData, setUtilsData] = useState(null)

  useEffect(() => {
    if (show && defectId) {
      setLoading(true)
      defectApi.get(defectId)
        .then(res => setDetail(res?.data || res))
        .catch(() => {})
        .finally(() => setLoading(false))
    }
  }, [show, defectId])

  useEffect(() => {
    if (show && projectCode) {
      defectApi.utils(projectCode)
        .then((res) => {
          if (res) {
            setUtilsData(res)
          }
        })
        .catch(() => {})
    }
  }, [show, projectCode])

  const rcaName = (() => {
    if (!detail?.rca) return null
    if (utilsData?.rca) {
      const match = utilsData.rca.find(r => String(r.id) === String(detail.rca))
      if (match) return match.root_cause
    }
    return detail.rca
  })()

  const entityDisplay = (() => {
    const id = detail?.entity_id || detail?.object_id
    const type = detail?.entity_type || detail?.content_type
    if (!id) return '—'
    
    let name = id
    if (utilsData?.contents) {
      const match = utilsData.contents.find(c => String(c.id) === String(id))
      if (match) name = match.display_name
    }
    
    return type ? `${prettify(type)}: ${name}` : String(name)
  })()

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          Defect Details {detail?.defect_ref ? `(${detail.defect_ref})` : ''}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {loading ? (
          <div className="text-center py-4 text-muted">
            <Spinner animation="border" size="sm" className="me-2" />
            Loading details…
          </div>
        ) : !detail ? (
          <div className="text-center py-4 text-muted">Failed to load defect details.</div>
        ) : (
          <Row className="g-3">
            <Col xs={12}>
              <div className="text-muted small uppercase fw-semibold mb-1">Title</div>
              <div className="fs-15 fw-semibold text-dark">{detail.title || '—'}</div>
            </Col>

            <Col xs={12}>
              <div className="text-muted small uppercase fw-semibold mb-1">Description</div>
              <div className="fs-14 text-dark p-2 bg-light rounded text-wrap text-break" style={{ minHeight: '50px' }}>
                {detail.description || '—'}
              </div>
            </Col>
            
            <Col md={4}>
              <div className="text-muted small uppercase fw-semibold mb-1">Severity</div>
              <div><SeverityBadge value={detail.severity} /></div>
            </Col>
            
            <Col md={4}>
              <div className="text-muted small uppercase fw-semibold mb-1">Defect Type</div>
              <div className="fs-14 text-dark text-capitalize">{detail.defect_type ? prettify(detail.defect_type) : '—'}</div>
            </Col>

            <Col md={4}>
              <div className="text-muted small uppercase fw-semibold mb-1">Status</div>
              <div><StatusBadge value={detail.status} /></div>
            </Col>

            <Col md={4}>
              <div className="text-muted small uppercase fw-semibold mb-1">Found In</div>
              <div className="fs-14 text-dark text-capitalize">{detail.found_in ? prettify(detail.found_in) : '—'}</div>
            </Col>

            <Col md={4}>
              <div className="text-muted small uppercase fw-semibold mb-1">Reported By</div>
              <div className="fs-14 text-dark">
                {detail.reported_by_name ? `${detail.reported_by_name} (${detail.reported_by})` : detail.reported_by || '—'}
              </div>
            </Col>

            <Col md={4}>
              <div className="text-muted small uppercase fw-semibold mb-1">Assigned To</div>
              <div className="fs-14 text-dark">
                {detail.assigned_to_name ? `${detail.assigned_to_name} (${detail.assigned_to})` : detail.assigned_to || '—'}
              </div>
            </Col>

            <Col md={4}>
              <div className="text-muted small uppercase fw-semibold mb-1">Found Date</div>
              <div className="fs-14 text-dark">{detail.found_date ? formatDate(detail.found_date) : '—'}</div>
            </Col>

            <Col md={4}>
              <div className="text-muted small uppercase fw-semibold mb-1">Due Date</div>
              <div className="fs-14 text-dark">{detail.due_date ? formatDate(detail.due_date) : '—'}</div>
            </Col>

            <Col md={4}>
              <div className="text-muted small uppercase fw-semibold mb-1">Resolved Date</div>
              <div className="fs-14 text-dark">{detail.resolved_date ? formatDate(detail.resolved_date) : '—'}</div>
            </Col>

            <Col md={6}>
              <div className="text-muted small uppercase fw-semibold mb-1">Root Cause Analysis (RCA)</div>
              <div className="fs-14 text-dark">{rcaName || '—'}</div>
            </Col>

            <Col md={6}>
              <div className="text-muted small uppercase fw-semibold mb-1">Linked Asset</div>
              <div className="fs-14 text-dark">{entityDisplay}</div>
            </Col>

            <Col md={4}>
              <div className="text-muted small uppercase fw-semibold mb-1">Created By</div>
              <div className="fs-14 text-dark">{detail.created_by || '—'}</div>
            </Col>

            <Col md={4}>
              <div className="text-muted small uppercase fw-semibold mb-1">Created At</div>
              <div className="fs-14 text-dark">{detail.created_at ? formatDate(detail.created_at, true) : '—'}</div>
            </Col>

            <Col md={4}>
              <div className="text-muted small uppercase fw-semibold mb-1">Updated At</div>
              <div className="fs-14 text-dark">{detail.updated_at ? formatDate(detail.updated_at, true) : '—'}</div>
            </Col>
          </Row>
        )}
        <ModalFooter
          onCancel={onHide}
          cancelLabel="Close"
          showSubmit={false}
        />
      </Modal.Body>
    </Modal>
  )
}
