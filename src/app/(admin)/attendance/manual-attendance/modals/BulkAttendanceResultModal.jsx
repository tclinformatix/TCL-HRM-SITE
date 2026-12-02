'use client';

import React from 'react';
import { Row, Col, Card, Table } from 'react-bootstrap';
import { AppModal, IconifyIcon } from '@/core';

/**
 * BulkAttendanceResultModal
 * Displays summary KPIs and per-employee error breakdown after a Bulk Update run.
 */
export default function BulkAttendanceResultModal({ show, onHide, result }) {
  if (!result) return null;

  const { summary = {}, errors = [], date } = result;
  const totalAttempted = summary.total_employees ?? summary.total_attempted ?? 0;
  const successfulCreations = summary.total_created || 0;
  const successfulUpdates = summary.total_updated || 0;
  const totalSuccessful =
    summary.total_created !== undefined || summary.total_updated !== undefined
      ? successfulCreations + successfulUpdates
      : summary.successful_creations || 0;
  const errorsCount = summary.errors_count || 0;

  const hasDateRange = Boolean(result.start_date && result.end_date);
  const dateDisplay = hasDateRange
    ? `${result.start_date} to ${result.end_date}`
    : date || 'Selected date';

  return (
    <AppModal
      guideId="manual-attendance.result"
      show={show}
      onHide={onHide}
      title="Bulk Submission Summary"
      size="lg"
      showSubmit={false}
      cancelLabel="Close"
      cancelVariant="primary"
    >
      <div className="mb-4">
        <h6 className="text-muted fs-13 mb-3">
          Submission status for: <strong className="text-body">{dateDisplay}</strong>
        </h6>

        <Row className="g-3 mb-4">
          <Col xs={12} md={4}>
            <Card className="border shadow-none bg-body-tertiary h-100">
              <Card.Body className="d-flex align-items-center gap-3 p-3">
                <div
                  className="avatar-md bg-info-subtle text-info rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                  style={{ width: 44, height: 44 }}
                >
                  <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-22" />
                </div>
                <div className="min-w-0">
                  <h4 className="fw-bold mb-0 text-body">{totalAttempted}</h4>
                  <span className="text-muted fs-12 fw-medium">Total Employees</span>
                </div>
              </Card.Body>
            </Card>
          </Col>

          <Col xs={12} md={4}>
            <Card className="border shadow-none bg-success-subtle bg-opacity-10 h-100">
              <Card.Body className="d-flex align-items-center gap-3 p-3">
                <div
                  className="avatar-md bg-success-subtle text-success rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                  style={{ width: 44, height: 44 }}
                >
                  <IconifyIcon icon="solar:check-circle-broken" className="fs-22" />
                </div>
                <div className="min-w-0">
                  <h4 className="fw-bold text-success mb-0">{totalSuccessful}</h4>
                  <span className="text-muted fs-12 fw-medium">Successfully Processed</span>
                </div>
              </Card.Body>
            </Card>
          </Col>

          <Col xs={12} md={4}>
            <Card className="border shadow-none bg-danger-subtle bg-opacity-10 h-100">
              <Card.Body className="d-flex align-items-center gap-3 p-3">
                <div
                  className="avatar-md bg-danger-subtle text-danger rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                  style={{ width: 44, height: 44 }}
                >
                  <IconifyIcon icon="solar:danger-circle-broken" className="fs-22" />
                </div>
                <div className="min-w-0">
                  <h4 className="fw-bold text-danger mb-0">{errorsCount}</h4>
                  <span className="text-muted fs-12 fw-medium">Errors / Failed</span>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>

        {errors.length > 0 ? (
          <div>
            <h6 className="fw-bold text-body fs-14 mb-2 d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:unread-broken" className="text-danger fs-18" />
              Failed Records ({errors.length})
            </h6>
            <div
              className="table-responsive border rounded-3"
              style={{ maxHeight: '280px', overflowY: 'auto' }}
            >
              <Table size="sm" hover className="mb-0 align-middle">
                <thead className="bg-body-secondary sticky-top" style={{ zIndex: 1 }}>
                  <tr>
                    <th
                      className="py-2 px-3 fs-12 text-muted text-uppercase"
                      style={{ width: '150px' }}
                    >
                      Employee ID
                    </th>
                    {hasDateRange && (
                      <th
                        className="py-2 px-3 fs-12 text-muted text-uppercase"
                        style={{ width: '120px' }}
                      >
                        Date
                      </th>
                    )}
                    <th className="py-2 px-3 fs-12 text-muted text-uppercase">
                      Reason for Failure
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {errors.map((err, idx) => (
                    <tr key={idx}>
                      <td className="py-2 px-3 font-monospace fw-semibold text-secondary fs-12">
                        {err.employee_id}
                      </td>
                      {hasDateRange && (
                        <td className="py-2 px-3 text-body fs-12">{err.date || '—'}</td>
                      )}
                      <td className="py-2 px-3 text-danger fs-12 fw-medium">
                        {err.error || 'Unknown error occurred'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </div>
        ) : (
          <div className="text-center py-4 border rounded bg-success-subtle bg-opacity-10">
            <IconifyIcon icon="solar:verified-check-broken" className="text-success fs-40 mb-2" />
            <h6 className="fw-bold text-success">All Records Updated Successfully!</h6>
            <p className="text-muted small mb-0">
              No errors occurred during this manual attendance run.
            </p>
          </div>
        )}
      </div>
    </AppModal>
  );
}
