import { useMemo } from 'react';

export const useVerificationTableConfig = () => {
    const columns = useMemo(
        () => [
            {
                key: 'employee_id',
                label: 'ID',
                render: (val) => <span className="fw-medium font-monospace">{val}</span>,
            },
            {
                key: 'employee_full_name',
                label: 'Name',
                render: (val) => val || '—',
            },
            {
                key: 'department',
                label: 'Department',
                render: (val) => val || '—',
            },
            {
                key: 'designation',
                label: 'Designation',
                render: (val) => val || '—',
            },
            {
                key: 'working_location',
                label: 'Location',
                render: (val) => val || '—',
            },
        ],
        []
    );

    return {
        columns,
    };
};
