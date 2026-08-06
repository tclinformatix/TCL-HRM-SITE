'use client'

import React from 'react'
import { Row, Col, Spinner, Badge } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'

const CALCULATION_TYPES = {
  HOURLY: 'Hourly Rate',
  DAILY: 'Daily Rate',
  MULTIPLIER: 'Salary Multiplier',
}

const ViewOvertimeTypeModal = ({
  show,
  onHide,
  record,
  loading = false,
}) => {
  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Overtime Type Details"
      size="md"
      showFooter={false}
    >
      {loading ? (
        <div className="text-center py-4">
          <Spinner animation="border" variant="primary" />
          <p className="text-muted mt-2">Loading details...</p>
        </div>
      ) : record ? (
        <div className="py-2">
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">Overtime Name:</Col>
            <Col xs={8} className="text-muted">{record.overtime_name || '—'}</Col>
          </Row>
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">Overtime Code:</Col>
            <Col xs={8} className="text-muted font-monospace">{record.overtime_code || '—'}</Col>
          </Row>
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">Company Name:</Col>
            <Col xs={8} className="text-muted">{record.company_name || '—'}</Col>
          </Row>
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">Calculation Type:</Col>
            <Col xs={8}>
              <Badge bg="soft-primary" className="text-primary fs-12">
                {CALCULATION_TYPES[record.calculation_type] || record.calculation_type || '—'}
              </Badge>
            </Col>
          </Row>
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">Rate Multiplier:</Col>
            <Col xs={8} className="text-dark font-monospace fw-semibold">{record.rate_multiplier ? `${record.rate_multiplier}x` : '—'}</Col>
          </Row>
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">Status:</Col>
            <Col xs={8}>
              <Badge bg={record.is_active ? 'soft-success' : 'soft-danger'} className={record.is_active ? 'text-success' : 'text-danger'}>
                {record.is_active ? 'Active' : 'Inactive'}
              </Badge>
            </Col>
          </Row>
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">Description:</Col>
            <Col xs={8} className="text-muted text-wrap" style={{ whiteSpace: 'pre-wrap' }}>{record.description || '—'}</Col>
          </Row>
        </div>
      ) : (
        <div className="text-center py-4 text-muted">No record selected.</div>
      )}
    </AppModal>
  )
}

export default ViewOvertimeTypeModal
