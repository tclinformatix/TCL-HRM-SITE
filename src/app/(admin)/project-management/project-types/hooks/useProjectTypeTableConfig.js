import { useMemo } from 'react';
import CountBadge from '@/components/ui/CountBadge';
import { defineColumn } from '@/core';
import { truncateText } from '@/utils/text';

export const useProjectTypeTableConfig = ({ onProjectsClick } = {}) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'type_name',
        label: 'Type Name',
        underlineOnHover: true,
        render: (val) => <span className="fw-semibold text-dark">{truncateText(val, 35)}</span>,
      }),
      defineColumn({
        key: 'company_name',
        label: 'Company',
        render: (val) => truncateText(val, 35),
      }),
      defineColumn({
        key: 'project_count',
        label: 'Projects',
        align: 'center',
        render: (val, row) => (
          <CountBadge
            count={val ?? 0}
            onClick={onProjectsClick ? () => onProjectsClick(row) : undefined}
          />
        ),
      }),
    ],
    [onProjectsClick]
  );

  const actions = useMemo(() => [{ key: 'view' }, { key: 'delete' }, { key: 'history' }], []);

  return { columns, actions };
};

export default useProjectTypeTableConfig;
