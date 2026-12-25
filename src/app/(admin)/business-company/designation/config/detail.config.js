import { Badge } from 'react-bootstrap';
import { COMPANY_DESIGNATION_CONFIG } from './module.config';

export function buildDesignationOverviewSections(details) {
  if (!details) return [];

  const totalEmployees = details.employee_count ?? (details.employees?.length || 0);

  return [
    {
      title: 'Designation Overview',
      titleIcon: 'solar:user-id-broken',
      guideAnchor: 'designation/detail.overview',
      fields: [
        { label: 'Designation Title', value: details.title || '—' },
        { label: 'Designation Code', value: details.designation_code || '—', type: 'code' },
        { label: 'Company', value: details.company_name || '—' },
        {
          label: 'Hierarchy Weight',
          value: details.designation_weight ?? 0,
          render: (val) => (
            <span className="badge bg-secondary-subtle text-secondary font-monospace fs-12 fw-medium px-2 py-1">
              {val !== undefined && val !== null ? val : 0}
            </span>
          ),
        },
        {
          label: 'Management Level',
          value: Boolean(details.is_management),
          render: (isMgmt) =>
            isMgmt ? (
              <Badge bg="primary" className="badge-soft-primary fs-11 fw-medium px-2 py-1">
                Management
              </Badge>
            ) : (
              <span className="text-muted fs-13">Non-Management</span>
            ),
        },
        {
          label: 'Executive Level',
          value: Boolean(details.is_executive),
          render: (isExec) =>
            isExec ? (
              <Badge bg="warning" className="badge-soft-warning fs-11 fw-medium px-2 py-1">
                Executive
              </Badge>
            ) : (
              <span className="text-muted fs-13">Non-Executive</span>
            ),
        },
        {
          label: 'Total Assigned Employees',
          value: totalEmployees,
          type: 'badge',
          badgeBg: 'info',
        },
      ],
    },
  ];
}

export function buildDesignationBottomSections(details) {
  if (!details) return [];

  return [
    {
      title: 'Description & Role Responsibilities',
      titleIcon: 'solar:document-text-broken',
      guideAnchor: 'designation/detail.description',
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

export const DESIGNATION_DETAIL_CONFIG = {
  guideId: 'designation/detail',
  actions: COMPANY_DESIGNATION_CONFIG.detailsActions,
  fallbackUrl: COMPANY_DESIGNATION_CONFIG.basePath,
  title: (record) => record?.title || 'Company Designation',
  subtitle: (record) =>
    [
      record?.company_name ? `Company: ${record.company_name}` : null,
      record?.designation_code ? `Code: ${record.designation_code}` : null,
    ]
      .filter(Boolean)
      .join(' | '),
  sections: (record) => buildDesignationOverviewSections(record),
};

export default DESIGNATION_DETAIL_CONFIG;
