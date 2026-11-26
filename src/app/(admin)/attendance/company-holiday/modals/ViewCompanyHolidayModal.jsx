'use client';

import React from 'react';
import { Row, Col } from 'react-bootstrap';
import { AppModal, AppBadge, formatDate } from '@/core';
import { resolveHolidayTypeMeta, formatWeekdayCsv } from '../config/form.config';

/**
 * View Company Holiday Modal (read-only details inspection)
 */
export default function ViewCompanyHolidayModal({
  show,
  onHide,
  record,
  loading = false,
}) {
  const typeMeta = resolveHolidayTypeMeta(record);

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Holiday Details"
      size="md"
      loading={loading}
      loadingMessage="Loading details..."
      showSubmit={false}
      cancelLabel="Close"
    >
      {record ? (
        <div className="fs-14">
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">Holiday Name:</Col>
            <Col xs={8} className="text-muted">{record.name || '—'}</Col>
          </Row>

          {(record.company?.name || record.company_name) && (
            <Row className="mb-3">
              <Col xs={4} className="fw-semibold">Company:</Col>
              <Col xs={8} className="text-muted">
                {record.company?.name || record.company_name}
              </Col>
            </Row>
          )}

          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">Location:</Col>
            <Col xs={8} className="text-muted">
              {record.location_info?.name || record.location?.name || 'All Locations'}
            </Col>
          </Row>

          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">Holiday Type:</Col>
            <Col xs={8}>
              <AppBadge variant={typeMeta.variant} soft size="sm">
                {typeMeta.label}
              </AppBadge>
            </Col>
          </Row>

          {record.date && (
            <Row className="mb-3">
              <Col xs={4} className="fw-semibold">Date Range:</Col>
              <Col xs={8} className="text-muted font-monospace">
                {formatDate(record.date)}
                {record.end_date && record.end_date !== record.date
                  ? ` to ${formatDate(record.end_date)}`
                  : ''}
              </Col>
            </Row>
          )}

          {record.non_working_days && (
            <Row className="mb-3">
              <Col xs={4} className="fw-semibold">Non-Working Days:</Col>
              <Col xs={8} className="text-muted">
                {formatWeekdayCsv(record.non_working_days)}
              </Col>
            </Row>
          )}

          {record.recurrence_display && (
            <Row className="mb-3">
              <Col xs={4} className="fw-semibold">Recurrence:</Col>
              <Col xs={8} className="text-muted">{record.recurrence_display}</Col>
            </Row>
          )}

          <Row className="mb-0">
            <Col xs={4} className="fw-semibold">Description:</Col>
            <Col xs={8} className="text-muted" style={{ whiteSpace: 'pre-wrap' }}>
              {record.description || 'No description provided'}
            </Col>
          </Row>
        </div>
      ) : (
        <div className="text-center py-3 text-muted">No record details loaded.</div>
      )}
    </AppModal>
  );
}
