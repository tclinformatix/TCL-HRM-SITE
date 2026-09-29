import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import formatDateText from '@/utils/formatDateText';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

export const useResignationPolicyTableConfig = ({
    can = {},
    onView,
    onEdit,
    onDelete,
    onHistory,
} = {}) => {
    const columns = useMemo(
        () => [
            {
                key: 'notice_period_name',
                label: 'Notice Period Name',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                render: (val, row) => (
                    <span className="fw-semibold text-dark fs-13">
                        {val || row?.name || '—'}
                    </span>

                ),
            },
            {
                key: 'notice_period_days',
                label: 'Notice Period',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val) => (
                    <span className="badge bg-light text-primary border font-monospace fs-12 px-2 py-1">
                        <IconifyIcon icon="solar:clock-circle-bold-duotone" className="me-1 fs-13 align-middle" />
                        {val !== null && val !== undefined ? `${val} Days` : '—'}
                    </span>
                ),
            },

            {
                key: 'resignation_count',
                label: 'Linked Resignations',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val) => {
                    const count = Number(val) || 0;
                    return (
                        <Badge
                            bg={count > 0 ? 'info' : 'secondary'}
                            className="bg-opacity-10 text-dark border px-2 py-1 fs-12 fw-medium"
                        >
                            <IconifyIcon
                                icon="solar:users-group-rounded-bold-duotone"
                                className="me-1 fs-13 align-middle text-primary"
                            />
                            {count} {count === 1 ? 'Request' : 'Requests'}
                        </Badge>
                    );
                },
            },
            {
                key: 'description',
                label: 'Description',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (val) => (
                    <span
                        className="text-muted fs-12 text-truncate d-inline-block"
                        style={{ maxWidth: '240px' }}
                        title={val || ''}
                    >
                        {val || '—'}
                    </span>
                ),
            },

        ],
        []
    );

    const actions = useMemo(() => [
        {
            key: 'view',
            label: 'View Details',
            icon: 'solar:eye-broken',
            variant: 'soft-info',
            visible: can.view !== false,
            onClick: (row) => onView?.(row),
        },
        {
            key: 'edit',
            label: 'Edit Policy',
            icon: 'solar:pen-new-square-broken',
            variant: 'soft-warning',
            visible: can.update !== false,
            onClick: (row) => onEdit?.(row),
        },
        {
            key: 'history',
            label: 'Record Audit History',
            icon: 'solar:history-broken',
            variant: 'soft-secondary',
            visible: can.auditView !== false || can.auditViewModel !== false,
            onClick: (row) => onHistory?.(row),
        },
        {
            key: 'delete',
            label: 'Delete Policy',
            icon: 'solar:trash-bin-trash-broken',
            variant: 'soft-danger',
            visible: can.delete !== false,
            onClick: (row) => onDelete?.(row),
        },
    ], [can, onView, onEdit, onDelete, onHistory]);

    return { columns, actions };
};

export default useResignationPolicyTableConfig;
