import { formatDateText, StatusBadge } from '@/core';

const resolveStatusVariant = (status) => {
  const s = String(status || '').toUpperCase();
  if (s.includes('ACTIVE') || s.includes('ASSIGNED')) return 'success';
  if (s.includes('PENDING') || s.includes('WAIT')) return 'warning';
  if (s.includes('REMOV') || s.includes('RETURN') || s.includes('CANCEL')) return 'danger';
  return 'secondary';
};

export const ASSET_ASSIGNMENT_DETAIL_CONFIG = {
  title: (record) => `Assignment #${record?.pk ?? record?.id ?? ''}`,
  subtitle: (record) => {
    const name = record?.asset_information?.asset_name || record?.asset_name;
    const code = record?.asset_information?.asset_code || record?.asset_code;
    return name && code ? `${name} (${code})` : name || code || '';
  },
  status: (record) => record?.asset_assignment_status,
  fallbackUrl: '/asset-management/asset-assignment',
  guideId: 'asset-assignment/detail',
  sections: (record) => {
    const requester = record?.requester_information;
    const hasRequester = requester && Object.keys(requester).length > 0;

    return [
      {
        title: 'Assignment Details',
        icon: 'solar:clipboard-list-broken',
        fields: [
          {
            label: 'Asset Name',
            value: record?.asset_information?.asset_name || record?.asset_name || '—',
          },
          {
            label: 'Asset Code',
            value: record?.asset_information?.asset_code || record?.asset_code || '—',
            mono: true,
          },
          {
            label: 'Status',
            render: () =>
              record?.asset_assignment_status ? (
                <StatusBadge
                  value={record.asset_assignment_status}
                  variant={resolveStatusVariant(record.asset_assignment_status)}
                />
              ) : (
                '—'
              ),
          },
          {
            label: 'Condition',
            value: record?.condition || '—',
          },
          {
            label: 'Assigned From',
            value: record?.assigned_from ? formatDateText(record.assigned_from) : '—',
          },
          {
            label: 'Assigned To',
            value: record?.assigned_to ? formatDateText(record.assigned_to) : '—',
          },
          {
            label: 'Location',
            value: record?.location_information?.location_name || record?.location || '—',
          },
          {
            label: 'Project',
            value:
              record?.project_information?.project_name && record?.project_information?.project_code
                ? `${record.project_information.project_name} (${record.project_information.project_code})`
                : record?.project_information?.project_name || record?.project || '—',
          },
          {
            label: 'Operator Name',
            value: record?.operator_information?.employee_full_name || '—',
          },
          {
            label: 'Operator ID',
            value: record?.operator_information?.employee_id || '—',
            mono: true,
          },
          ...(hasRequester
            ? [
                {
                  label: 'Requester Name',
                  value: requester?.employee_full_name || '—',
                },
                {
                  label: 'Requester ID',
                  value: requester?.employee_id || '—',
                  mono: true,
                },
              ]
            : []),
          {
            label: 'Notes',
            value: record?.notes || '—',
            fullWidth: true,
          },
        ],
      },
    ];
  },
};

export default ASSET_ASSIGNMENT_DETAIL_CONFIG;
