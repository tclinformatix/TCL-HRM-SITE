'use client';

import React from 'react';
import { Col, Row, Spinner } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { AppModal, StatusBadge, formatDateText } from '@/core';
import { payPeriodApi } from '../utils/payPeriodApi';

const formatDateTime = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export default function ViewPayPeriodModal({ show, onHide, recordId }) {
  const { data: details, isLoading } = useQuery({
    queryKey: ['pay-period-quick-view', recordId],
    queryFn: () => payPeriodApi.getDetails(recordId),
    enabled: Boolean(show && recordId),
  });

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Pay Period Details"
      size="md"
      showSubmit={false}
      cancelLabel="Close"
    >
      {isLoading ? (
        <div className="text-center py-4">
          <Spinner animation="border" variant="primary" size="sm" className="me-2" />
          <span className="text-muted">Loading details…</span>
        </div>
      ) : details ? (
        <div className="p-1">
          <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom border-light-subtle">
            <div>
              <h5 className="fs-15 fw-bold text-body mb-0">{details.period_name}</h5>
              <small className="text-muted font-monospace">ID: #{details.id}</small>
            </div>
            <StatusBadge value={details.status} />
          </div>

          <Row className="g-3">
            <Col xs={12}>
              <div className="bg-body-tertiary bg-opacity-50 p-2 rounded border border-light-subtle">
                <small className="text-muted d-block fs-11 text-uppercase fw-semibold mb-1">
                  Company
                </small>
                <div className="fw-semibold text-body fs-13">
                  {details.company_name || '—'} ({details.company_short_name || '—'})
                </div>
              </div>
            </Col>

            <Col xs={6}>
              <small className="text-muted d-block fs-11 text-uppercase fw-semibold mb-1">
                Start Date
              </small>
              <div className="text-body fw-semibold fs-13 font-monospace">
                {formatDateText(details.start_date)}
              </div>
            </Col>

            <Col xs={6}>
              <small className="text-muted d-block fs-11 text-uppercase fw-semibold mb-1">
                End Date
              </small>
              <div className="text-body fw-semibold fs-13 font-monospace">
                {formatDateText(details.end_date)}
              </div>
            </Col>

            <Col xs={6}>
              <small className="text-muted d-block fs-11 text-uppercase fw-semibold mb-1">
                Payment Date
              </small>
              <div className="text-body fw-semibold fs-13 font-monospace">
                {formatDateText(details.payment_date)}
              </div>
            </Col>

            <Col xs={6}>
              <small className="text-muted d-block fs-11 text-uppercase fw-semibold mb-1">
                Days Count
              </small>
              <div className="text-body fw-semibold fs-13">
                {details.days_count != null ? `${details.days_count} days` : '—'}
              </div>
            </Col>

            <Col xs={6}>
              <small className="text-muted d-block fs-11 text-uppercase fw-semibold mb-1">
                Processed Date
              </small>
              <div className="text-body fw-semibold fs-13 font-monospace">
                {formatDateText(details.payroll_processed_date)}
              </div>
            </Col>

            <Col xs={6}>
              <small className="text-muted d-block fs-11 text-uppercase fw-semibold mb-1">
                Finalized Date
              </small>
              <div className="text-body fw-semibold fs-13 font-monospace">
                {formatDateText(details.payroll_finalized_date)}
              </div>
            </Col>

            <Col xs={6}>
              <small className="text-muted d-block fs-11 text-uppercase fw-semibold mb-1">
                Created At
              </small>
              <div className="text-muted fs-12 font-monospace">
                {formatDateTime(details.created_at)}
              </div>
            </Col>

            <Col xs={6}>
              <small className="text-muted d-block fs-11 text-uppercase fw-semibold mb-1">
                Last Updated
              </small>
              <div className="text-muted fs-12 font-monospace">
                {formatDateTime(details.updated_at)}
              </div>
            </Col>
          </Row>
        </div>
      ) : (
        <div className="text-center py-4 text-muted">No details found.</div>
      )}
    </AppModal>
  );
}
