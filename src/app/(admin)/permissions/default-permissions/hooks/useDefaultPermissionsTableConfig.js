import { useMemo } from 'react';
import { defineColumn } from '@/core';

export const useDefaultPermissionsTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'name',
        label: 'Employee',
        width: '40%',
        render: (value, record) => (
          <div className="overflow-hidden">
            <div className="fw-semibold text-dark fs-13 text-truncate">{value}</div>
            <div className="text-muted fs-11">{record.employee_id}</div>
          </div>
        ),
      }),
      defineColumn({ key: 'department', label: 'Department', width: '30%' }),
      defineColumn({ key: 'company', label: 'Company', width: '30%' }),
    ],
    []
  );

  return { columns };
};

export default useDefaultPermissionsTableConfig;
