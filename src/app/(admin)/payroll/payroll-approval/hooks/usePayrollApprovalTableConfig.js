'use client';

import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { IconifyIcon, defineColumn } from '@/core';
import { getApprovalStatusVariant } from '../utils/payrollApprovalApi';

export function usePayrollApprovalTableConfig({
  can = {},
  onViewDetails,
  onViewPayrollRun,
  onApprove,
  onReject,
} = {}) {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'payroll_run_name',
        label: 'Payroll Run',
        minWidth: 180,
        render: (val) => <div className="fw-medium">{val || '—'}</div>,
      }),
      defineColumn({
        key: 'company_name',
        label: 'Company',
        minWidth: 160,
        render: (val) => <div className="fw-medium">{val || '—'}</div>,
      }),
      defineColumn({
        key: 'pay_period_name',
        label: 'Pay Period',
        width: 150,
        render: (val) => (val ? <Badge bg="info">{val}</Badge> : '—'),
      }),
      defineColumn({
        key: 'signatory_layer_number',
        label: 'Layer',
        width: 140,
        align: 'center',
        render: (val, row) => (
          <div className="d-flex flex-column align-items-center gap-1">
            <Badge bg="primary">Layer {val}</Badge>
            {row?.can_override && (
              <Badge
                bg="warning"
                text="dark"
                className="small d-inline-flex align-items-center gap-1"
              >
                <IconifyIcon icon="solar:shield-star-broken" className="fs-11" />
                Highest Layer
              </Badge>
            )}
          </div>
        ),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        width: 155,
        render: (val, row) => (
          <div className="d-flex flex-column align-items-start gap-1">
            <Badge bg={getApprovalStatusVariant(val)}>{val || '—'}</Badge>
            {row?.can_override && (
              <Badge
                bg="warning"
                text="dark"
                className="small d-inline-flex align-items-center gap-1"
              >
                <IconifyIcon icon="solar:shield-star-broken" className="fs-11" />
                Can Override
              </Badge>
            )}
            {row?.can_override && (val === 'Approved' || val === 'Rejected') && (
              <small className="text-muted fs-10">
                {val === 'Approved' ? 'Can still reject' : 'Can re-approve'}
              </small>
            )}
          </div>
        ),
      }),
    ],
    []
  );

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        onClick: (row) => onViewDetails?.(row),
      },
      {
        key: 'view-run',
        label: 'View Payroll Run',
        icon: 'solar:document-text-broken',
        variant: 'soft-primary',
        visible: (row) => Boolean(row?.payroll_run && onViewPayrollRun),
        onClick: (row) => onViewPayrollRun?.(row),
      },
      {
        key: 'approve',
        label: 'Approve',
        icon: 'solar:check-circle-broken',
        variant: 'soft-success',
        permission: 'approve',
        visible: (row) => Boolean(can.approve) && row?.status === 'Pending',
        onClick: (row) => onApprove?.(row),
      },
      {
        key: 'override-approve',
        label: 'Override & Approve',
        icon: 'solar:check-circle-broken',
        variant: 'success',
        permission: 'approve',
        visible: (row) =>
          Boolean(can.approve) && Boolean(row?.can_override) && row?.status === 'Rejected',
        onClick: (row) => onApprove?.(row),
      },
      {
        key: 'reject',
        label: 'Reject',
        icon: 'solar:close-circle-broken',
        variant: 'soft-danger',
        category: 'danger',
        permission: 'reject',
        visible: (row) => Boolean(can.reject) && row?.status === 'Pending',
        onClick: (row) => onReject?.(row),
      },
      {
        key: 'override-reject',
        label: 'Override & Reject',
        icon: 'solar:close-circle-broken',
        variant: 'danger',
        category: 'danger',
        permission: 'reject',
        visible: (row) =>
          Boolean(can.reject) && Boolean(row?.can_override) && row?.status === 'Approved',
        onClick: (row) => onReject?.(row),
      },
    ],
    [can.approve, can.reject, onViewDetails, onViewPayrollRun, onApprove, onReject]
  );

  return { columns, actions };
}

export default usePayrollApprovalTableConfig;
