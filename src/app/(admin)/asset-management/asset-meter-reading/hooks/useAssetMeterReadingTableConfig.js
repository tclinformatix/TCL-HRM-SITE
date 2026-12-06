import { useMemo } from 'react';
import { AppBadge } from '@/core';

const formatMeterType = (value) => {
  if (!value) return '—';
  return String(value)
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

export const useAssetMeterReadingTableConfig = () => {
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
        key: 'meter_type',
        label: 'Meter Type',
        render: formatMeterType,
      },
      {
        key: 'reading_value',
        label: 'Reading Value',
        align: 'end',
        render: (value) => {
          if (value === null || value === undefined || value === '') return '—';
          return (
            <span className="font-monospace text-dark">
              {new Intl.NumberFormat('en-US', {
                minimumFractionDigits: 3,
                maximumFractionDigits: 3,
              }).format(value)}
            </span>
          );
        },
      },
      {
        key: 'reading_at',
        label: 'Reading At',
        align: 'center',
        render: (value) => {
          if (!value) return '—';
          const date = new Date(value);
          if (Number.isNaN(date.getTime())) return String(value);
          return (
            <div className="d-flex flex-column align-items-center">
              <span className="text-dark">{date.toLocaleDateString('en-GB')}</span>
              <small className="text-muted">
                {date.toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </small>
            </div>
          );
        },
      },
    ],
    []
  );

  return { columns };
};

export default useAssetMeterReadingTableConfig;
