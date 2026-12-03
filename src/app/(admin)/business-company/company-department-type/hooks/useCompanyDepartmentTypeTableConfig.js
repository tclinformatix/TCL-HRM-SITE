import { useMemo } from 'react';
import { defineColumn, makeDateColumn } from '@/core';

export const useCompanyDepartmentTypeTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'department_type',
        label: 'Department Type',
        render: (value, row) => (
          <span className="fw-semibold text-body-emphasis fs-13">
            {value || row?.department_type || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'description',
        label: 'Description',
        render: (value, row) => {
          const desc = value || row?.description;
          if (!desc) return <span className="text-muted fs-12">—</span>;
          return (
            <span
              className="text-muted fs-12 text-truncate d-inline-block"
              style={{ maxWidth: 500 }}
              title={desc}
            >
              {desc}
            </span>
          );
        },
      }),
      makeDateColumn({
        key: 'created_at',
        label: 'Created Date',
      }),
    ],
    []
  );

  return { columns };
};

export default useCompanyDepartmentTypeTableConfig;
