import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDateText from '@/utils/formatDateText';

export const useSignatoryLayerTableConfig = ({
    can = {},
    onView,
    onEdit,
    onDelete,
    onHistory,
} = {}) => {
    const columns = useMemo(
        () => [
            {
                key: 'signatory_layer',
                label: 'Layer',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => {
                    const layer = value ?? row?.signatory_layer;
                    return (
                        <Badge
                            bg="primary"
                            className="bg-opacity-10 text-primary border border-primary border-opacity-25 px-2 py-1 fw-semibold fs-12"
                        >
                            Layer {layer}
                        </Badge>
                    );
                },
            },
            {
                key: 'company_leave_policy',
                label: 'Leave Policy',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => {
                    const leaveType =
                        row?.company_leave_policy?.leave_type ||
                        (typeof value === 'object' ? value?.leave_type : value) ||
                        '—';
                    return (
                        <div className="d-flex align-items-center gap-1.5 py-0.5">
                            <IconifyIcon
                                icon="solar:diploma-verified-broken"
                                className="text-primary fs-16 flex-shrink-0"
                            />
                            <span className="fw-semibold text-dark fs-13">
                                {leaveType}
                            </span>
                        </div>
                    );
                },
            },
            {
                key: 'signatory_location',
                label: 'Signatory Location',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => {
                    const locationName =
                        row?.signatory_location?.name ||
                        (typeof value === 'object' ? value?.name : value) ||
                        '—';
                    return (
                        <div className="d-flex align-items-center gap-1.5">
                            <IconifyIcon
                                icon="solar:map-point-broken"
                                className="text-secondary fs-15 flex-shrink-0"
                            />
                            <span className="text-secondary fs-13">{locationName}</span>
                        </div>
                    );
                },
            },
            {
                key: 'signatory_department',
                label: 'Signatory Department',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => {
                    const dept =
                        row?.signatory_department ||
                        (typeof value === 'object' ? value : null);
                    if (!dept?.name) {
                        return (
                            <Badge
                                bg="light"
                                className="text-muted border fw-normal px-2 py-1"
                            >
                                All Departments / Unassigned
                            </Badge>
                        );
                    }
                    return (
                        <div className="d-flex align-items-center gap-1.5">
                            <IconifyIcon
                                icon="solar:buildings-2-broken"
                                className="text-secondary fs-15 flex-shrink-0"
                            />
                            <span className="text-secondary fs-13">{dept.name}</span>
                        </div>
                    );
                },
            },
            {
                key: 'signatory_count',
                label: 'Signatories',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => {
                    const count = value ?? row?.signatory_count ?? 0;
                    return (
                        <Badge
                            bg="info"
                            className="bg-opacity-10 text-info border border-info border-opacity-25 px-2 py-1 fw-medium fs-12 d-inline-flex align-items-center gap-1"
                        >
                            <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-14" />
                            <span>
                                {count} {count === 1 ? 'Signatory' : 'Signatories'}
                            </span>
                        </Badge>
                    );
                },
            },
            {
                key: 'created_at',
                label: 'Created At',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => {
                    const dateVal = value || row?.created_at;
                    return (
                        <span className="text-muted fs-12 font-monospace">
                            {dateVal ? formatDateText(dateVal) : '—'}
                        </span>
                    );
                },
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
            label: 'Edit',
            icon: 'solar:pen-2-broken',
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
            label: 'Delete',
            icon: 'solar:trash-bin-trash-broken',
            variant: 'soft-danger',
            visible: can.delete !== false,
            onClick: (row) => onDelete?.(row),
        },
    ], [can, onView, onEdit, onHistory, onDelete]);

    return { columns, actions };
};

export default useSignatoryLayerTableConfig;
