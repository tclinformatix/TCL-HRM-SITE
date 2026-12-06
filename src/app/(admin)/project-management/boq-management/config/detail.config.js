import Link from 'next/link';
import { StatusBadge } from '@/core';
import formatDateText from '@/utils/formatDateText';

export const BOQ_MANAGEMENT_DETAIL_CONFIG = {
  guideId: 'boq-management/detail',
  title: (record) => `BOQ Details - ${record?.code || record?.id || ''}`,
  recordTitle: (record) => record?.title || record?.code || 'BOQ Header',
  recordCode: (record) => record?.code,
  statusKey: 'status',
  sections: [
    {
      title: 'BOQ Information',
      icon: 'solar:document-text-broken',
      fields: [
        { key: 'code', label: 'BOQ Code', fontMonospace: true, fwSemibold: true, copyable: true },
        { key: 'title', label: 'Title' },
        {
          key: 'status',
          label: 'Status',
          render: (val, rec) => <StatusBadge status={rec?.status_display || val} />,
        },
        {
          key: 'project_name',
          label: 'Project',
          render: (_, rec) => rec?.project?.project_name || rec?.project_name || '—',
        },
        {
          key: 'project_code',
          label: 'Project Code',
          render: (_, rec) => {
            const code = rec?.project?.project_code || rec?.project_code;
            if (!code) return '—';
            return (
              <Link
                href={`/project-management/project/${code}?from=boq-items`}
                className="text-primary fw-semibold font-monospace fs-13 text-decoration-none"
                title="View Project Details"
              >
                {code}
              </Link>
            );
          },
        },
        {
          key: 'project_work_name',
          label: 'Project Work',
          render: (_, rec) => rec?.project_work?.project_work_name || rec?.project_work_name || '—',
        },
        {
          key: 'project_work_status',
          label: 'Work Status',
          render: (_, rec) => rec?.project_work?.status_display || '—',
        },
        {
          key: 'created_at',
          label: 'Created',
          render: (val) => formatDateText(val) || '—',
        },
        {
          key: 'updated_at',
          label: 'Last Updated',
          render: (val) => formatDateText(val) || '—',
        },
      ],
    },
  ],
};

export default BOQ_MANAGEMENT_DETAIL_CONFIG;
