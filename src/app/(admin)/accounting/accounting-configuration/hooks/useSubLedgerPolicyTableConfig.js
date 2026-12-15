import React, { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { StatusBadge } from '@/core';
import { SUBLEDGER_ENTITY_FLAGS } from '../utils/subLedgerApi';

export const accountLabel = (row) => {
  if (row.account_code || row.account_name) {
    return `${row.account_code || ''}${row.account_code ? ' — ' : ''}${row.account_name || ''}`;
  }
  return `Account #${row.account}`;
};

export const useSubLedgerPolicyTableConfig = ({ onEdit, onDelete } = {}) => {
  const columns = useMemo(
    () => [
      {
        key: 'account',
        label: 'Control Account',
        render: (_, r) => <span className="fw-semibold text-dark">{accountLabel(r)}</span>,
      },
      {
        key: 'strictness',
        label: 'Strictness',
        render: (_, r) => {
          const bg = r.strictness === 'REQUIRED' ? 'danger' : 'info';
          return (
            <Badge
              className={`badge-soft-${bg} border border-${bg} border-opacity-25 px-2 py-1 fs-12 fw-medium`}
            >
              {r.strictness}
            </Badge>
          );
        },
      },
      {
        key: 'allowed',
        label: 'Allowed Tags',
        render: (_, r) => {
          const allowed = SUBLEDGER_ENTITY_FLAGS.filter((f) => r[f.key]);
          if (!allowed.length) return <span className="text-muted">—</span>;
          return (
            <div className="d-flex gap-1 flex-wrap">
              {allowed.map((f) => (
                <Badge
                  key={f.key}
                  bg="light"
                  className="text-dark border border-light-subtle rounded-pill px-2 fs-11 fw-normal"
                >
                  {f.label}
                </Badge>
              ))}
            </div>
          );
        },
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
        label: 'Deactivate',
        title: 'Deactivate',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visibleWhen: (r) => !!r.is_active,
        onClick: onDelete,
      },
    ],
    [onEdit, onDelete]
  );

  return { columns, actions };
};

export default useSubLedgerPolicyTableConfig;
