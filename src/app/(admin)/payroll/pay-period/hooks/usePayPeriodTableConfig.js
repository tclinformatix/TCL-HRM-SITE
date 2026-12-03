import { useMemo } from 'react';
import { Form } from 'react-bootstrap';
import { defineColumn, StatusBadge } from '@/core';

export const usePayPeriodTableConfig = ({
  isSelectionMode = false,
  selectedIds = [],
  onSelectRow = () => {},
  isAllSelected = false,
  onSelectAll = () => {},
} = {}) => {
  const columns = useMemo(
    () => [
      ...(isSelectionMode
        ? [
            {
              key: 'checkbox',
              label: (
                <Form.Check
                  type="checkbox"
                  checked={isAllSelected}
                  onChange={(e) => onSelectAll(e.target.checked)}
                  className="mb-0"
                />
              ),
              width: 40,
              render: (_value, record) => (
                <Form.Check
                  type="checkbox"
                  checked={selectedIds.includes(record.id)}
                  onChange={(e) => onSelectRow(record.id, e.target.checked)}
                  onClick={(e) => e.stopPropagation()}
                  className="mb-0"
                />
              ),
            },
          ]
        : []),
      defineColumn({
        key: 'period_name',
        label: 'Period Name',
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
        key: 'start_date',
        label: 'Start Date',
        width: 120,
        render: (value) => (
          <div className="text-muted font-monospace" style={{ minWidth: '100px' }}>
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'end_date',
        label: 'End Date',
        width: 120,
        render: (value) => (
          <div className="text-muted font-monospace" style={{ minWidth: '100px' }}>
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'payment_date',
        label: 'Payment Date',
        width: 120,
        render: (value) => (
          <div className="text-muted font-monospace" style={{ minWidth: '100px' }}>
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        width: 120,
        render: (value) => <StatusBadge value={value} />,
      }),
      defineColumn({
        key: 'days_count',
        label: 'Days Count',
        width: 100,
        align: 'center',
        render: (value) => (
          <span className="fw-semibold text-secondary">{value != null ? value : '—'}</span>
        ),
      }),
    ],
    [isSelectionMode, isAllSelected, onSelectAll, selectedIds, onSelectRow]
  );

  return { columns };
};

export default usePayPeriodTableConfig;
