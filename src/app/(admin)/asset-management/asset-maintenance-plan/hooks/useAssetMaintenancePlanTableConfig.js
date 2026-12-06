import { useMemo } from 'react';
import { AppBadge } from '@/core';
import { truncateText } from '@/utils/text';

const formatNum3 = (value) =>
  new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(value);

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('en-GB');
};

export const useAssetMaintenancePlanTableConfig = () => {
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
        key: 'name',
        label: 'Plan Name',
        render: (value) => truncateText(value || '—', 22),
      },
      {
        key: 'interval_days',
        label: 'Interval (Days)',
        align: 'center',
        render: (value) => (value !== null && value !== undefined ? `${value} days` : '—'),
      },
      {
        key: 'interval_hours',
        label: 'Interval (Hours)',
        align: 'center',
        render: (value) => (value !== null && value !== undefined ? `${value} hrs` : '—'),
      },
      {
        key: 'next_due_date',
        label: 'Next Due Date',
        align: 'center',
        render: formatDate,
      },
      {
        key: 'last_service_date',
        label: 'Last Service Date',
        align: 'center',
        render: formatDate,
      },
      {
        key: 'last_service_hour_meter',
        label: 'Last Service Meter',
        align: 'end',
        render: (value) =>
          value !== null && value !== undefined && value !== '' ? (
            <span className="font-monospace">{formatNum3(value)} hrs</span>
          ) : (
            '—'
          ),
      },
      {
        key: 'next_due_hours',
        label: 'Next Due Hours',
        align: 'end',
        render: (value) =>
          value !== null && value !== undefined && value !== '' ? (
            <span className="font-monospace">{formatNum3(value)} hrs</span>
          ) : (
            '—'
          ),
      },
      {
        key: 'active',
        label: 'Status',
        align: 'center',
        render: (value) => (
          <AppBadge variant={value ? 'success' : 'danger'} size="sm">
            {value ? 'Active' : 'Inactive'}
          </AppBadge>
        ),
      },
    ],
    []
  );

  return { columns };
};

export default useAssetMaintenancePlanTableConfig;
