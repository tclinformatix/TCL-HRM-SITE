import { useMemo } from 'react';

export const useDefaultPermissionsTableConfig = () => {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Employee',
        width: '40%',
        render: (value, record) => (
          <div className="overflow-hidden">
            <div className="fw-semibold text-dark fs-13 text-truncate">{value}</div>
            <div className="text-muted fs-11">{record.employee_id}</div>
          </div>
        ),
      },
      { key: 'department', label: 'Department', width: '30%' },
      { key: 'company', label: 'Company', width: '30%' },
    ],
    []
  );

  return { columns };
};

export default useDefaultPermissionsTableConfig;
