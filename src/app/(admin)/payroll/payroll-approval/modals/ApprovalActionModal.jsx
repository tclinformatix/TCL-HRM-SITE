'use client';

import React, { useEffect, useMemo } from 'react';
import { Alert, Badge, Spinner } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  IconifyIcon,
  RHFTextarea,
  formatCurrency,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { buildPayrollApprovalSchema } from '../schemas/payrollApprovalSchema';
import {
  getApprovalStatusVariant,
  isOverrideTransition,
  payrollApprovalApi,
} from '../utils/payrollApprovalApi';
import ApprovalLayerStatusTable from '../components/ApprovalLayerStatusTable';

export default function ApprovalActionModal({
  show,
  onHide,
  action = 'approve',
  approval = null,
  onSubmit,
  submitting = false,
}) {
  const isOverride = isOverrideTransition(action, approval);
  const requiresComment = action === 'reject' || isOverride;

  const schema = useMemo(
    () => buildPayrollApprovalSchema({ action, isOverride }),
    [action, isOverride]
  );

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { comment: '' },
  });

  useEffect(() => {
    if (show) {
      form.reset({ comment: '' });
    }
  }, [show, approval?.id, action, form]);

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

  const title = isOverride
    ? action === 'approve'
      ? 'Override and Approve Payroll Run'
      : 'Override and Reject Payroll Run'
    : action === 'approve'
      ? 'Approve Payroll Run'
      : 'Reject Payroll Run';

  const submitLabel = submitting
    ? isOverride
      ? 'Overriding...'
      : action === 'approve'
        ? 'Approving...'
        : 'Rejecting...'
    : isOverride
      ? action === 'approve'
        ? 'Override and Approve'
        : 'Override and Reject'
      : action === 'approve'
        ? 'Approve'
        : 'Reject';

  const commentLabel = isOverride
    ? 'Override Reason'
    : action === 'approve'
      ? 'Comments'
      : 'Rejection Reason';

  const commentPlaceholder = isOverride
    ? action === 'approve'
      ? 'Enter reason for overriding the rejection...'
      : 'Enter reason for overriding the approval...'
    : action === 'approve'
      ? 'Enter any comments for approval...'
      : 'Please provide a reason for rejection...';

  const handleValidSubmit = async (values) => {
    if (!approval?.id) return;
    try {
      await onSubmit({
        approvalId: approval.id,
        action,
        comment: values.comment,
      });
    } catch (err) {
      handleFormError(err, form.setError);
      showToast(
        err?.message || `Failed to ${action} payroll request.`,
        'danger'
      );
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={title}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={submitLabel}
      submitVariant={action === 'approve' ? 'success' : 'danger'}
      submitIcon={
        action === 'approve' ? 'solar:check-circle-broken' : 'solar:close-circle-broken'
      }
    >
      {(loadingRun || loadingStatuses) && (
        <div className="text-center py-3 mb-3">
          <Spinner animation="border" size="sm" variant="primary" />
          <span className="ms-2 small text-muted">Loading payroll details...</span>
        </div>
      )}

      {approval && payrollRunData && (
        <div className="mb-3">
          <h6 className="mb-2">Payroll Run Details</h6>
          <div className="bg-body-tertiary border p-3 rounded small">
            <div>
              <strong>Run Name:</strong> {payrollRunData.run_name}
            </div>
            <div>
              <strong>Company:</strong> {approval.company_name}
            </div>
            <div>
              <strong>Pay Period:</strong> {approval.pay_period_name}
            </div>
            <div>
              <strong>Total Employees:</strong> {payrollRunData.total_employees}
            </div>
            <div>
              <strong>Total Gross Pay:</strong> {formatCurrency(payrollRunData.total_gross_pay || 0)}
            </div>
            <div>
              <strong>Total Net Pay:</strong> {formatCurrency(payrollRunData.total_net_pay || 0)}
            </div>
            <div>
              <strong>Current Status:</strong>{' '}
              <Badge bg={getApprovalStatusVariant(approval.status)}>{approval.status}</Badge>
            </div>
          </div>
        </div>
      )}

      {isOverride && approval && (
        <Alert variant="warning" className="mb-3 py-2 small">
          <IconifyIcon icon="solar:shield-warning-broken" className="me-2" />
          <strong>Override Action:</strong> You are about to override the current{' '}
          {String(approval.status || '').toLowerCase()} status as the highest layer approver.
        </Alert>
      )}

      {layerStatuses.length > 0 && (
        <div className="mb-3">
          <h6 className="mb-2">Current Approval Status</h6>
          <ApprovalLayerStatusTable items={layerStatuses} />
        </div>
      )}

      <RHFTextarea
        name="comment"
        control={form.control}
        label={commentLabel}
        required={requiresComment}
        rows={4}
        placeholder={commentPlaceholder}
        disabled={submitting}
      />
    </CrudModal>
  );
}
