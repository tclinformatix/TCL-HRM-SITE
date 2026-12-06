import { AppBadge } from '@/core';
import { formatCeil3Decimals } from '@/utils/numberFormatter';

const formatEnum = (value) => {
  if (!value) return '—';
  return String(value)
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('en-GB');
};

export const ASSET_FUEL_LOG_DETAIL_CONFIG = {
  title: (record) =>
    record?.asset_name
      ? `${record.asset_name} (${record.asset_code})`
      : record?.asset_code || 'Fuel Log',
  subtitle: (record) => (record?.slip_no ? `Slip #${record.slip_no}` : formatEnum(record?.fuel_type)),
  fallbackUrl: '/asset-management/asset-fuel-log',
  guideId: 'asset-fuel-log/detail',
  sections: (record) => [
    {
      title: 'Fuel Log Details',
      icon: 'solar:gas-station-broken',
      fields: [
        {
          label: 'Asset Code',
          render: () => (
            <AppBadge variant="secondary" size="sm" className="font-monospace">
              {record?.asset_code || '—'}
            </AppBadge>
          ),
        },
        {
          label: 'Asset Name',
          value: record?.asset_name || '—',
        },
        {
          label: 'Slip No',
          value: record?.slip_no || '—',
          mono: true,
        },
        {
          label: 'Fuel Date',
          value: formatDate(record?.fuel_date),
        },
        {
          label: 'Fuel Type',
          render: () => (
            <AppBadge variant="secondary" size="sm">
              {formatEnum(record?.fuel_type)}
            </AppBadge>
          ),
        },
        {
          label: 'Quantity',
          value:
            record?.quantity != null
              ? `${formatCeil3Decimals(record.quantity)}${record?.unit ? ` ${record.unit}` : ''}`
              : '—',
          mono: true,
        },
        {
          label: 'Rate Per Unit',
          value: record?.rate_per_unit != null ? formatCeil3Decimals(record.rate_per_unit) : '—',
          mono: true,
        },
        {
          label: 'Total Cost',
          render: () => (
            <span className="text-primary fw-bold font-monospace">
              {record?.total_cost != null ? formatCeil3Decimals(record.total_cost) : '—'}
            </span>
          ),
        },
        {
          label: 'Supplier',
          value: record?.supplier_name || record?.supplier || '—',
        },
        {
          label: 'Notes',
          value: record?.notes || '—',
          fullWidth: true,
        },
      ],
    },
  ],
};

export default ASSET_FUEL_LOG_DETAIL_CONFIG;
