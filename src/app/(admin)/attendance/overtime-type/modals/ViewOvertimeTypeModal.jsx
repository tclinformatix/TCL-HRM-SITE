'use client';

import React from 'react';
import { Row, Col, Spinner } from 'react-bootstrap';
import { AppModal, AppBadge, StatusBadge } from '@/core';
import { CALCULATION_TYPE_META } from '../config/form.config';

/**
 * ViewOvertimeTypeModal
 * Read-only details modal for an Overtime Type record.
 */
export default function ViewOvertimeTypeModal({
  show,
  onHide,
  record,
  loading = false,
}) {
  const calcMeta = record?.calculation_type
    ? CALCULATION_TYPE_META[record.calculation_type] || {
        label: record.calculation_type,
        variant: 'primary',
      }
    : null;

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Overtime Type Details"
      size="md"
      showSubmit={false}
      cancelLabel="Close"
    >
      {loading ? (
        <div className="text-center py-4">
          <Spinner animation="border" variant="primary" />
          <p className="text-muted mt-2">Loading details...</p>
        </div>
      ) : record ? (
        <div className="py-2">
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">
              Overtime Name:
            </Col>
            <Col xs={8} className="text-muted">
              {record.overtime_name || '—'}
            </Col>
          </Row>
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">
              Company Name:
            </Col>
            <Col xs={8} className="text-muted">
              {record.company_name || '—'}
            </Col>
          </Row>
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">
              Calculation Type:
            </Col>
            <Col xs={8}>
              {calcMeta ? (
                <AppBadge variant={calcMeta.variant} size="sm">
                  {calcMeta.label}
                </AppBadge>
              ) : (
                '—'
              )}
            </Col>
          </Row>
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">
              Rate Multiplier:
            </Col>
            <Col xs={8} className="text-body font-monospace fw-semibold">
              {record.rate_multiplier != null && record.rate_multiplier !== ''
                ? `${record.rate_multiplier}x`
                : '—'}
            </Col>
          </Row>
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">
              Status:
            </Col>
            <Col xs={8}>
              <StatusBadge value={record.is_active} />
            </Col>
          </Row>
          <Row className="mb-3">
            <Col xs={4} className="fw-semibold">
              Description:
            </Col>
            <Col xs={8} className="text-muted text-wrap" style={{ whiteSpace: 'pre-wrap' }}>
              {record.description || '—'}
            </Col>
          </Row>
        </div>
      ) : (
        <div className="text-center py-4 text-muted">No record selected.</div>
      )}
    </AppModal>
  );
}
