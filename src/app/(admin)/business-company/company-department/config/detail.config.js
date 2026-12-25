import { Badge } from 'react-bootstrap';
import { COMPANY_DEPARTMENT_CONFIG } from './module.config';

export function buildCompanyDepartmentOverviewSections(details) {
  if (!details) return [];

  const typeNames = Array.isArray(details.department_type_names)
    ? details.department_type_names
    : [];
  const totalEmployees = details.employee_count ?? (details.employees?.length || 0);

  return [
    {
      title: 'Department Overview',
      titleIcon: 'solar:buildings-2-broken',
      guideAnchor: 'company-department/detail.overview',
      fields: [
        { label: 'Department Name', value: details.name || '—' },
        { label: 'Department Code', value: details.department_code || '—', type: 'code' },
        {
          label: 'Department ID Prefix',
          value:
            details.department_id_prefix !== undefined && details.department_id_prefix !== null
              ? String(details.department_id_prefix)
              : '—',
          type: 'code',
        },
        { label: 'Affiliated Company', value: details.company_name || '—' },
        { label: 'Location', value: details.location_name || '—' },
        { label: 'Parent Department', value: details.parent_department_name || '—' },
        {
          label: 'Total Assigned Employees',
          value: totalEmployees,
          type: 'badge',
          badgeBg: 'primary',
        },
        {
          label: 'Department Types',
          value: typeNames,
          render: (names) =>
            Array.isArray(names) && names.length > 0 ? (
              <div className="d-flex flex-wrap gap-1">
                {names.map((typeName, idx) => (
                  <Badge key={idx} bg="info" className="badge-soft-info fs-11 fw-normal px-2 py-0.5">
                    {typeName}
                  </Badge>
                ))}
              </div>
            ) : (
              '—'
            ),
        },
      ],
    },
  ];
}

export function buildCompanyDepartmentBottomSections(details) {
  if (!details) return [];

  return [
    {
      title: 'Description & Responsibilities',
      titleIcon: 'solar:document-text-broken',
      guideAnchor: 'company-department/detail.description',
      fields: [
        {
          label: 'Description',
          value: details.description || '—',
          type: 'textBlock',
          xl: 12,
          lg: 12,
          md: 12,
          sm: 12,
        },
      ],
    },
    {
      title: 'System & Audit Information',
      titleIcon: 'solar:history-broken',
      fields: [
        { label: 'Created At', value: details.created_at, type: 'date' },
        { label: 'Last Updated', value: details.updated_at, type: 'date' },
      ],
    },
  ];
}

export const COMPANY_DEPARTMENT_DETAIL_CONFIG = {
  guideId: 'company-department/detail',
  actions: COMPANY_DEPARTMENT_CONFIG.detailsActions,
  fallbackUrl: COMPANY_DEPARTMENT_CONFIG.basePath,
  title: (record) => record?.name || 'Company Department',
  subtitle: (record) =>
    [
      record?.company_name ? `Company: ${record.company_name}` : null,
      record?.department_code ? `Code: ${record.department_code}` : null,
    ]
      .filter(Boolean)
      .join(' | '),
  sections: (record) => buildCompanyDepartmentOverviewSections(record),
};

export default COMPANY_DEPARTMENT_DETAIL_CONFIG;
