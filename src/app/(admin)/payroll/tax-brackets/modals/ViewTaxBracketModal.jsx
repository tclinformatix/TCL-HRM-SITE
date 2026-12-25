'use client';

import React from 'react';
import { Row, Col, Spinner } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { AppModal, StatusBadge, formatDateText } from '@/core';
import { taxBracketApi } from '../utils/taxBracketApi';

const formatAmount = (val) => {
  if (val === null || val === undefined || val === '') return '—';
  const num = Number(val);
  if (!Number.isFinite(num)) return '—';
  return num.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const DetailField = ({ label, value, isMonospace = false, extraClass = '' }) => (
  <div className="pb-3 border-bottom border-light">
    <div className="fs-12 text-muted fw-semibold text-uppercase mb-1">{label}</div>
    <div
      className={`fs-14 fw-medium text-body ${isMonospace ? 'font-monospace' : ''} ${extraClass}`.trim()}
    >
      {value !== null && value !== undefined && value !== '' ? value : '—'}
    </div>
  </div>
);

export default function ViewTaxBracketModal({ show, onHide, recordId }) {
  const {
    data: details,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['tax-brackets', 'detail', recordId],
    queryFn: () => taxBracketApi.getDetails(recordId),
    enabled: Boolean(show && recordId),
    staleTime: 30 * 1000,
  });

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Tax Bracket Details"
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
            <DetailField label="Bracket Name" value={details.bracket_name} />
          </Col>
          <Col md={6}>
            <DetailField label="Status" value={<StatusBadge value={details.is_active} />} />
          </Col>

          <Col md={6}>
            <DetailField label="Company Name" value={details.company_name} />
          </Col>
          <Col md={6}>
            <DetailField label="Gender" value={details.gender} extraClass="text-capitalize" />
          </Col>

          <Col md={6}>
            <DetailField label="Min Amount" value={formatAmount(details.min_amount)} isMonospace />
          </Col>
          <Col md={6}>
            <DetailField
              label="Max Amount"
              value={
                details.max_amount !== null && details.max_amount !== undefined
                  ? formatAmount(details.max_amount)
                  : 'Rest of Income (No Limit)'
              }
              isMonospace
            />
          </Col>

          <Col md={6}>
            <DetailField
              label="Tax Rate"
              value={
                details.tax_rate !== null && details.tax_rate !== undefined
                  ? `${Number(details.tax_rate).toFixed(2)}%`
                  : '—'
              }
              isMonospace
            />
          </Col>
          <Col md={6}>
            <DetailField label="Effective From" value={details.effective_from} isMonospace />
          </Col>

          <Col md={6}>
            <DetailField label="Effective To" value={details.effective_to} isMonospace />
          </Col>
          <Col md={6}>
            <DetailField
              label="Created At"
              value={details.created_at ? formatDateText(details.created_at) : '—'}
              isMonospace
            />
          </Col>

          <Col md={6}>
            <DetailField
              label="Last Updated At"
              value={details.updated_at ? formatDateText(details.updated_at) : '—'}
              isMonospace
            />
          </Col>
        </Row>
      ) : (
        <div className="text-center py-4 text-muted">No details found.</div>
      )}
    </AppModal>
  );
}
