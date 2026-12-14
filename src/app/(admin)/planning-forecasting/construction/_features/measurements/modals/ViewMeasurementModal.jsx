'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge, Col, Row, Spinner, Table } from 'react-bootstrap';
import { AppModal, IconifyIcon, StatusBadge } from '@/core';
import formatDate from '@/utils/formatDate';
import { formatAmount, formatMoney } from '@/utils/numberFormatter';
import { measurementApi } from '../../../utils/constructionApi';

const ViewMeasurementModal = ({
  show = false,
  onHide = () => {},
  measurementId,
  details: prefetchedDetails = null,
}) => {
  const { data: fetchedDetails, isLoading } = useQuery({
    queryKey: ['construction-measurement-view', measurementId],
    enabled: Boolean(show && !prefetchedDetails && measurementId),
    queryFn: () => measurementApi.getById(measurementId),
  });

  const details = prefetchedDetails || fetchedDetails || null;

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="lg"
      title={`Work Measurement Details — ${details?.measurement_no || 'Loading…'}`}
      showSubmit={false}
      cancelLabel="Close"
    >
      {isLoading ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" role="status" className="mb-2" />
          <div className="text-muted small">Loading measurement details…</div>
        </div>
      ) : !details ? (
        <div className="text-center py-4 text-muted small">
          No measurement details found.
        </div>
      ) : (
        <div className="d-flex flex-column gap-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center bg-body-tertiary p-3 rounded gap-3">
            <div className="d-flex align-items-center gap-2">
              <span className="text-muted small">Status:</span>
              <StatusBadge
                value={details.status}
                status_display={details.status_display}
              />
              {details.is_joint_measurement && (
                <Badge
                  bg="success-subtle"
                  className="text-success border border-success-subtle py-1 px-2"
                >
                  <IconifyIcon
                    icon="solar:users-group-two-rounded-broken"
                    className="me-1"
                  />
                  Joint Measurement
                </Badge>
              )}
            </div>
            <div className="d-flex align-items-center gap-2 small text-muted">
              <IconifyIcon
                icon="solar:calendar-date-broken"
                className="fs-16 text-primary"
              />
              <span>Period:</span>
              <span className="fw-semibold text-body-emphasis">
                {details.period_from ? formatDate(details.period_from) : '—'} to{' '}
                {details.period_to ? formatDate(details.period_to) : '—'}
              </span>
            </div>
          </div>

          <div>
            <h6 className="fw-semibold text-muted text-uppercase fs-12 mb-3">
              Scope & Location
            </h6>
            <Row className="g-3">
              <Col md={6}>
                <div className="text-muted small mb-1">Project</div>
                <div className="fw-medium font-monospace">
                  {details.project_code || details.project || '—'}
                </div>
              </Col>
              <Col md={6}>
                <div className="text-muted small mb-1">Location Reference</div>
                <div className="fw-medium">{details.location_ref || '—'}</div>
              </Col>
              <Col md={6}>
                <div className="text-muted small mb-1">BOQ Line</div>
                <div className="fw-medium">
                  <code className="text-primary me-2">
                    {details.boq_code || '—'}
                  </code>
                  {details.boq_description && (
                    <span className="text-secondary small">
                      ({details.boq_description})
                    </span>
                  )}
                </div>
              </Col>
              <Col md={6}>
                <div className="text-muted small mb-1">Schedule Task</div>
                <div className="fw-medium">
                  {details.schedule_task
                    ? typeof details.schedule_task === 'object'
                      ? `${details.schedule_task.wbs_code || ''} - ${details.schedule_task.task_name || ''}`
                      : details.schedule_task
                    : '—'}
                </div>
              </Col>
            </Row>
          </div>

          <div>
            <h6 className="fw-semibold text-muted text-uppercase fs-12 mb-3">
              Quantities & Measured Value
            </h6>
            <Table responsive bordered hover size="sm" className="align-middle mb-0">
              <thead className="table-light">
                <tr className="text-muted font-monospace fs-12">
                  <th className="text-end">BOQ Qty</th>
                  <th className="text-end">Previous Cum Qty</th>
                  <th className="text-end text-primary">Current Qty</th>
                  <th className="text-end">Cumulative Qty</th>
                  <th className="text-end">Rate Snapshot</th>
                  <th className="text-end fw-semibold">Measured Value</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="text-end font-monospace">
                    {details.boq_quantity != null
                      ? formatAmount(details.boq_quantity)
                      : '—'}
                  </td>
                  <td className="text-end font-monospace">
                    {details.previous_cum_qty != null
                      ? formatAmount(details.previous_cum_qty)
                      : '—'}
                  </td>
                  <td className="text-end font-monospace text-primary fw-medium">
                    {details.current_qty != null
                      ? formatAmount(details.current_qty)
                      : '—'}
                  </td>
                  <td className="text-end font-monospace fw-medium">
                    {details.cumulative_qty != null
                      ? formatAmount(details.cumulative_qty)
                      : '—'}
                  </td>
                  <td className="text-end font-monospace">
                    {details.rate_snapshot != null
                      ? formatMoney(details.rate_snapshot)
                      : '—'}
                  </td>
                  <td className="text-end font-monospace fw-bold text-success">
                    {details.measured_value != null
                      ? formatMoney(details.measured_value)
                      : '—'}
                  </td>
                </tr>
              </tbody>
            </Table>
          </div>

          <div className="bg-body-tertiary border p-3 rounded">
            <h6 className="fw-semibold text-muted text-uppercase fs-12 mb-2">
              Record Metadata
            </h6>
            <Row className="g-2 text-muted small">
              <Col sm={6}>
                <div className="d-flex align-items-center gap-1">
                  <IconifyIcon
                    icon="solar:user-broken"
                    className="text-secondary"
                  />
                  <span>Measured By:</span>
                  <strong className="text-body-emphasis font-monospace ms-1">
                    {details.measured_by || '—'}
                  </strong>
                </div>
              </Col>
              <Col sm={6}>
                <div className="d-flex align-items-center gap-1">
                  <IconifyIcon
                    icon="solar:calendar-add-broken"
                    className="text-secondary"
                  />
                  <span>Created At:</span>
                  <span className="text-body-emphasis ms-1">
                    {details.created_at ? formatDate(details.created_at) : '—'}
                  </span>
                </div>
              </Col>
              {details.verified_by && (
                <>
                  <Col sm={6}>
                    <div className="d-flex align-items-center gap-1">
                      <IconifyIcon
                        icon="solar:shield-check-broken"
                        className="text-success"
                      />
                      <span>Verified By:</span>
                      <strong className="text-body-emphasis font-monospace ms-1">
                        {details.verified_by}
                      </strong>
                    </div>
                  </Col>
                  <Col sm={6}>
                    <div className="d-flex align-items-center gap-1">
                      <IconifyIcon
                        icon="solar:calendar-check-broken"
                        className="text-success"
                      />
                      <span>Verified At:</span>
                      <span className="text-body-emphasis ms-1">
                        {details.verified_at ? formatDate(details.verified_at) : '—'}
                      </span>
                    </div>
                  </Col>
                </>
              )}
            </Row>
          </div>
        </div>
      )}
    </AppModal>
  );
};

export default ViewMeasurementModal;
