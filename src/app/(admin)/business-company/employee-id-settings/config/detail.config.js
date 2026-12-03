import { Badge } from 'react-bootstrap';
import { IconifyIcon } from '@/core';
import { EMPLOYEE_ID_SETTINGS_CONFIG } from './module.config';

export function buildEmployeeIdSettingsDetailsSections(details) {
  if (!details) return [];

  const renderPrefixBadges = (_, record) => (
    <div className="d-flex flex-wrap gap-1 align-items-center">
      <Badge
        bg={record?.use_company_prefix ? 'success-subtle' : 'secondary-subtle'}
        className={`fs-11 px-2 py-1 border ${
          record?.use_company_prefix
            ? 'text-success border-success-subtle'
            : 'text-muted border-secondary-subtle'
        }`}
      >
        Company: {record?.use_company_prefix ? 'ON' : 'OFF'}
      </Badge>
      <Badge
        bg={record?.use_location_prefix ? 'success-subtle' : 'secondary-subtle'}
        className={`fs-11 px-2 py-1 border ${
          record?.use_location_prefix
            ? 'text-success border-success-subtle'
            : 'text-muted border-secondary-subtle'
        }`}
      >
        Location: {record?.use_location_prefix ? 'ON' : 'OFF'}
      </Badge>
      <Badge
        bg={record?.use_department_prefix ? 'success-subtle' : 'secondary-subtle'}
        className={`fs-11 px-2 py-1 border ${
          record?.use_department_prefix
            ? 'text-success border-success-subtle'
            : 'text-muted border-secondary-subtle'
        }`}
      >
        Dept: {record?.use_department_prefix ? 'ON' : 'OFF'}
      </Badge>
    </div>
  );

  return [
    {
      title: 'Configuration Specifications',
      titleIcon: 'solar:card-2-broken',
      guideAnchor: 'employee-id-settings/detail.config',
      fields: [
        { label: 'Company', value: details.company_name || '—' },
        {
          label: 'Company Prefix',
          value: details.company_prefix,
          render: (val) =>
            val ? (
              <Badge
                bg="primary-subtle"
                className="text-primary border border-primary-subtle font-monospace fs-12 px-2 py-1"
              >
                {val}
              </Badge>
            ) : (
              '—'
            ),
        },
        { label: 'Format Template Code', value: details.id_format || '—', type: 'code' },
        { label: 'Format Display', value: details.id_format_display || '—' },
        {
          label: 'Included Prefixes',
          value: details,
          render: renderPrefixBadges,
        },
        { label: 'Numeric Length', value: `${details.id_length ?? 4} digits` },
        {
          label: 'Padding Style',
          value:
            details.padding_type_display ||
            (details.padding_type === '0' ? 'Zero Padding' : 'No Padding'),
        },
        { label: 'Starting Number', value: `# ${details.starting_number ?? 1}`, type: 'code' },
        {
          label: 'Separator',
          value: details.separator ? `"${details.separator}"` : 'None (Empty)',
          type: 'code',
        },
        {
          label: 'Prefix Case Style',
          value: details.case_format_display || details.case_format || 'UPPERCASE',
          type: 'badge',
          badgeBg: 'info',
        },
        {
          label: 'Analyze Existing IDs',
          value: Boolean(details.analyze_existing_ids),
          render: (enabled) =>
            enabled ? (
              <span className="text-success fs-12 fw-medium d-inline-flex align-items-center gap-1">
                <IconifyIcon icon="solar:check-circle-bold" className="fs-14" /> Enabled (Auto-sync)
              </span>
            ) : (
              <span className="text-muted fs-12">Disabled</span>
            ),
        },
        {
          label: 'Allow Duplicates',
          value: details.allow_duplicates ? 'Yes (Warning)' : 'No (Strict Uniqueness)',
        },
        {
          label: 'Status',
          value: details.is_active ? 'Active' : 'Inactive',
          type: 'status',
        },
        { label: 'Created At', value: details.created_at, type: 'date' },
        { label: 'Last Updated', value: details.updated_at, type: 'date' },
      ],
    },
  ];
}

export const EMPLOYEE_ID_SETTINGS_DETAIL_CONFIG = {
  guideId: 'employee-id-settings/detail',
  actions: EMPLOYEE_ID_SETTINGS_CONFIG.detailsActions,
  fallbackUrl: EMPLOYEE_ID_SETTINGS_CONFIG.basePath,
  title: (record) => record?.company_name || 'Employee ID Settings',
  subtitle: (record) =>
    `Rule: ${record?.id_format || '—'}${record?.company_prefix ? ` | Prefix: ${record.company_prefix}` : ''}`,
  status: (record) => (record?.is_active ? 'ACTIVE' : 'INACTIVE'),
  sections: (record) => buildEmployeeIdSettingsDetailsSections(record),
};

export default EMPLOYEE_ID_SETTINGS_DETAIL_CONFIG;
