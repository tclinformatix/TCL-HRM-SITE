import { useMemo } from 'react';
import { AppBadge, formatCeil3Decimals, formatDateText, smartHumanizeLabel } from '@/core';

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
        render: (value) => (value ? formatDateText(value) : '—'),
      },
      {
        key: 'fuel_type',
        label: 'Fuel Type',
        render: (value) => (value ? smartHumanizeLabel(value) : '—'),
      },
      {
        key: 'quantity',
        label: 'Quantity',
        align: 'end',
        render: (value, record) => {
          if (value === null || value === undefined || value === '') return '—';
          return (
            <span className="font-monospace text-dark">
              {formatCeil3Decimals(value)}{' '}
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
          return <span className="font-monospace text-dark">{formatCeil3Decimals(value)}</span>;
        },
      },
      {
        key: 'total_cost',
        label: 'Total Cost',
        align: 'end',
        render: (value) => {
          if (value === null || value === undefined || value === '') return '—';
          return (
            <span className="font-monospace text-dark fw-bold">{formatCeil3Decimals(value)}</span>
          );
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

export default useAssetFuelLogTableConfig;
