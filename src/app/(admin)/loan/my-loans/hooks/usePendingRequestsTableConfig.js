'use client';

import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import TableLink from '@/components/table/TableLink';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDate from '@/utils/formatDate';
import { MY_LOANS_CONFIG } from '../config/module.config';

/**
 * Column + row-action configuration hook for Pending Requests in My Loans.
 */
export const usePendingRequestsTableConfig = ({
  busyId = null,
  canUpdate = false,
  canSubmit = false,
  canDelete = false,
  onEdit,
  onSubmit,
  onDelete,
  onView,
  showType = true,
  basePath = MY_LOANS_CONFIG.basePath,
  getRowUrl,
} = {}) => {
  const getHref = (row) => {
    if (typeof getRowUrl === 'function') {
      const url = getRowUrl(row)
      if (typeof url === 'string') return url
    }
    return `${basePath}/${row.id}`
  }

  const columns = useMemo(
    () =>
      [
        showType ? {
          key: 'loan_type',
          label: 'Type',
          underlineOnHover: true,
          render: (_, row) => (
            <TableLink
              href={getHref(row)}
              subText={row?.created_at ? formatDate(row.created_at) : undefined}
            >
              {row?.loan_type || row?.purpose_display || '—'}
            </TableLink>
          ),
        } : {
          key: 'loan_date',
          label: 'Applied',
          underlineOnHover: true,
          render: (_, row) => (
            <TableLink
              href={getHref(row)}
              subText={row?.created_at ? formatDate(row.created_at) : undefined}
            >
              {formatDate(row?.loan_date || row?.advance_date, '—')}
            </TableLink>
          ),
        },
        showType && {
          key: 'loan_date',
          label: 'Applied',
          render: (_, row) => formatDate(row?.loan_date || row?.advance_date, '—'),
        },
        {
          key: 'loan_amount',
          label: 'Amount',
          align: 'end',
          render: (_, row) => (
            <span className="font-monospace fw-semibold">
              {formatCurrency(row?.loan_amount ?? row?.advance_amount)}
            </span>
          ),
        },
        {
          key: 'installment_amount',
          label: 'Per Period',
          align: 'end',
          render: (_, row) => (
            <div className="text-end font-monospace text-muted">
              {formatCurrency(row?.installment_amount)}
              <small className="d-block text-muted">
                × {row?.total_installments ?? row?.recovery_installments ?? 0}
              </small>
            </div>
          ),
        },
        {
          key: 'status',
          label: 'Status',
          render: (_, row) => (
            <StatusBadge value={row?.status} status_display={row?.status_display} />
          ),
        },
      ].filter(Boolean),
    [showType]
  );

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-secondary',
        disabled: (row) => busyId === row.id,
        onClick: (row) => onView?.(row),
      },
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-broken',
        variant: 'soft-secondary',
        visible: (row) => canUpdate && !!row.can_edit,
        disabled: (row) => busyId === row.id,
        onClick: (row) => onEdit?.(row),
      },
      {
        key: 'submit',
        label: 'Submit',
        icon: 'solar:plain-broken',
        variant: 'soft-primary',
        visible: (row) => canSubmit && !!row.can_submit,
        disabled: (row) => busyId === row.id,
        onClick: (row) => onSubmit?.(row),
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: (row) => canDelete && !!row.can_delete,
        disabled: (row) => busyId === row.id,
        onClick: (row) => onDelete?.(row),
      },
    ],
    [busyId, canUpdate, canSubmit, canDelete, onEdit, onSubmit, onDelete, onView]
  );

  return {
    columns,
    actions,
  };
};

export default usePendingRequestsTableConfig;
