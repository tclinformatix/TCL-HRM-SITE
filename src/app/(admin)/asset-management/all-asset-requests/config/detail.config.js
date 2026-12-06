import Link from 'next/link';
import { AppBadge, StatusBadge } from '@/core';

const toText = (val) => {
  if (val === null || val === undefined || val === '') return '—';
  if (typeof val === 'object') {
    return (
      val.name ||
      val.sub_category_name ||
      val.employee_name ||
      val.project_name ||
      val.company_name ||
      String(val.id || val.pk || '—')
    );
  }
  return String(val);
};

const toLabel = (val) => {
  if (!val) return '—';
  return String(val)
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const formatDate = (val) => {
  if (!val) return '—';
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? String(val) : d.toLocaleDateString('en-GB');
};

export const ALL_ASSET_REQUESTS_DETAIL_CONFIG = {
  title: (record) =>
    record?.requester?.employee_name
      ? `By: ${record.requester.employee_name}${record.requester.employee_id ? ` (${record.requester.employee_id})` : ''}`
      : `Asset Request #${record?.id ?? ''}`,
  subtitle: (record) => {
    const cat = record?.sub_category?.category?.name;
    const subCat = record?.sub_category?.name;
    if (!cat && !subCat) return '';
    return `Category: ${cat || '—'} | Sub-Category: ${subCat || '—'}`;
  },
  fallbackUrl: '/asset-management/all-asset-requests',
  guideId: 'all-asset-requests/detail',
  sections: (record) => {
    const companyPk = record?.company_information?.company_pk || '';
    const assignment = record?.asset_assignment;
    const isAssigned = String(assignment?.status || '').toUpperCase() === 'ASSIGNED';

    const sections = [
      {
        title: 'Request Overview',
        icon: 'solar:clipboard-list-broken',
        fields: [
          {
            label: 'Company',
            value: record?.company_information?.company_name || '—',
          },
          {
            label: 'Requester',
            render: () => (
              <div className="d-flex flex-wrap align-items-center gap-2">
                <span className="fw-semibold text-primary">
                  {toText(record?.requester?.employee_name)}
                </span>
                {record?.requester?.employee_id && (
                  <small className="text-muted font-monospace">
                    ({record.requester.employee_id})
                  </small>
                )}
              </div>
            ),
          },
          {
            label: 'Request Type',
            render: () => (
              <AppBadge
                variant={
                  String(record?.request_type || '').toUpperCase() === 'PROJECT'
                    ? 'info'
                    : 'primary'
                }
                size="sm"
              >
                {record?.request_type_display || toLabel(record?.request_type)}
              </AppBadge>
            ),
          },
          {
            label: 'Project',
            value:
              String(record?.request_type || '').toUpperCase() === 'PROJECT'
                ? record?.project?.project_name || record?.project_name || '—'
                : 'N/A (Personal)',
          },
          {
            label: 'Category',
            value: record?.sub_category?.category?.name || record?.category_name || '—',
          },
          {
            label: 'Sub Category',
            value: record?.sub_category?.name || record?.sub_category_name || '—',
          },
          {
            label: 'Quantity',
            value: record?.quantity ?? 1,
            mono: true,
          },
          {
            label: 'Required Date',
            value: formatDate(record?.required_date),
          },
          {
            label: 'Duration Type',
            value: record?.duration_type_display || toLabel(record?.duration_type),
          },
          ...(String(record?.duration_type || '').toUpperCase() === 'TEMPORARY'
            ? [
                {
                  label: 'Duration (Months)',
                  value: record?.duration_months ?? '—',
                  mono: true,
                },
              ]
            : []),
          {
            label: 'Request Status',
            render: () => (
              <StatusBadge value={record?.status} status_display={record?.status_display} />
            ),
          },
          {
            label: 'Assignment Status',
            render: () => <StatusBadge value={assignment?.status || 'Pending'} />,
          },
          {
            label: 'Requested At',
            value: formatDate(record?.created_at),
          },
          ...(record?.submitted_at
            ? [
                {
                  label: 'Submitted At',
                  value: formatDate(record.submitted_at),
                },
              ]
            : []),
          {
            label: 'Description',
            value: toText(record?.description),
            fullWidth: true,
          },
          {
            label: 'Justification',
            value: toText(record?.justification),
            fullWidth: true,
          },
        ],
      },
    ];

    if (isAssigned && assignment) {
      const assetHref = companyPk
        ? `/asset-management/asset/${assignment.asset_id}?company=${companyPk}`
        : `/asset-management/asset/${assignment.asset_id}`;

      sections.push({
        title: 'Assigned Asset',
        icon: 'solar:box-broken',
        fields: [
          {
            label: 'Assigned Asset',
            render: () => (
              <Link href={assetHref} className="fw-semibold text-primary text-decoration-underline">
                {toText(assignment.asset_name)}
              </Link>
            ),
          },
          {
            label: 'Assigned Asset Category',
            value: toText(assignment.asset_category),
          },
          {
            label: 'Assigned Asset Sub Category',
            value: toText(assignment.asset_sub_category),
          },
        ],
      });
    }

    return sections;
  },
};

export default ALL_ASSET_REQUESTS_DETAIL_CONFIG;
