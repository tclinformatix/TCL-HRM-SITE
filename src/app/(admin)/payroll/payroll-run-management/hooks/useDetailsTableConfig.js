import React, { useMemo } from 'react';

export const useDetailsTableConfig = () => {
    const rebateColumns = useMemo(() => [
        {
            key: 'employee_id',
            label: 'Employee ID',
            underlineOnHover: true,
            render: (val) => <span className="fw-medium font-monospace text-dark">{val}</span>
        },
        {
            key: 'name',
            label: 'Name',
            render: (val) => <span>{val || '—'}</span>
        }
    ], []);

    const loanColumns = useMemo(() => [
        {
            key: 'employee_id',
            label: 'Employee ID',
            underlineOnHover: true,
            render: (val) => <span className="fw-medium font-monospace text-dark">{val}</span>
        },
        {
            key: 'name',
            label: 'Name',
            render: (val) => <span>{val || '—'}</span>
        }
    ], []);

    return {
        rebateColumns,
        loanColumns
    };
};
