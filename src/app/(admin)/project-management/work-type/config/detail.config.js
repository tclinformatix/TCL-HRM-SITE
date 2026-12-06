export const WORK_TYPE_DETAIL_CONFIG = {
  title: (record) => record?.work_type || `Work Type #${record?.id ?? ''}`,
  subtitle: (record) =>
    record?.project?.project_name
      ? `${record.project.project_name} (${record.project.project_code || ''})`
      : record?.company?.company_name || '',
  fallbackUrl: '/project-management/work-type',
  guideId: 'work-type/detail',
  sections: (record) => [
    {
      title: 'Work Type Specifications',
      icon: 'solar:layers-broken',
      fields: [
        {
          label: 'Work Type Name',
          value: record?.work_type || '—',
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
      ],
    },
  ],
};

export default WORK_TYPE_DETAIL_CONFIG;
