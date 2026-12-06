export const WORK_BREAKDOWN_DETAIL_CONFIG = {
  title: (record) => record?.name || `Work Breakdown #${record?.id ?? ''}`,
  subtitle: (record) => {
    const parts = [];
    if (record?.code) parts.push(record.code);
    if (record?.work_type?.work_type) parts.push(record.work_type.work_type);
    return parts.join(' • ');
  },
  fallbackUrl: '/project-management/work-breakdown',
  guideId: 'work-breakdown/detail',
  sections: (record) => [
    {
      title: 'Work Breakdown Specifications',
      icon: 'solar:folder-open-broken',
      fields: [
        {
          label: 'Work Breakdown Code',
          value: record?.code || '—',
          mono: true,
        },
        {
          label: 'Work Breakdown Name',
          value: record?.name || '—',
        },
        {
          label: 'Work Type',
          value: record?.work_type?.work_type || '—',
        },
        {
          label: 'Project',
          render: () => (
            <div className="d-flex flex-column">
              <span className="fw-semibold text-dark">
                {record?.project?.project_name || record?.project_name || '—'}
              </span>
              {(record?.project?.project_code || record?.project_code) && (
                <small className="text-muted font-monospace">
                  {record?.project?.project_code || record?.project_code}
                </small>
              )}
            </div>
          ),
        },
        {
          label: 'Parent Breakdown',
          value: record?.parent?.name
            ? `${record.parent.name}${record.parent.code ? ` (${record.parent.code})` : ''}`
            : 'Root Level',
        },
        {
          label: 'Company',
          value: record?.work_type?.company?.company_name || '—',
        },
        {
          label: 'Reference ID',
          value: record?.work_type?.company?.reference_id || '—',
          mono: true,
        },
      ],
    },
  ],
};

export default WORK_BREAKDOWN_DETAIL_CONFIG;
