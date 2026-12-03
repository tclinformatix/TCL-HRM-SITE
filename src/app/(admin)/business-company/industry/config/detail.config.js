import { formatDateText } from '@/core';

export function buildIndustryDetailsSections(details) {
  if (!details) return [];

  const mainFields = [
    {
      label: 'Industry Name',
      value: details.name || '—',
      className: 'fw-semibold text-body-emphasis',
    },
    {
      label: 'Industry Type',
      value: details.industry_type_display || details.industry_type || '—',
      badge: 'info',
    },
  ];

  if (details.created_at) {
    mainFields.push({
      label: 'Created At',
      value: formatDateText(details.created_at),
    });
  }

  if (details.updated_at) {
    mainFields.push({
      label: 'Updated At',
      value: formatDateText(details.updated_at),
    });
  }

  const sections = [
    {
      title: 'Industry Information',
      titleIcon: 'solar:buildings-2-broken',
      fields: mainFields,
    },
  ];

  if (details.description?.trim()) {
    sections.push({
      title: 'Description',
      titleIcon: 'solar:document-text-broken',
      fields: [
        {
          label: 'Description',
          value: details.description.trim(),
          colProps: { xs: 12 },
        },
      ],
    });
  }

  return sections;
}

export const industryDetailConfig = {
  title: (record) => record?.name || 'Industry',
  subtitle: (record) => record?.industry_type_display || record?.industry_type || '',
  stats: [
    {
      label: 'Industry Type',
      value: (record) => record?.industry_type_display || record?.industry_type || '—',
    },
  ],
};

export default buildIndustryDetailsSections;
