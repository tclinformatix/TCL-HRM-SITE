import { useMemo } from 'react';
import { StatusBadge, defineColumn } from '@/core';
import { truncateText } from '@/utils/text';

export function useBoqTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'code',
        label: 'BOQ Code',
        width: 220,
        copyable: true,
        render: (v) => (
          <span
            className="text-secondary text-wrap d-block fw-normal font-monospace fs-14"
            style={{ minWidth: 110 }}
          >
            {v || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'title',
        label: 'Title',
        width: 420,
        underlineOnHover: true,
        render: (val) =>
          val !== undefined && val !== null ? (
            <span className="text-dark text-wrap d-block" style={{ minWidth: 180 }}>
              {val}
            </span>
          ) : (
            '—'
          ),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        width: 130,
        render: (val, row) => <StatusBadge status={row?.status_display || val} />,
      }),
      defineColumn({
        key: 'project_name',
        label: 'Project',
        render: (val) => truncateText(val, 30),
      }),
      defineColumn({
        key: 'project_work_name',
        label: 'Project Work',
        render: (val) => truncateText(val, 30),
      }),
    ],
    []
  );

  return { columns };
}

export default useBoqTableConfig;
