import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import formatDateText from '@/utils/formatDateText';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

export const useTerminationPolicyTableConfig = ({
    can = {},
    onView,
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
                key: 'termination_count',
                label: 'Linked Terminations',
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
                            {count} {count === 1 ? 'Record' : 'Records'}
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
                        style={{ maxWidth: '260px' }}
                        title={val || ''}
                    >
                        {val || '—'}
                    </span>
                ),
            },
            {
                key: 'created_at',
                label: 'Created At',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (val) => (
                    <span className="text-muted fs-12 font-monospace">
                        {val ? formatDateText(val) : '—'}
                    </span>
                ),
            },
        ],
        []
    );

    // Note: Update and Delete actions are strictly handled on the Details Page per Enterprise Standards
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
            key: 'history',
            label: 'Record Audit History',
            icon: 'solar:history-broken',
            variant: 'soft-secondary',
            visible: can.auditView !== false || can.auditViewModel !== false,
            onClick: (row) => onHistory?.(row),
        },
    ], [can, onView, onHistory]);

    return { columns, actions };
};

export default useTerminationPolicyTableConfig;
