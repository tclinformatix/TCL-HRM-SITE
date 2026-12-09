'use client';

import React from 'react';
import { Alert, Badge, Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap';
import { AppModal, IconifyIcon } from '@/core';
import { getApprovalStatusVariant } from '../utils/payrollApprovalApi';

export default function OverrideConfirmModal({
  show,
  onHide,
  pendingOverride = null,
  onConfirm,
}) {
  const approval = pendingOverride?.approval;
  const isApproveOverride = Boolean(pendingOverride?.isApproveOverride);

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Override Confirmation Required"
      titleClassName="text-warning"
      size="lg"
      onSubmit={onConfirm}
      submitLabel={isApproveOverride ? 'Proceed to Approve' : 'Proceed to Reject'}
      submitVariant={isApproveOverride ? 'success' : 'danger'}
      submitIcon={
        isApproveOverride ? 'solar:check-circle-broken' : 'solar:close-circle-broken'
      }
      cancelLabel="Cancel"
    >
      {approval && (
        <div>
          <Alert variant="warning" className="mb-3">
            <div className="d-flex align-items-start gap-2">
              <IconifyIcon icon="solar:danger-triangle-broken" className="fs-20 mt-1" />
              <div>
                <div className="fw-semibold mb-1">
                  {isApproveOverride ? 'Override Rejection' : 'Override Approval'}
                </div>
                <p className="mb-0 small">
                  {isApproveOverride
                    ? 'You are about to override a rejected payroll run. This will approve the payroll and trigger the next steps in the payroll process.'
                    : 'You are about to override an approved payroll run. This will reject the payroll and revert it to calculated status.'}
                </p>
              </div>
            </div>
          </Alert>

          <Card className="mb-3 border">
            <CardHeader className="py-2">
              <h6 className="mb-0 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:document-text-broken" />
                Payroll Run Details
              </h6>
            </CardHeader>
            <CardBody className="py-2">
              <Row className="g-2">
                <Col md={6}>
                  <small className="text-muted d-block">Run Name</small>
                  <strong>{approval.payroll_run_name}</strong>
                </Col>
                <Col md={6}>
                  <small className="text-muted d-block">Pay Period</small>
                  <span>{approval.pay_period_name}</span>
                </Col>
                <Col md={6}>
                  <small className="text-muted d-block">Company</small>
                  <span>{approval.company_name}</span>
                </Col>
                <Col md={6}>
                  <small className="text-muted d-block">Current Status</small>
                  <Badge bg={getApprovalStatusVariant(approval.status)}>
                    {approval.status}
                  </Badge>
                </Col>
              </Row>
            </CardBody>
          </Card>

          <div className="text-center mb-3">
            <div className="d-inline-flex align-items-center gap-3">
              <Badge bg={getApprovalStatusVariant(approval.status)} className="px-3 py-2">
                Current: {approval.status}
              </Badge>
              <IconifyIcon icon="solar:arrow-right-broken" className="text-muted" />
              <Badge bg={isApproveOverride ? 'success' : 'danger'} className="px-3 py-2">
                New: {isApproveOverride ? 'Approved' : 'Rejected'}
              </Badge>
            </div>
          </div>

          <Alert variant="light" className="border mb-0 py-2 small">
            <div className="d-flex align-items-start gap-2">
              <IconifyIcon icon="solar:shield-check-broken" className="text-primary mt-1" />
              <div>
                <strong>Highest-layer override authority:</strong> Your decision will override the
                current status, notify HR automatically, and be logged in the audit trail.
              </div>
            </div>
          </Alert>
        </div>
      )}
    </AppModal>
  );
}
