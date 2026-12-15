import React, { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import {
  defineColumn,
  makeAccountColumn,
  makeBadgeColumn,
  makeStatusColumn,
} from '@/core';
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
      makeAccountColumn({
        key: 'account',
        label: 'Control Account',
        codeKey: 'account_code',
        nameKey: 'account_name',
        getEmptyNode: (r) => <span className="fw-semibold text-dark">{`Account #${r.account}`}</span>,
      }),
      makeBadgeColumn({
        key: 'strictness',
        label: 'Strictness',
        align: 'start',
        variant: (v) => (v === 'REQUIRED' ? 'danger' : 'info'),
        badgeClassName: 'px-2 py-1 fs-12 fw-medium',
      }),
      defineColumn({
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
      }),
      makeStatusColumn({
        key: 'is_active',
        label: 'Status',
        align: 'start',
        displayKey: null,
        getValue: (r) => (r.is_active ? 'active' : 'inactive'),
      }),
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
