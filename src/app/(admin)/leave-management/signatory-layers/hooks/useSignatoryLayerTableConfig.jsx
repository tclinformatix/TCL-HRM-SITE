import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDateText from '@/utils/formatDateText';

/**
 * Table config for Step 1: Companies
 */
export const useCompanyTableConfig = ({ onSelect } = {}) => {
    const columns = useMemo(
        () => [
            {
                key: 'name',
                label: 'Company Name',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => (
                    <span className="fw-semibold text-primary cursor-pointer">
                        {row.name || value || '—'}
                    </span>
                ),
            },
            {
                key: 'short_name',
                label: 'Short Name',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => {
                    const shortName = row.short_name || value;
                    if (!shortName) return <span className="text-muted">—</span>;
                    return (
                        <Badge bg="light" text="dark" className="border font-monospace px-2 py-1 fs-12">
                            {shortName}
                        </Badge>
                    );
                },
            },
        ],
        []
    );

    const actions = useMemo(
        () => [
            {
                key: 'select',
                label: 'View Locations',
                icon: 'solar:arrow-right-broken',
                variant: 'soft-primary',
                onClick: (row) => onSelect?.(row),
            },
        ],
        [onSelect]
    );

    return { columns, actions };
};

/**
 * Table config for Step 2: Locations
 */
export const useLocationTableConfig = ({ onSelect } = {}) => {
    const columns = useMemo(
        () => [
            {
                key: 'name',
                label: 'Location Name',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => (
                    <span className="fw-semibold text-primary cursor-pointer">
                        {row.name || value || '—'}
                    </span>
                ),
            },
        ],
        []
    );

    const actions = useMemo(
        () => [
            {
                key: 'select',
                label: 'View Leave Types',
                icon: 'solar:arrow-right-broken',
                variant: 'soft-primary',
                onClick: (row) => onSelect?.(row),
            },
        ],
        [onSelect]
    );

    return { columns, actions };
};

/**
 * Table config for Step 3: Leave Types
 */
export const useLeaveTypeTableConfig = ({ onSelect } = {}) => {
    const columns = useMemo(
        () => [
            {
                key: 'leave_type',
                label: 'Leave Type',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => (
                    <span className="fw-semibold text-primary cursor-pointer">
                        {row.leave_type || row.name || value || '—'}
                    </span>
                ),
            },
        ],
        []
    );

    const actions = useMemo(
        () => [
            {
                key: 'select',
                label: 'Configure Signatories',
                icon: 'solar:arrow-right-broken',
                variant: 'soft-primary',
                onClick: (row) => onSelect?.(row),
            },
        ],
        [onSelect]
    );

    return { columns, actions };
};

/**
 * Table config for Step 4: Signatory Layers
 */
export const useSignatoryLayerTableConfig = ({
    can = {},
    onView,
    onDelete,
    onHistory,
} = {}) => {
    const columns = useMemo(
        () => [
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
                        <span className="fw-semibold text-dark fs-13">
                            {leaveType}
                        </span>
                    );
                },
            },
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
                        <span className="text-secondary fs-13">{locationName}</span>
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
                        <span className="text-secondary fs-13">{dept.name}</span>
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
                            bg="primary"
                            className="bg-opacity-10 text-primary border border-primary border-opacity-25 px-2 py-1 fw-medium fs-12 d-inline-flex align-items-center gap-1"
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
    ], [can, onView, onHistory, onDelete]);

    return { columns, actions };
};

export default useSignatoryLayerTableConfig;
