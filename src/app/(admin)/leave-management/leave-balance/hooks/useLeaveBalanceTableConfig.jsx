import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import formatDateText from '@/utils/formatDateText';

export const useLeaveBalanceTableConfig = ({
    can = {},
    onView,
    onCarryForward,
    onDelete,
    onHistory,
} = {}) => {
    const columns = useMemo(
        () => [
            {
                key: 'employee',
                label: 'Employee',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => {
                    const emp = row?.employee || (typeof value === 'object' ? value : null);
                    const fullName = emp?.employee_full_name || emp?.name || (typeof value === 'string' ? value : '—');
                    const empId = emp?.employee_id || row?.employee_id;
                    const subtitle = [emp?.employee_designation, emp?.employee_department]
                        .filter(Boolean)
                        .join(' • ');

                    return (
                        <div className="py-0.5">
                            <div className="d-flex align-items-center gap-2">
                                <span className="fw-semibold text-dark fs-13">{fullName}</span>
                                {empId && (
                                    <Badge bg="light" className="text-muted border fw-normal font-monospace fs-11 px-1.5 py-0.5">
                                        {empId}
                                    </Badge>
                                )}
                            </div>
                            {subtitle && <div className="text-muted fs-11 mt-0.5">{subtitle}</div>}
                        </div>
                    );
                },
            },
            {
                key: 'leave_policy',
                label: 'Leave Policy',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => {
                    const policyName =
                        row?.leave_policy?.leave_type ||
                        (typeof value === 'object' ? value?.leave_type : value) ||
                        '—';
                    return <span className="fw-medium text-dark fs-13">{policyName}</span>;
                },
            },
            {
                key: 'year',
                label: 'Year',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value) => (
                    <Badge bg="light" className="text-body border fw-medium px-2 py-1 font-monospace fs-12">
                        {value || '—'}
                    </Badge>
                ),
            },
            {
                key: 'leave_balance',
                label: 'Total Balance',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value) => (
                    <span className="font-monospace fs-12 fw-medium text-body">
                        {value !== undefined && value !== null ? `${value} d` : '—'}
                    </span>
                ),
            },
            {
                key: 'total_used_days',
                label: 'Used',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value) => (
                    <span className="font-monospace fs-12 fw-semibold text-danger">
                        {value !== undefined && value !== null ? `${value} d` : '0 d'}
                    </span>
                ),
            },
            {
                key: 'carry_forward_balance',
                label: 'Carry Forward',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value) => (
                    <span className="font-monospace fs-12 text-secondary">
                        {value !== undefined && value !== null ? `${value} d` : '0 d'}
                    </span>
                ),
            },
            {
                key: 'available_balance',
                label: 'Available Balance',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value) => (
                    <Badge
                        bg="success"
                        className="bg-opacity-10 text-success border border-success border-opacity-25 px-2.5 py-1 fw-bold fs-12"
                    >
                        {value !== undefined && value !== null ? `${value} Days` : '0 Days'}
                    </Badge>
                ),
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
            key: 'carry_forward',
            label: 'Carry Forward',
            icon: 'solar:restart-broken',
            variant: 'soft-warning',
            visible: can.update !== false,
            onClick: (row) => onCarryForward?.(row),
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
    ], [can, onView, onCarryForward, onHistory, onDelete]);

    return { columns, actions };
};

export default useLeaveBalanceTableConfig;
