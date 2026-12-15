import { useMemo } from 'react';
import {
  AppBadge,
  defineColumn,
  formatCeil3Decimals,
  makeDateColumn,
  makeTextColumn,
} from '@/core';
import { truncateText } from '@/utils/text';

export const useAssetWorkLogTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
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
      }),
      makeDateColumn({
        key: 'work_date',
        label: 'Work Date',
        align: 'center',
      }),
      makeTextColumn({
        key: 'start_time',
        label: 'Start Time',
        align: 'center',
      }),
      makeTextColumn({
        key: 'end_time',
        label: 'End Time',
        align: 'center',
      }),
      defineColumn({
        key: 'run_hours',
        label: 'Run Hours',
        align: 'end',
        render: (value) => {
          if (value === null || value === undefined || value === '') return '—';
          return <span className="fw-bold font-monospace">{formatCeil3Decimals(value)}</span>;
        },
      }),
      defineColumn({
        key: 'project_name',
        label: 'Project',
        render: (value) => truncateText(value || '—', 16),
      }),
      defineColumn({
        key: 'operator_name',
        label: 'Operator',
        render: (value) => truncateText(value || '—', 16),
      }),
      defineColumn({
        key: 'cost_center_name',
        label: 'Cost Center',
        render: (value) => truncateText(value || '—', 18),
      }),
    ],
    []
  );

  return { columns };
};

export default useAssetWorkLogTableConfig;
