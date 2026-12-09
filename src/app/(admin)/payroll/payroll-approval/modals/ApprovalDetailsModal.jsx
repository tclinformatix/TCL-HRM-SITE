'use client';

import React from 'react';
import { Badge, Col, Row, Spinner } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { AppButton, AppModal, formatCurrency } from '@/core';
import {
  getAllCommentsFormatted,
  getApprovalStatusVariant,
  payrollApprovalApi,
} from '../utils/payrollApprovalApi';
import ApprovalLayerStatusTable from '../components/ApprovalLayerStatusTable';

export default function ApprovalDetailsModal({
  show,
  onHide,
  approvalId = null,
  onOpenPayrollRun,
}) {
  const { data: approval = null, isLoading: loadingApproval } = useQuery({
    queryKey: ['payroll-approval', 'detail', approvalId],
    queryFn: () => payrollApprovalApi.getById(approvalId),
    enabled: Boolean(show && approvalId),
    staleTime: 30 * 1000,
  });

  const payrollRunId = approval?.payroll_run;

  const { data: payrollRunData = null, isLoading: loadingRun } = useQuery({
    queryKey: ['payroll-approval', 'run', payrollRunId],
    queryFn: () => payrollApprovalApi.getPayrollRun(payrollRunId),
    enabled: Boolean(show && payrollRunId),
    staleTime: 30 * 1000,
  });

  const { data: layerStatuses = [], isLoading: loadingStatuses } = useQuery({
    queryKey: ['payroll-approval', 'statuses', payrollRunId],
    queryFn: () => payrollApprovalApi.getApprovalStatuses(payrollRunId),
    enabled: Boolean(show && payrollRunId),
    staleTime: 30 * 1000,
  });

  const loading = loadingApproval || loadingRun || loadingStatuses;
  const commentHistory = getAllCommentsFormatted(approval?.comments);

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Approval Details"
      size="lg"
      showSubmit={false}
      cancelLabel="Close"
      extraFooterContent={
        approval?.payroll_run && onOpenPayrollRun ? (
          <AppButton
            variant="soft-primary"
            size="sm"
            icon="solar:document-text-broken"
            onClick={() => onOpenPayrollRun(approval)}
          >
            View Payroll Run
          </AppButton>
        ) : null
      }
    >
      {loading ? (
        <div className="text-center py-4">
          <Spinner animation="border" size="sm" variant="primary" />
          <span className="ms-2 small text-muted">Loading approval details...</span>
        </div>
      ) : approval ? (
        <div>
          <Row className="g-3 mb-3">
            <Col md={6}>
              <h6>Payroll Information</h6>
              <div className="small">
                <div>
                  <strong>Run Name:</strong>{' '}
                  {payrollRunData?.run_name || approval.payroll_run_name || '—'}
                </div>
                <div>
                  <strong>Company:</strong> {approval.company_name || '—'}
                </div>
                <div>
                  <strong>Pay Period:</strong> {approval.pay_period_name || '—'}
                </div>
              </div>
            </Col>
            <Col md={6}>
              <h6>Approval Information</h6>
              <div className="small">
                <div>
                  <strong>Layer:</strong> Layer {approval.signatory_layer_number}
                </div>
                <div>
                  <strong>Status:</strong>{' '}
                  <Badge bg={getApprovalStatusVariant(approval.status)}>
                    {approval.status}
                  </Badge>
                </div>
                {approval.can_override && (
                  <div className="mt-1">
                    <Badge bg="warning" text="dark">
                      Override Authority
                    </Badge>
                  </div>
                )}
              </div>
            </Col>
          </Row>

          {payrollRunData && (
            <div className="mb-3">
              <h6>Payroll Summary</h6>
              <div className="bg-body-tertiary border p-3 rounded small">
                <div>
                  <strong>Total Employees:</strong> {payrollRunData.total_employees}
                </div>
                <div>
                  <strong>Total Gross Pay:</strong>{' '}
                  {formatCurrency(payrollRunData.total_gross_pay || 0)}
                </div>
                <div>
                  <strong>Total Deductions:</strong>{' '}
                  {formatCurrency(payrollRunData.total_deductions || 0)}
                </div>
                <div>
                  <strong>Total Net Pay:</strong>{' '}
                  {formatCurrency(payrollRunData.total_net_pay || 0)}
                </div>
                <div>
                  <strong>Status:</strong>{' '}
                  <Badge bg={getApprovalStatusVariant(payrollRunData.status)}>
                    {payrollRunData.status}
                  </Badge>
                </div>
              </div>
            </div>
          )}

          {commentHistory.length > 0 && (
            <div className="mb-3">
              <h6>Comments</h6>
              <div className="bg-body-tertiary border p-3 rounded">
                {commentHistory.map(({ timestamp, comment }, idx) => (
                  <div
                    key={`${timestamp}-${idx}`}
                    className={idx < commentHistory.length - 1 ? 'mb-2 pb-2 border-bottom' : ''}
                  >
                    <div className="small text-muted mb-1">{timestamp}</div>
                    <div>{comment}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {layerStatuses.length > 0 && (
            <div>
              <h6>All Layer Status</h6>
              <ApprovalLayerStatusTable items={layerStatuses} />
            </div>
          )}
        </div>
      ) : null}
    </AppModal>
  );
}
