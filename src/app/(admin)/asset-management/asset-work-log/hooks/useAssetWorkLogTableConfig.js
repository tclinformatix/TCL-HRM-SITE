import { useMemo } from 'react';
import { AppBadge, formatCeil3Decimals, formatDateText } from '@/core';
import { truncateText } from '@/utils/text';

export const useAssetWorkLogTableConfig = () => {
  const columns = useMemo(
    () => [
      {
        key: 'asset',
        label: 'Asset Details',
        underlineOnHover: true,
        render: (_, record) => (
          <div className="d-flex flex-column gap-1">
            <span className="fw-semibold text-dark">{record?.asset_name || '—'}</span>
            <AppBadge variant="secondary" size="sm" className="font-monospace align-self-start">
              {record?.asset_code ?? '—'}
            </AppBadge>
          </div>
        ),
      },
      {
        key: 'work_date',
        label: 'Work Date',
        align: 'center',
        render: (value) => (value ? formatDateText(value) : '—'),
      },
      {
        key: 'start_time',
        label: 'Start Time',
        align: 'center',
        render: (value) => value || '—',
      },
      {
        key: 'end_time',
        label: 'End Time',
        align: 'center',
        render: (value) => value || '—',
      },
      {
        key: 'run_hours',
        label: 'Run Hours',
        align: 'end',
        render: (value) => {
          if (value === null || value === undefined || value === '') return '—';
          return <span className="fw-bold font-monospace">{formatCeil3Decimals(value)}</span>;
        },
      },
      {
        key: 'project_name',
        label: 'Project',
        render: (value) => truncateText(value || '—', 16),
      },
      {
        key: 'operator_name',
        label: 'Operator',
        render: (value) => truncateText(value || '—', 16),
      },
      {
        key: 'cost_center_name',
        label: 'Cost Center',
        render: (value) => truncateText(value || '—', 18),
      },
    ],
    []
  );

  return { columns };
};

export default useAssetWorkLogTableConfig;
