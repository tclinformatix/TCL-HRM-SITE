import { AppBadge } from '@/core';

export const PROJECT_TYPES_DETAIL_CONFIG = {
  title: (record) => record?.type_name || `Project Type #${record?.id ?? ''}`,
  subtitle: (record) => record?.company?.company_name || '',
  fallbackUrl: '/project-management/project-types',
  guideId: 'project-types/detail',
  sections: (record) => [
    {
      title: 'Project Type Specifications',
      icon: 'solar:folder-with-files-broken',
      fields: [
        {
          label: 'Type Name',
          value: record?.type_name || '—',
        },
        {
          label: 'Company',
          value: record?.company?.company_name || '—',
        },
        {
          label: 'Company Short Name',
          value: record?.company?.company_short_name || '—',
        },
        {
          label: 'Reference ID',
          value: record?.company?.reference_id || '—',
          mono: true,
        },
        {
          label: 'Sample Assigned Projects',
          render: () => (
            <AppBadge variant="primary" size="sm" className="font-monospace">
              {record?.projects?.length ?? 0}
            </AppBadge>
          ),
        },
      ],
    },
  ],
};

export default PROJECT_TYPES_DETAIL_CONFIG;
