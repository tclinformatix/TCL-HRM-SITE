import { useMemo } from 'react';
import { truncateText } from '@/utils/text';
import { formatAmount } from '@/utils/numberFormatter';

export const useProjectTableConfig = ({
    can,
    onView,
    onDelete,
    onHistory,
}) => {
    const columns = useMemo(
        () => [
            {
                key: 'project_code',
                label: 'Project Code',
                width: 220,
                copyable: true,
                render: (v) => <span className="text-secondary text-wrap d-block fw-normal font-monospace fs-14" style={{ minWidth: 100 }}>{v || '—'}</span>,
            },
            {
                key: 'project_name',
                label: 'Project Name',
                underlineOnHover: true,
                render: (val) => (
                    <span className="fw-medium text-dark">
                        {truncateText(val, 30)}
                    </span>
                ),
            },
            {
                key: 'short_name',
                label: 'Short Name',
                render: (val) => (val ? truncateText(val, 20) : '—'),
            },
            {
                key: 'project_type_name',
                label: 'Type',
                width: 130,
                render: (val) => truncateText(val, 20),
            },
            {
                key: 'location_name',
                label: 'Location',
                render: (val) => truncateText(val, 20),
            },
            {
                key: 'manager_name',
                label: 'Manager',
                width: 230,
                render: (val) => (
                    val !== undefined && val !== null
                        ? <span className='text-wrap d-block' style={{ minWidth: 180 }}>
                            {val}
                        </span>
                        : '—'
                    ),
            },
            {
                key: 'project_value',
                label: 'Project Value',
                align: 'end',
                width: 140,
                render: (val) => (
                    <span className="font-monospace text-wrap d-block" style={{ minWidth: 100 }}>
                        {val !== undefined && val !== null ? formatAmount(val) : '—'}
                    </span>
                ),
            },
            {
                key: 'works_count',
                label: 'Works Count',
                align: 'center',
                width: 110,
                render: (val) => (
                    val !== undefined && val !== null ? (
                        <span className="badge bg-light text-dark border border-light-subtle rounded-pill font-monospace fs-12 px-2.5 py-1">
                            {val}
                        </span>
                    ) : '—'
                ),
            },
        ],
        []
    );

    const actions = useMemo(
        () => [
            {
                key: 'view',
                label: 'Project Works',
                icon: 'solar:eye-broken',
                variant: 'soft-info',
                visible: true,
                onClick: onView,
            },
            {
                key: 'delete',
                label: 'Delete',
                icon: 'solar:trash-bin-trash-broken',
                variant: 'soft-danger',
                visible: can.delete,
                onClick: onDelete,
            },
            {
                key: 'history',
                label: 'View History',
                icon: 'solar:history-broken',
                variant: 'soft-secondary',
                visible: can.auditView,
                onClick: onHistory,
            },
        ].filter(action => action.visible !== false),
        [can.delete, can.auditView, onView, onDelete, onHistory]
    );

    return { columns, actions };
};
