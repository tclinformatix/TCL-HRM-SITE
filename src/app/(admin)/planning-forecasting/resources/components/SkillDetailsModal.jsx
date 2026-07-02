'use client'

import { Modal, Row, Col, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'

export default function SkillDetailsModal({ show, onHide, detail }) {
  if (!detail) return null

  return (
    <Modal
      show={show}
      onHide={onHide}
      centered
      backdrop="static"
      size="md"
    >
      <Modal.Header className="d-flex justify-content-between align-items-center">
        <Modal.Title className="fs-16 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:document-text-broken" />
          Skill Details · {detail.name}
        </Modal.Title>
        <AppButton
          variant="soft-secondary"
          size="sm"
          icon="solar:close-circle-broken"
          onClick={onHide}
          title="Close"
        />
      </Modal.Header>
      <Modal.Body className="p-3">
        <h6 className="fs-14 fw-semibold text-dark mb-3 pb-1 border-bottom d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:document-text-broken" className="text-muted fs-16" />
          Skill Information
        </h6>
        <div className="d-flex flex-column gap-3">
          <Row className="gy-3">
            <Col xs={6}>
              <span className="text-muted fs-12 mb-1 d-block select-none">Skill Name</span>
              <span className="text-dark fw-semibold fs-13">{detail.name || '—'}</span>
            </Col>
            <Col xs={6}>
              <span className="text-muted fs-12 mb-1 d-block select-none">Code</span>
              <span className="text-dark fw-semibold fs-13 font-monospace">{detail.code || '—'}</span>
            </Col>
            <Col xs={6}>
              <span className="text-muted fs-12 mb-1 d-block select-none">Category</span>
              <span className="text-dark fw-semibold fs-13">{detail.category || '—'}</span>
            </Col>
            <Col xs={6}>
              <span className="text-muted fs-12 mb-1 d-block select-none">Status</span>
              <Badge bg={detail.is_active ? 'success' : 'secondary'} className="fw-semibold">
                {detail.is_active ? 'Active' : 'Inactive'}
              </Badge>
            </Col>
            <Col xs={12}>
              <span className="text-muted fs-12 mb-1 d-block select-none">Description</span>
              <span className="text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>{detail.description || '—'}</span>
            </Col>
          </Row>
        </div>
      </Modal.Body>
    </Modal>
  )
}
