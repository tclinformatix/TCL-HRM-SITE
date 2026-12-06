import { AppBadge } from '@/core';
import { formatCeil3Decimals } from '@/utils/numberFormatter';

const formatMeterType = (value) => {
  if (!value) return '—';
  return String(value)
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const formatDateTime = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleString('en-GB');
};

export const ASSET_METER_READING_DETAIL_CONFIG = {
  title: (record) =>
    record?.asset_name
      ? `${record.asset_name} (${record.asset_code})`
      : record?.asset_code || 'Meter Reading',
  subtitle: (record) => formatMeterType(record?.meter_type),
  fallbackUrl: '/asset-management/asset-meter-reading',
  guideId: 'asset-meter-reading/detail',
  sections: (record) => [
    {
      title: 'Meter Reading Details',
      icon: 'solar:settings-broken',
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
          label: 'Meter Type',
          render: () => (
            <AppBadge variant="secondary" size="sm">
              {formatMeterType(record?.meter_type)}
            </AppBadge>
          ),
        },
        {
          label: 'Reading Value',
          value:
            record?.reading_value != null ? formatCeil3Decimals(record.reading_value) : '—',
          mono: true,
        },
        {
          label: 'Reading At',
          value: formatDateTime(record?.reading_at),
        },
        {
          label: 'Source Note',
          value: record?.source_note || '—',
          fullWidth: true,
        },
      ],
    },
  ],
};

export default ASSET_METER_READING_DETAIL_CONFIG;
