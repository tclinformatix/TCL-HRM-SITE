'use client';

import React from 'react';
import { Row, Col } from 'react-bootstrap';
import { AppModal, AppBadge } from '@/core';
import { getDayBadgeVariant, formatWeekdayLabel } from '../config/form.config';

/**
 * View Employee Specific Holiday Modal (read-only details inspection)
 */
export default function ViewEmployeeSpecificHolidayModal({
  show,
  onHide,
  record,
}) {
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
            <Col xs={8} className="text-muted">
              {record.employee_details?.employee_name || '—'}
            </Col>
          </Row>
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">Employee ID:</Col>
            <Col xs={8} className="text-muted font-monospace">
              {record.employee || '—'}
            </Col>
          </Row>

          <Row className="mb-0">
            <Col xs={4} className="fw-semibold">Holiday Days:</Col>
            <Col xs={8}>
              <div className="d-flex flex-wrap gap-1">
                {Array.isArray(record.holiday_days) && record.holiday_days.length > 0 ? (
                  record.holiday_days.map((day) => (
                    <AppBadge
                      key={day}
                      variant={getDayBadgeVariant(day)}
                      soft
                      dot
                      size="sm"
                    >
                      {formatWeekdayLabel(day)}
                    </AppBadge>
                  ))
                ) : (
                  <span className="text-muted">No Days</span>
                )}
              </div>
            </Col>
          </Row>
        </div>
      ) : (
        <div className="text-center py-3 text-muted">No details loaded.</div>
      )}
    </AppModal>
  );
}
