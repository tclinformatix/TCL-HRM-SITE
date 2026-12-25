'use client';

import React from 'react';
import { Row, Col, Spinner } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { AppModal } from '@/core';
import { manualTaxApi } from '../utils/manualTaxApi';

const formatAmount = (val) => {
  if (val === null || val === undefined || val === '') return '—';
  const num = Number(val);
  if (!Number.isFinite(num)) return '—';
  return num.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const DetailField = ({ label, value, isMonospace = false }) => (
  <div className="pb-3 border-bottom border-light">
    <div className="fs-12 text-muted fw-semibold text-uppercase mb-1">{label}</div>
    <div className={`fs-14 fw-medium text-body ${isMonospace ? 'font-monospace' : ''}`.trim()}>
      {value !== null && value !== undefined && value !== '' ? value : '—'}
    </div>
  </div>
);

export default function ViewManualTaxModal({ show, onHide, recordId }) {
  const {
    data: details,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['manual-tax', 'detail', recordId],
    queryFn: () => manualTaxApi.getDetails(recordId),
    enabled: Boolean(show && recordId),
    staleTime: 30 * 1000,
  });

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Manual Tax Details"
      size="lg"
      showSubmit={false}
      cancelLabel="Close"
    >
      {isLoading ? (
        <div className="d-flex justify-content-center align-items-center py-5">
          <Spinner animation="border" variant="primary" role="status" className="me-2" />
          <span className="text-muted fw-medium">Loading details...</span>
        </div>
      ) : error ? (
        <div className="text-center py-4">
          <div className="text-danger fw-semibold mb-2">Error</div>
          <div className="text-muted">{error.message || 'Failed to load details.'}</div>
        </div>
      ) : details ? (
        <Row className="g-3">
          <Col md={6}>
            <DetailField label="Employee ID" value={details.employee} isMonospace />
          </Col>
          <Col md={6}>
            <DetailField label="Employee Name" value={details.employee_name} />
          </Col>

          <Col md={12}>
            <DetailField label="Company Name" value={details.company_name} />
          </Col>

          <Col md={12}>
            <DetailField label="Tax Amount" value={formatAmount(details.amount)} isMonospace />
          </Col>
        </Row>
      ) : (
        <div className="text-center py-4 text-muted">No details found.</div>
      )}
    </AppModal>
  );
}
