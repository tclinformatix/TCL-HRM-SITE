import { useMemo } from 'react';
import {
  AppBadge,
  defineColumn,
  formatCeil3Decimals,
  formatDateText,
  formatTime,
  smartHumanizeLabel,
} from '@/core';

export const useAssetMeterReadingTableConfig = () => {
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
      defineColumn({
        key: 'meter_type',
        label: 'Meter Type',
        render: (v) => (v ? smartHumanizeLabel(v) : '—'),
      }),
      defineColumn({
        key: 'reading_value',
        label: 'Reading Value',
        align: 'end',
        render: (value) => {
          if (value === null || value === undefined || value === '') return '—';
          return <span className="font-monospace text-dark">{formatCeil3Decimals(value)}</span>;
        },
      }),
      defineColumn({
        key: 'reading_at',
        label: 'Reading At',
        align: 'center',
        render: (value) => {
          if (!value) return '—';
          return (
            <div className="d-flex flex-column align-items-center">
              <span className="text-dark">{formatDateText(value)}</span>
              <small className="text-muted">{formatTime(value)}</small>
            </div>
          );
        },
      }),
    ],
    []
  );

  const actions = useMemo(
    () => [
      { key: 'view' },
      {
        key: 'delete',
        visibleWhen: (row) => row?.can_delete === true,
      },
      { key: 'history' },
    ],
    []
  );

  return { columns, actions };
};

export default useAssetMeterReadingTableConfig;
