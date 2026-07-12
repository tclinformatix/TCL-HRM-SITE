import { useMemo } from 'react';
import { truncateText } from '@/utils/text';

export const useWorkBreakdownTableConfig = ({ onView, onDelete, onHistory }) => {
    const columns = useMemo(
        () => [
            {
                key: 'code',
                label: 'Code',
                copyable: true,
                render: (val) => (
                    <span className="text-secondary text-wrap d-block fw-normal font-monospace fs-14" style={{ minWidth: 120 }}>
                        {val ?? '—'}
                    </span>
                ),
            },
            {
                key: 'name',
                label: 'Work Breakdown',
                underlineOnHover: true,
                render: (val) => (
                    <span className="fw-semibold text-dark">
                        {truncateText(val, 40)}
                    </span>
                ),
            },
            {
                key: 'work_type_name',
                label: 'Work Type',
                render: (val) => (
                    <span className="text-muted fw-medium">
                        {truncateText(val, 30)}
                    </span>
                ),
            },
            {
                key: 'company_name',
                label: 'Company',
                render: (val) => truncateText(val, 40),
            },
        ],
        []
    );

    const actions = useMemo(
        () => [
            {
                key: 'view',
                onClick: onView,
            },
            {
                key: 'delete',
                onClick: onDelete,
            },
            {
                key: 'history',
                onClick: onHistory,
            },
        ],
        [onView, onDelete, onHistory]
    );

    return {
 columns,
actions 
};
};
