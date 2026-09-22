import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import formatDateText from '@/utils/formatDateText';

export const useCompanyDepartmentTableConfig = ({
    can = {},
    onView,
    onHistory,
    onAssignEmployee,
    onBulkAssignEmployees,
} = {}) => {
    const columns = useMemo(
        () => [
            {
                key: 'name',
                label: 'Department Name',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                minWidth: 160,
                whiteSpace: 'normal',
                render: (value, row) => (
                    <div className="d-flex flex-column text-wrap">
                        <span className="fw-semibold text-dark fs-13">
                            {value || row?.name || '—'}
                        </span>
                        {row?.description && (
                            <small className="text-muted text-wrap mt-0.5" style={{ maxWidth: 260 }}>
                                {row.description}
                            </small>
                        )}
                    </div>
                ),
            },
            {
                key: 'department_code',
                label: 'Code',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                minWidth: 140,
                render: (value) => (
                    <span className="badge bg-light text-dark border font-monospace fs-11 fw-normal px-2 py-1">
                        {value || '—'}
                    </span>
                ),
            },
            {
                key: 'department_id_prefix',
                label: 'Prefix',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                minWidth: 70,
                render: (value) => (
                    <span className="font-monospace text-secondary fs-12 fw-medium">
                        {value !== undefined && value !== null && value !== '' ? value : '—'}
                    </span>
                ),
            },
            {
                key: 'location_name',
                label: 'Location',
                headerClassName: 'text-start',
                className: 'text-start',
                minWidth: 180,
                whiteSpace: 'normal',
                render: (value) => (
                    <span className="text-muted fs-13 text-wrap d-inline-block">
                        {value || '—'}
                    </span>
                ),
            },
            {
                key: 'parent_department_name',
                label: 'Parent Department',
                headerClassName: 'text-start',
                className: 'text-start',
                minWidth: 200,
                whiteSpace: 'normal',
                render: (value) => (
                    <span className="text-muted fs-13 text-wrap d-inline-block">
                        {value || '—'}
                    </span>
                ),
            },
            {
                key: 'department_type_names',
                label: 'Department Types',
                headerClassName: 'text-start',
                className: 'text-start',
                minWidth: 160,
                whiteSpace: 'normal',
                render: (value, row) => {
                    const types = Array.isArray(value) ? value : (Array.isArray(row?.department_type_names) ? row.department_type_names : []);
                    if (!types || types.length === 0) return <span className="text-muted fs-12">—</span>;
                    return (
                        <div className="d-flex flex-wrap gap-1">
                            {types.map((typeName, idx) => (
                                <Badge key={idx} bg="info" className="badge-soft-info fs-11 fw-normal px-2 py-0.5">
                                    {typeName}
                                </Badge>
                            ))}
                        </div>
                    );
                },
            },
            {
                key: 'created_at',
                label: 'Created At',
                headerClassName: 'text-start',
                className: 'text-start',
                minWidth: 120,
                render: (value) => (
                    <span className="text-muted fs-12 font-monospace">
                        {value ? formatDateText(value) : '—'}
                    </span>
                ),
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
                visible: can.view !== false,
                onClick: (row) => onView?.(row),
            },
            {
                key: 'assign',
                label: 'Assign Employee',
                icon: 'solar:user-plus-broken',
                variant: 'soft-primary',
                visible: can.assign !== false,
                onClick: (row) => onAssignEmployee?.(row),
            },
            {
                key: 'bulkAssign',
                label: 'Bulk Assign Employees',
                icon: 'solar:users-group-two-rounded-broken',
                variant: 'soft-success',
                visible: can.assign !== false,
                onClick: (row) => onBulkAssignEmployees?.(row),
            },
            {
                key: 'history',
                label: 'Record Audit History',
                icon: 'solar:history-broken',
                variant: 'soft-secondary',
                visible: can.auditView !== false || can.auditViewModel !== false,
                onClick: (row) => onHistory?.(row),
            },
        ],
        [can, onView, onHistory, onAssignEmployee, onBulkAssignEmployees]
    );

    return { columns, actions };
};

export default useCompanyDepartmentTableConfig;
