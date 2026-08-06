'use client'

import React from 'react'
import { Row, Col, Spinner } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'

const ViewCompanyHolidayModal = ({
  show,
  onHide,
  record,
  loading = false,
}) => {
  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Holiday Details"
      size="md"
      showSubmit={false}
      cancelLabel="Close"
    >
      {loading ? (
        <div className="text-center py-4">
          <Spinner animation="border" variant="primary" />
          <span className="ms-2">Loading details...</span>
        </div>
      ) : record ? (
        <div className="fs-14">
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">Holiday Name:</Col>
            <Col xs={8} className="text-muted">{record.name || '—'}</Col>
          </Row>
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">Company:</Col>
            <Col xs={8} className="text-muted">{record.company_info?.name || record.company?.name || '—'}</Col>
          </Row>
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">Location:</Col>
            <Col xs={8} className="text-muted">{record.location_info?.name || record.location?.name || 'All Locations'}</Col>
          </Row>
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">Holiday Type:</Col>
            <Col xs={8} className="text-muted">
              {record.is_recurring_weekly ? 'Weekly' : record.is_recurring_monthly ? 'Monthly' : record.is_recurring_yearly ? 'Yearly' : 'One-time'}
            </Col>
          </Row>

          {record.date && (
            <Row className="mb-3">
              <Col xs={4} className="fw-semibold">Date Range:</Col>
              <Col xs={8} className="text-muted font-monospace">
                {new Date(record.date).toLocaleDateString('en-US', { day: '2-digit', month: 'long', year: 'numeric' })}
                {record.end_date && ` to ${new Date(record.end_date).toLocaleDateString('en-US', { day: '2-digit', month: 'long', year: 'numeric' })}`}
              </Col>
            </Row>
          )}

          {record.non_working_days && (
            <Row className="mb-3">
              <Col xs={4} className="fw-semibold">Non-Working Days:</Col>
              <Col xs={8} className="text-muted">
                {record.non_working_days.split(',').map(day => day.trim().charAt(0).toUpperCase() + day.trim().slice(1)).join(', ')}
              </Col>
            </Row>
          )}

          {record.recurrence_display && (
            <Row className="mb-3">
              <Col xs={4} className="fw-semibold">Recurrence:</Col>
              <Col xs={8} className="text-muted">{record.recurrence_display}</Col>
            </Row>
          )}

          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">Description:</Col>
            <Col xs={8} className="text-muted" style={{ whiteSpace: 'pre-wrap' }}>
              {record.description || 'No description provided'}
            </Col>
          </Row>
        </div>
      ) : (
        <div className="text-center py-3 text-muted">
          No record details loaded.
        </div>
      )}
    </AppModal>
  )
}

export default ViewCompanyHolidayModal
