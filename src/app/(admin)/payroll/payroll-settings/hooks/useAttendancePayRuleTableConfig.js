import { useMemo } from 'react';
import { defineColumn, StatusBadge } from '@/core';

/**
 * Column definitions for the Attendance Pay Rules table.
 */
export const useAttendancePayRuleTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'status_display',
        label: 'Attendance Status',
        underlineOnHover: true,
        width: 160,
        render: (value, row) => (
          <div className="d-flex align-items-center gap-2">
            <StatusBadge value={row?.status} status_display={value} />
          </div>
        ),
      }),
      defineColumn({
        key: 'scope_label',
        label: 'Applies To',
        width: 190,
        render: (value) => (
          <span className="text-wrap fw-semibold text-dark" style={{ whiteSpace: 'normal' }}>
            {value || 'Company-wide'}
          </span>
        ),
      }),
      defineColumn({
        key: 'mode_display',
        label: 'Rule Type',
        width: 190,
        render: (value) => <span className="text-muted fs-13">{value || '—'}</span>,
      }),
      defineColumn({
        key: 'summary',
        label: 'What It Costs',
        width: 320,
        render: (value) => (
          <span
            className="text-wrap text-dark fs-13"
            style={{ whiteSpace: 'normal', minWidth: '260px' }}
          >
            {value || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'pay_percentage',
        label: 'Paid %',
        width: 90,
        align: 'center',
        render: (value, row) =>
          row?.mode === 'PER_OCCURRENCE' ? (
            <span className="fw-bold text-primary">{Number(value ?? 0).toFixed(2)}%</span>
          ) : (
            <span className="text-muted">—</span>
          ),
      }),
      defineColumn({
        key: 'occurrence_threshold',
        label: 'Every N Days',
        width: 110,
        align: 'center',
        render: (value, row) =>
          row?.mode === 'THRESHOLD' ? (
            <span className="font-monospace fw-semibold text-dark">{value ?? '—'}</span>
          ) : (
            <span className="text-muted">—</span>
          ),
      }),
      defineColumn({
        key: 'penalty_percentage',
        label: 'Penalty',
        width: 140,
        align: 'center',
        render: (value, row) =>
          row?.mode === 'THRESHOLD' ? (
            <span className="fw-bold text-danger">
              {Number(row?.penalty_days ?? 0).toFixed(2)} day × {Number(value ?? 0).toFixed(2)}%
            </span>
          ) : (
            <span className="text-muted">—</span>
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
        render: (value) => (
          <span className="text-muted font-monospace">{value || 'Open-ended'}</span>
        ),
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

  return { columns };
};

export default useAttendancePayRuleTableConfig;
