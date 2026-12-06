import Link from 'next/link';
import { StatusBadge } from '@/core';
import formatDateText from '@/utils/formatDateText';

export const BUDGET_MANAGEMENT_DETAIL_CONFIG = {
  guideId: 'budget-management/detail',
  title: (record) => `Budget Items - ${record?.title || record?.id || ''}`,
  recordTitle: (record) => record?.title || 'Budgeting Header',
  recordCode: (record) => record?.boq_header_code,
  statusKey: 'status',
  sections: [
    {
      title: 'Budgeting Header Information',
      icon: 'solar:calculator-broken',
      fields: [
        { key: 'title', label: 'Title' },
        {
          key: 'boq_header_code',
          label: 'BOQ Header Code',
          render: (val, rec) => {
            if (!val) return '—';
            const pk = rec?.boq_header_pk;
            if (!pk) return <span className="font-monospace fw-semibold">{val}</span>;
            return (
              <Link
                href={`/project-management/boq-management/boq-items/${pk}?from=budget-lines`}
                className="text-primary fw-semibold font-monospace fs-13 text-decoration-none"
                title="View BOQ Header Details"
              >
                {val}
              </Link>
            );
          },
        },
        {
          key: 'status',
          label: 'Status',
          render: (val, rec) => <StatusBadge status={rec?.status_display || val} />,
        },
        {
          key: 'vat',
          label: 'VAT (%)',
          render: (val) =>
            val !== undefined && val !== null ? (
              <span className="font-monospace">
                {Number(val).toLocaleString(undefined, {
                  minimumFractionDigits: 3,
                  maximumFractionDigits: 3,
                })}
                %
              </span>
            ) : (
              '0.000%'
            ),
        },
        {
          key: 'boq_header_project_name',
          label: 'Project',
          render: (val) => val || '—',
        },
        {
          key: 'boq_header_project_code',
          label: 'Project Code',
          render: (val) =>
            val ? (
              <Link
                href={`/project-management/project/${val}?from=budget-lines`}
                className="text-primary fw-semibold font-monospace fs-13 text-decoration-none"
                title="View Project Details"
              >
                {val}
              </Link>
            ) : (
              '—'
            ),
        },
        {
          key: 'created_at',
          label: 'Created At',
          render: (val) => formatDateText(val) || '—',
        },
        {
          key: 'created_by',
          label: 'Created By',
          render: (val) =>
            val?.employee_full_name ? (
              <>
                {val.employee_full_name}
                {val.employee_id && (
                  <span className="text-muted"> ({val.employee_id})</span>
                )}
                {val.company_name && (
                  <small className="d-block text-muted">{val.company_name}</small>
                )}
              </>
            ) : (
              '—'
            ),
        },
      ],
    },
  ],
};

export default BUDGET_MANAGEMENT_DETAIL_CONFIG;
