'use client'

import React from 'react'
import { Row, Col, Badge } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'

const getDayBadgeVariant = (day) => {
  const variants = {
    monday: 'primary',
    tuesday: 'success',
    wednesday: 'info',
    thursday: 'warning',
    friday: 'danger',
    saturday: 'secondary',
    sunday: 'dark'
  }
  return variants[day] || 'secondary'
}

const ViewEmployeeSpecificHolidayModal = ({
  show,
  onHide,
  record,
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
      {record ? (
        <div className="fs-14">
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">Employee Name:</Col>
            <Col xs={8} className="text-muted">{record.employee_details?.employee_name || '—'}</Col>
          </Row>
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">Employee ID:</Col>
            <Col xs={8} className="text-muted font-monospace">{record.employee || '—'}</Col>
          </Row>
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">Company:</Col>
            <Col xs={8} className="text-muted">{record.employee_details?.company_name || '—'}</Col>
          </Row>
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">Holiday Days:</Col>
            <Col xs={8}>
              <div className="d-flex flex-wrap gap-1">
                {record.holiday_days && record.holiday_days.length > 0 ? (
                  record.holiday_days.map(day => {
                    const variant = getDayBadgeVariant(day)
                    return (
                      <Badge
                        key={day}
                        className={`badge-soft-${variant} border border-${variant} border-opacity-25 d-inline-flex align-items-center gap-1.5 rounded fw-semibold`}
                        style={{
                          fontSize: '11px',
                          letterSpacing: '0.2px',
                          textTransform: 'none',
                          padding: '4px 8px',
                        }}
                      >
                        <span
                          className={`bg-${variant} rounded-circle me-1`}
                          style={{
                            width: '5px',
                            height: '5px',
                            display: 'inline-block',
                            opacity: 0.85,
                          }}
                        />
                        <span>{day.charAt(0).toUpperCase() + day.slice(1)}</span>
                      </Badge>
                    )
                  })
                ) : (
                  <span className="text-muted">No Days</span>
                )}
              </div>
            </Col>
          </Row>
        </div>
      ) : (
        <div className="text-center py-3 text-muted">
          No details loaded.
        </div>
      )}
    </AppModal>
  )
}

export default ViewEmployeeSpecificHolidayModal
