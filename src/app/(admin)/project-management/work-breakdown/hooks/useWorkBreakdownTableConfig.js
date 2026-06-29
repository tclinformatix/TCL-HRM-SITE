import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { truncateText } from '@/utils/text';

export const useWorkBreakdownTableConfig = ({ can, onView, onDelete, onHistory }) => {
    const columns = useMemo(
        () => [
            {
                key: 'code',
                label: 'Code',
                align: 'center',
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
                label: 'View Details',
                icon: 'solar:eye-broken',
                variant: 'soft-info',
                onClick: onView,
            },
            {
                key: 'delete',
                label: 'Delete',
                icon: 'solar:trash-bin-trash-broken',
                variant: 'soft-danger',
                visible: () => can.delete,
                onClick: onDelete,
            },
            {
                key: 'history',
                label: 'View History',
                icon: 'solar:history-broken',
                variant: 'soft-secondary',
                visible: () => can.auditView,
                onClick: onHistory,
            },
        ],
        [can.delete, can.auditView, onView, onDelete, onHistory]
    );

    return { columns, actions };
};
