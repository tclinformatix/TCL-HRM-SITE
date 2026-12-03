import { useMemo } from 'react';
import { defineColumn, StatusBadge } from '@/core';

export const usePayrollGroupTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'name',
        label: 'Group',
        render: (_, row) => (
          <div>
            <div className="fw-semibold text-dark fs-13">{row?.name || '—'}</div>
            {row?.description && (
              <div className="text-muted fs-12 text-truncate" style={{ maxWidth: '28rem' }}>
                {row.description}
              </div>
            )}
          </div>
        ),
      }),
      defineColumn({
        key: 'member_count',
        label: 'Employees',
        align: 'end',
        render: (val) => <span className="font-monospace fs-13">{val ?? 0}</span>,
      }),
      defineColumn({
        key: 'is_active',
        label: 'Status',
        align: 'center',
        render: (val) => <StatusBadge value={val ? 'active' : 'inactive'} />,
      }),
    ],
    []
  );

  return { columns };
};

export default usePayrollGroupTableConfig;
