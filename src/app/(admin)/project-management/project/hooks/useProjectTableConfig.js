import { useMemo } from 'react';
import CountBadge from '@/components/ui/CountBadge';
import { truncateText } from '@/utils/text';
import { defineColumn, formatAmount } from '@/core';

export const useProjectTableConfig = ({ onWorksClick } = {}) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'project_code',
        label: 'Project Code',
        width: 190,
        copyable: true,
        render: (v) => (
          <span
            className="text-secondary text-wrap d-block fw-normal font-monospace fs-13"
            style={{ minWidth: 100 }}
          >
            {v || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'project_name',
        label: 'Project Name',
        underlineOnHover: true,
        render: (val) => <span className="fw-semibold text-dark">{truncateText(val, 32)}</span>,
      }),
      defineColumn({
        key: 'short_name',
        label: 'Short Name',
        render: (val) => (val ? truncateText(val, 20) : '—'),
      }),
      defineColumn({
        key: 'project_type_name',
        label: 'Type',
        width: 130,
        render: (val) => truncateText(val, 22),
      }),
      defineColumn({
        key: 'location_name',
        label: 'Location',
        render: (val) => truncateText(val, 22),
      }),
      defineColumn({
        key: 'manager_name',
        label: 'Manager',
        width: 210,
        render: (val) =>
          val ? (
            <span className="text-wrap d-block" style={{ minWidth: 160 }}>
              {val}
            </span>
          ) : (
            '—'
          ),
      }),
      defineColumn({
        key: 'project_value',
        label: 'Project Value',
        align: 'end',
        width: 140,
        render: (val) => (
          <span className="font-monospace text-wrap d-block" style={{ minWidth: 100 }}>
            {val !== undefined && val !== null ? formatAmount(val) : '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'works_count',
        label: 'Works',
        align: 'center',
        width: 100,
        render: (val, row) => (
          <CountBadge
            count={val ?? 0}
            onClick={onWorksClick ? () => onWorksClick(row) : undefined}
          />
        ),
      }),
    ],
    [onWorksClick]
  );

  const actions = useMemo(
    () => [
      { key: 'view', label: 'Project Works' },
      { key: 'edit' },
      { key: 'delete' },
      { key: 'history' },
    ],
    []
  );

  return { columns, actions };
};

export default useProjectTableConfig;
