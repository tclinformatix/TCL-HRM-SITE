import { useMemo } from 'react';
import { defineColumn, formatDateText } from '@/core';

const formatAmount = (value) =>
  Number(value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const useManualTaxTableConfig = ({
  onView,
  onEdit,
  onDelete,
  onHistory,
} = {}) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'employee_name',
        label: 'Employee Name',
        underlineOnHover: true,
        width: 220,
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
        key: 'employee',
        label: 'Employee ID',
        width: 130,
        render: (value) => (
          <span className="font-monospace fw-semibold text-secondary">{value || '—'}</span>
        ),
      }),
      defineColumn({
        key: 'company_name',
        label: 'Company',
        width: 250,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal' }}>
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'amount',
        label: 'Tax Amount',
        width: 140,
        align: 'right',
        render: (value) => (
          <span className="font-monospace fw-semibold text-body">
            {value != null && value !== '' ? formatAmount(value) : '0.00'}
          </span>
        ),
      }),
      defineColumn({
        key: 'created_at',
        label: 'Created At',
        width: 160,
        render: (value) => (
          <span className="text-muted font-monospace">
            {value ? formatDateText(value) : '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'updated_at',
        label: 'Updated At',
        width: 160,
        render: (value) => (
          <span className="text-muted font-monospace">
            {value ? formatDateText(value) : '—'}
          </span>
        ),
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

  return { columns, actions, searchPlaceholder: 'Search by employee name or ID...' };
};

export default useManualTaxTableConfig;
