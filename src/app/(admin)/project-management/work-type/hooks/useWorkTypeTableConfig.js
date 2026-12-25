import { useMemo } from 'react';
import CountBadge from '@/components/ui/CountBadge';
import { defineColumn } from '@/core';
import { truncateText } from '@/utils/text';

export const useWorkTypeTableConfig = ({ onBreakdownsClick } = {}) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'work_type',
        label: 'Work Type',
        underlineOnHover: true,
        render: (val) => <span className="fw-semibold text-dark">{truncateText(val, 32)}</span>,
      }),
      defineColumn({
        key: 'project',
        label: 'Project',
        render: (_, row) => {
          const projectName = row?.project?.project_name || row?.project_name || '—';
          const projectCode = row?.project?.project_code || row?.project_code || '';
          return (
            <div className="d-flex flex-column">
              <span className="fw-semibold text-dark fs-13">{truncateText(projectName, 35)}</span>
              {projectCode && (
                <small className="text-muted font-monospace fs-12">{projectCode}</small>
              )}
            </div>
          );
        },
      }),
      defineColumn({
        key: 'company_reference_id',
        label: 'Ref. ID',
        render: (val) => (
          <span className="text-info d-block font-monospace fs-13" style={{ minWidth: 110 }}>
            {val ?? '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'breakdown_count',
        label: 'Breakdowns',
        align: 'center',
        render: (val, row) => (
          <CountBadge
            count={val ?? 0}
            onClick={onBreakdownsClick ? () => onBreakdownsClick(row) : undefined}
          />
        ),
      }),
    ],
    [onBreakdownsClick]
  );

  const actions = useMemo(() => [{ key: 'view' }, { key: 'delete' }, { key: 'history' }], []);

  return { columns, actions };
};

export default useWorkTypeTableConfig;
