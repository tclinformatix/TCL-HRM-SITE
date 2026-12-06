import { AppBadge } from '@/core';
import { formatCeil3Decimals } from '@/utils/numberFormatter';

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('en-GB');
};

export const ASSET_WORK_LOG_DETAIL_CONFIG = {
  title: (record) =>
    record?.asset_name
      ? `${record.asset_name} (${record.asset_code})`
      : record?.asset_code || 'Work Log',
  subtitle: (record) => (record?.work_date ? `Work Date: ${formatDate(record.work_date)}` : ''),
  fallbackUrl: '/asset-management/asset-work-log',
  guideId: 'asset-work-log/detail',
  sections: (record) => [
    {
      title: 'Work Log Details',
      icon: 'solar:clipboard-list-broken',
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
          label: 'Work Date',
          value: formatDate(record?.work_date),
        },
        {
          label: 'Start Time',
          value: record?.start_time || '—',
          mono: true,
        },
        {
          label: 'End Time',
          value: record?.end_time || '—',
          mono: true,
        },
        {
          label: 'Start Meter',
          value: record?.start_meter != null ? formatCeil3Decimals(record.start_meter) : '—',
          mono: true,
        },
        {
          label: 'End Meter',
          value: record?.end_meter != null ? formatCeil3Decimals(record.end_meter) : '—',
          mono: true,
        },
        {
          label: 'Run Hours',
          render: () => (
            <span className="text-primary fw-bold font-monospace">
              {record?.run_hours != null ? formatCeil3Decimals(record.run_hours) : '—'}
            </span>
          ),
        },
        {
          label: 'Project',
          value: record?.project_name || record?.project || '—',
        },
        {
          label: 'Cost Center',
          value: record?.cost_center_name || record?.cost_center || '—',
        },
        {
          label: 'Operator',
          value: record?.operator_name || record?.operator || '—',
        },
        {
          label: 'Meter Reading Ref',
          render: () =>
            record?.asset_meter_reading ? (
              <AppBadge variant="info" size="sm" className="font-monospace">
                ID: {record.asset_meter_reading}
              </AppBadge>
            ) : (
              '—'
            ),
        },
        {
          label: 'Fuel Reading Ref',
          render: () =>
            record?.asset_fuel_reading ? (
              <AppBadge variant="warning" size="sm" className="font-monospace">
                ID: {record.asset_fuel_reading}
              </AppBadge>
            ) : (
              '—'
            ),
        },
        {
          label: 'Work Description',
          value: record?.work_description || '—',
          fullWidth: true,
        },
        {
          label: 'Remarks',
          value: record?.remarks || '—',
          fullWidth: true,
        },
      ],
    },
  ],
};

export default ASSET_WORK_LOG_DETAIL_CONFIG;
