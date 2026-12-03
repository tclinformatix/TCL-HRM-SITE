import { useMemo } from 'react';
import { defineColumn, StatusBadge } from '@/core';

const formatAmount = (value) =>
  Number(value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const useTaxBracketTableConfig = ({
  onView,
  onEdit,
  onDelete,
  onHistory,
} = {}) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'bracket_name',
        label: 'Bracket Name',
        underlineOnHover: true,
        width: 180,
        render: (value) => (
          <div
            className="text-wrap fw-semibold text-body"
            style={{ whiteSpace: 'normal', minWidth: '150px' }}
          >
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'gender',
        label: 'Gender',
        width: 100,
        render: (value) => (
          <span className="text-capitalize fw-semibold text-secondary">{value || '—'}</span>
        ),
      }),
      defineColumn({
        key: 'min_amount',
        label: 'Min Amount',
        width: 140,
        align: 'right',
        render: (value) => (
          <span className="font-monospace fw-semibold text-body">
            {value != null && value !== '' ? formatAmount(value) : '0.00'}
          </span>
        ),
      }),
      defineColumn({
        key: 'max_amount',
        label: 'Max Amount',
        width: 160,
        align: 'right',
        render: (value) => (
          <span className="font-monospace fw-semibold text-body">
            {value != null && value !== '' ? formatAmount(value) : 'Rest of Income'}
          </span>
        ),
      }),
      defineColumn({
        key: 'tax_rate',
        label: 'Tax Rate',
        width: 100,
        align: 'center',
        render: (value) => (
          <span className="fw-bold text-primary">
            {value != null && value !== '' ? `${Number(value).toFixed(2)}%` : '0.00%'}
          </span>
        ),
      }),
      defineColumn({
        key: 'effective_from',
        label: 'Effective From',
        width: 130,
        render: (value) => <span className="text-muted font-monospace">{value || '—'}</span>,
      }),
      defineColumn({
        key: 'effective_to',
        label: 'Effective To',
        width: 130,
        render: (value) => <span className="text-muted font-monospace">{value || '—'}</span>,
      }),
      defineColumn({
        key: 'is_active',
        label: 'Status',
        width: 100,
        align: 'center',
        render: (value) => <StatusBadge value={value} />,
      }),
    ],
    []
  );

  const actions = useMemo(
    () => [
      { key: 'view', onClick: onView, isNavigation: false },
      { key: 'edit', onClick: onEdit },
      { key: 'delete', onClick: onDelete },
      { key: 'history', onClick: onHistory },
    ],
    [onView, onEdit, onDelete, onHistory]
  );

  return { columns, actions, searchPlaceholder: 'Search by bracket name or gender...' };
};

export default useTaxBracketTableConfig;
