import { AppBadge } from '@/core';
import { formatCeil3Decimals } from '@/utils/numberFormatter';

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('en-GB');
};

export const ASSET_MAINTENANCE_PLAN_DETAIL_CONFIG = {
  title: (record) => record?.name || 'Maintenance Plan',
  subtitle: (record) =>
    record?.asset_name
      ? `${record.asset_name} (${record.asset_code})`
      : record?.asset_code || '',
  status: (record) => record?.status,
  fallbackUrl: '/asset-management/asset-maintenance-plan',
  guideId: 'asset-maintenance-plan/detail',
  sections: (record) => [
    {
      title: 'Maintenance Plan Information',
      icon: 'solar:calendar-date-broken',
      fields: [
        {
          label: 'Asset Code',
          value: record?.asset_code || '—',
          mono: true,
        },
        {
          label: 'Asset Name',
          value: record?.asset_name || '—',
        },
        {
          label: 'Plan Name',
          value: record?.name || '—',
        },
        {
          label: 'Active Status',
          render: () => (
            <AppBadge variant={record?.active ? 'success' : 'danger'} size="sm">
              {record?.active ? 'Active' : 'Inactive'}
            </AppBadge>
          ),
        },
        {
          label: 'Interval (Days)',
          value:
            record?.interval_days !== null && record?.interval_days !== undefined
              ? `${record.interval_days} days`
              : '—',
        },
        {
          label: 'Interval (Hours)',
          value:
            record?.interval_hours !== null && record?.interval_hours !== undefined
              ? `${formatCeil3Decimals(record.interval_hours)} hrs`
              : '—',
          mono: true,
        },
        {
          label: 'Last Service Date',
          value: formatDate(record?.last_service_date),
        },
        {
          label: 'Last Service Hour Meter',
          value:
            record?.last_service_hour_meter !== null && record?.last_service_hour_meter !== undefined
              ? `${formatCeil3Decimals(record.last_service_hour_meter)} hrs`
              : '—',
          mono: true,
        },
        {
          label: 'Next Due Date',
          value: formatDate(record?.next_due_date),
        },
        {
          label: 'Next Due Hours',
          value:
            record?.next_due_hours !== null && record?.next_due_hours !== undefined
              ? `${formatCeil3Decimals(record.next_due_hours)} hrs`
              : '—',
          mono: true,
        },
        {
          label: 'Due Status',
          value: record?.status || '—',
        },
      ],
    },
  ],
};

export default ASSET_MAINTENANCE_PLAN_DETAIL_CONFIG;
