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
    onOpenSignatoriesModal,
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
                key: 'signatories',
                label: 'Signatories',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => {
                    const signatoriesList = row?.signatories || value || [];
                    const totalCount = row?.signatory_count ?? signatoriesList.length;

                    if (!signatoriesList || signatoriesList.length === 0) {
                        return (
                            <Badge
                                bg="light"
                                className="text-muted border px-2 py-1 fs-12 fw-normal"
                            >
                                None
                            </Badge>
                        );
                    }

                    const firstPerson = signatoriesList[0];
                    const remainingCount =
                        totalCount > 1
                            ? totalCount - 1
                            : signatoriesList.length > 1
                            ? signatoriesList.length - 1
                            : 0;

                    return (
                        <div className="d-flex flex-wrap align-items-center gap-2">
                            {/* First Signatory Info */}
                            <div
                                className="d-inline-flex align-items-center gap-2 py-1.5 px-3 rounded-2 bg-light border fs-12 cursor-pointer"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenSignatoriesModal?.(row);
                                }}
                                title="Click to view all signatories"
                            >
                                <IconifyIcon icon="solar:user-broken" className="fs-13 text-primary" />
                                <span className="fw-medium text-dark text-truncate" style={{ maxWidth: '180px' }}>
                                    {firstPerson.name || firstPerson.employee_id}
                                </span>
                                {firstPerson.designation && (
                                    <span className="text-muted fs-11 ms-1 d-none d-md-inline">
                                        ({firstPerson.designation})
                                    </span>
                                )}
                            </div>

                            {/* +N More Trigger Pill */}
                            {remainingCount > 0 && (
                                <Badge
                                    bg="primary"
                                    className="bg-opacity-10 text-primary border border-primary border-opacity-25 px-2.5 py-1.5 fw-semibold fs-11 cursor-pointer"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onOpenSignatoriesModal?.(row);
                                    }}
                                    title="Click to view all signatories"
                                    style={{ cursor: 'pointer' }}
                                >
                                    +{remainingCount} more
                                </Badge>
                            )}
                        </div>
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
        [onOpenSignatoriesModal]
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
