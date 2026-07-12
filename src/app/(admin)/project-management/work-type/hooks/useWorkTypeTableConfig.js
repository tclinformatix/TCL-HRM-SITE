import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { truncateText } from '@/utils/text';

export const useWorkTypeTableConfig = ({ onView, onDelete, onHistory }) => {
    const columns = useMemo(
        () => [
            {
                key: 'work_type',
                label: 'Work Type',
                underlineOnHover: true,
                render: (val) => (
                    <span className="fw-semibold text-dark">
                        {truncateText(val, 30)}
                    </span>
                ),
            },
            {
                key: 'company_name',
                label: 'Company',
                render: (val) => truncateText(val, 40),
            },
            {
                key: 'company_reference_id',
                label: 'Ref. ID',
                render: (val) => (
                    <span className="text-info text-wrap d-block fw-normal font-monospace fs-14" style={{ minWidth: 120 }}>
                        {val ?? '—'}
                    </span>
                ),
            },
            {
                key: 'breakdown_count',
                label: 'Breakdowns',
                align: 'center',
                render: (val) => (
                    <Badge bg="light" className="text-dark border-light-subtle rounded-pill font-monospace fw-normal">
                        {val ?? 0}
                    </Badge>
                ),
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
