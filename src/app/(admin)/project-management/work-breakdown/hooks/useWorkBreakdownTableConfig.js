import { useMemo } from 'react';
import { truncateText } from '@/utils/text';

export const useWorkBreakdownTableConfig = () => {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Work Breakdown',
        underlineOnHover: true,
        width: '35%',
        render: (value, row) => {
          const isRoot = !row?.level;
          return (
            <span
              className={`tree-table-hover-underline ${isRoot ? 'fw-semibold text-primary' : 'fw-medium text-dark'}`}
            >
              {truncateText(value, 40)}
            </span>
          );
        },
      },
      {
        key: 'code',
        label: 'Code',
        width: '15%',
        render: (value) => (
          <span className="text-primary fw-semibold font-monospace fs-13">{value || '—'}</span>
        ),
      },
      {
        key: 'work_type_name',
        label: 'Work Type',
        width: '18%',
        render: (value, row) => (
          <span className="text-muted fw-medium fs-13">
            {truncateText(row?.work_type_name || row?.work_type || value || '—', 30)}
          </span>
        ),
      },
      {
        key: 'project',
        label: 'Project',
        width: '20%',
        render: (_, row) => (
          <div className="d-flex flex-column">
            <span className="fw-semibold text-dark fs-13">
              {truncateText(row?.project?.project_name || row?.project_name || '—', 35)}
            </span>
            {(row?.project?.project_code || row?.project_code) && (
              <small className="text-muted font-monospace fs-12">
                {row?.project?.project_code || row?.project_code}
              </small>
            )}
          </div>
        ),
      },
    ],
    []
  );

  return { columns };
};

export default useWorkBreakdownTableConfig;
