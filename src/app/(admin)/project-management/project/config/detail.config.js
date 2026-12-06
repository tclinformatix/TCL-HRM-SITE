import { formatDateText } from '@/core';
import { formatAmount } from '@/utils/numberFormatter';

export const PROJECT_DETAIL_CONFIG = {
  title: (record) => record?.project_name || record?.project_code || 'Project Details',
  subtitle: (record) =>
    [record?.project_code, record?.project_type?.type_name].filter(Boolean).join(' • '),
  fallbackUrl: '/project-management/project',
  guideId: 'project/detail',
  sections: (record) => [
    {
      title: 'Project Information',
      icon: 'solar:buildings-2-broken',
      fields: [
        {
          label: 'Project Code',
          value: record?.project_code || '—',
          mono: true,
        },
        {
          label: 'Project Name',
          value: record?.project_name || '—',
        },
        {
          label: 'Short Name',
          value: record?.short_name || '—',
        },
        {
          label: 'Project Type',
          value: record?.project_type?.type_name || '—',
        },
        {
          label: 'Company',
          value: record?.project_type?.company?.company_name || '—',
        },
        {
          label: 'Location',
          value:
            record?.project_location?.location_name ||
            (typeof record?.project_location === 'string' ? record.project_location : '—'),
        },
        {
          label: 'Manager',
          value: record?.manager?.employee_full_name
            ? `${record.manager.employee_full_name}${record.manager.employee_id ? ` (${record.manager.employee_id})` : ''}`
            : typeof record?.manager === 'string'
              ? record.manager
              : '—',
        },
        {
          label: 'Project Value',
          value:
            record?.project_value !== null && record?.project_value !== undefined
              ? formatAmount(record.project_value)
              : '—',
          mono: true,
        },
        {
          label: 'Client',
          value: record?.customer_name || 'Internal project',
        },
        {
          label: 'Created',
          value: formatDateText(record?.created_at),
        },
        {
          label: 'Last Updated',
          value: formatDateText(record?.updated_at),
        },
      ],
    },
  ],
};

export default PROJECT_DETAIL_CONFIG;
