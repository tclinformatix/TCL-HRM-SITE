import { useMemo } from 'react';
import { AppBadge } from '@/core';

const formatFuelType = (value) => {
  if (!value) return '—';
  return String(value)
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const formatNum3 = (value) =>
  new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(value);

export const useAssetFuelLogTableConfig = () => {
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
        key: 'fuel_date',
        label: 'Fuel Date',
        align: 'center',
        render: (value) => {
          if (!value) return '—';
          const d = new Date(value);
          return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('en-GB');
        },
      },
      {
        key: 'fuel_type',
        label: 'Fuel Type',
        render: formatFuelType,
      },
      {
        key: 'quantity',
        label: 'Quantity',
        align: 'end',
        render: (value, record) => {
          if (value === null || value === undefined || value === '') return '—';
          return (
            <span className="font-monospace text-dark">
              {formatNum3(value)}{' '}
              <small className="text-muted fw-normal">{record?.unit || ''}</small>
            </span>
          );
        },
      },
      {
        key: 'rate_per_unit',
        label: 'Rate / Unit',
        align: 'end',
        render: (value) => {
          if (value === null || value === undefined || value === '') return '—';
          return <span className="font-monospace text-dark">{formatNum3(value)}</span>;
        },
      },
      {
        key: 'total_cost',
        label: 'Total Cost',
        align: 'end',
        render: (value) => {
          if (value === null || value === undefined || value === '') return '—';
          return <span className="font-monospace text-dark fw-bold">{formatNum3(value)}</span>;
        },
      },
      {
        key: 'slip_no',
        label: 'Slip No',
        render: (value) => value || '—',
      },
    ],
    []
  );

  return { columns };
};

export default useAssetFuelLogTableConfig;
