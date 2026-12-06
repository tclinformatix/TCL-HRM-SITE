import { StatusBadge } from '@/core';

const formatDate = (val) => {
  if (!val) return '—';
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? String(val) : d.toLocaleDateString('en-GB');
};

const formatDateTime = (val) => {
  if (!val) return '—';
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? String(val) : d.toLocaleString('en-GB');
};

export const ALL_ASSET_RETURN_REQUESTS_DETAIL_CONFIG = {
  title: (record) => `Return Request #${record?.pk ?? ''}`,
  subtitle: (record) => {
    const assignment = record?.assignment || {};
    const info = assignment?.asset_information || record?.asset_information || {};
    if (!info?.asset_name) return '';
    return info?.asset_code ? `${info.asset_name} (${info.asset_code})` : info.asset_name;
  },
  fallbackUrl: '/asset-management/all-asset-return-requests',
  guideId: 'all-asset-return-requests/detail',
  sections: (record) => {
    const assignment = record?.assignment || {};
    const assetInfo = assignment?.asset_information || record?.asset_information || {};

    return [
      {
        title: 'Return Request Details',
        icon: 'solar:undo-left-round-broken',
        fields: [
          {
            label: 'Asset Name',
            value: assetInfo?.asset_name || assignment?.asset_name || '—',
          },
          {
            label: 'Asset Code',
            value: assetInfo?.asset_code || assignment?.asset_code || '—',
            mono: true,
          },
          {
            label: 'Requester',
            value: assignment?.requester_information?.employee_full_name || '—',
          },
          {
            label: 'Operator',
            value: assignment?.operator_information?.employee_full_name || '—',
          },
          {
            label: 'Assigned From',
            value: formatDate(assignment?.assigned_from),
          },
          {
            label: 'Assigned To',
            value: formatDate(assignment?.assigned_to),
          },
          {
            label: 'Status',
            render: () => <StatusBadge value={record?.status} />,
          },
          {
            label: 'Created At',
            value: formatDateTime(record?.created_at),
          },
          {
            label: 'Last Updated',
            value: formatDateTime(record?.updated_at),
          },
          {
            label: 'Condition at Return',
            value: record?.condition || '—',
            fullWidth: true,
          },
          {
            label: 'Reason for Return',
            value: record?.reason || '—',
            fullWidth: true,
          },
        ],
      },
    ];
  },
};

export default ALL_ASSET_RETURN_REQUESTS_DETAIL_CONFIG;
