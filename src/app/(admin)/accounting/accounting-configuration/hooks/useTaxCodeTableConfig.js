import React, { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { StatusBadge } from '@/core';

const TYPE_BADGE = {
  VAT_INPUT: 'success',
  WITHHOLDING_AIT: 'warning',
  OTHER: 'secondary',
};

export const useTaxCodeTableConfig = ({ onEdit, onDelete } = {}) => {
  const columns = useMemo(
    () => [
      {
        key: 'code',
        label: 'Code',
        render: (_, r) => <span className="font-monospace text-primary fw-semibold">{r.code}</span>,
      },
      {
        key: 'name',
        label: 'Name',
        render: (_, r) => <span className="fw-semibold text-dark">{r.name}</span>,
      },
      {
        key: 'tax_type',
        label: 'Type',
        render: (_, r) => {
          const bg = TYPE_BADGE[r.tax_type] || 'secondary';
          return (
            <Badge
              className={`badge-soft-${bg} border border-${bg} border-opacity-25 px-2 py-1 fs-12 fw-medium`}
            >
              {r.tax_type_display || r.tax_type}
            </Badge>
          );
        },
      },
      {
        key: 'rate',
        label: 'Rate',
        render: (_, r) => <span className="font-monospace">{r.rate}%</span>,
      },
      {
        key: 'gl_account',
        label: 'GL Account',
        render: (_, r) =>
          r.gl_account_code ? (
            <span>
              <span className="font-monospace text-secondary">{r.gl_account_code}</span> —{' '}
              {r.gl_account_name || ''}
            </span>
          ) : (
            r.gl_account_name || '—'
          ),
      },
      {
        key: 'is_active',
        label: 'Status',
        render: (_, r) => <StatusBadge value={r.is_active ? 'active' : 'inactive'} />,
      },
    ],
    []
  );

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-primary',
        onClick: onEdit,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        onClick: onDelete,
      },
    ],
    [onEdit, onDelete]
  );

  return { columns, actions };
};

export default useTaxCodeTableConfig;
