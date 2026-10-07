import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';

export const useSalaryIncrementManagementTableConfig = ({
    can = {},
    onView,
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
                render: (_, row) => {
                    const emp = row?.employee_details || {};
                    const fullName = emp.employee_full_name || '—';
                    const employeeId = emp.employee_id || '';
                    const status = emp.employee_status;

                    return (
                        <div className="d-flex flex-column gap-1">
                            <div className="d-flex align-items-center gap-2">
                                <span className="fw-semibold text-dark fs-13">
                                    {fullName}
                                </span>
                                {status && (
                                    <Badge
                                        bg={status === 'Active' ? 'success' : 'secondary'}
                                        className={`badge-soft-${status === 'Active' ? 'success' : 'secondary'} fs-10 px-1.5 py-0.5`}
                                    >
                                        {status}
                                    </Badge>
                                )}
                            </div>
                            {employeeId && (
                                <span className="text-muted fs-11 font-monospace">
                                    {employeeId}
                                </span>
                            )}
                        </div>
                    );
                },
            },
            {
                key: 'designation_department',
                label: 'Designation & Department',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (_, row) => {
                    const emp = row?.employee_details || {};
                    const designation = emp.employee_designation_name || '—';
                    const department = emp.employee_department_name || '—';

                    return (
                        <div className="d-flex flex-column">
                            <span className="fw-medium text-dark fs-12">
                                {designation}
                            </span>
                            <span className="text-muted fs-11">
                                {department}
                            </span>
                        </div>
                    );
                },
            },
            {
                key: 'current_salary',
                label: 'Current Salary',
                align: 'end',
                headerClassName: 'text-end',
                className: 'text-end',
                render: (val) => {
                    const num = parseFloat(val);
                    return (
                        <span className="fw-medium text-dark fs-12 font-monospace">
                            {!isNaN(num) ? formatCurrency(num) : (val || '—')}
                        </span>
                    );
                },
            },
            {
                key: 'increment_percentage',
                label: 'Increment %',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val) => {
                    const num = parseFloat(val);
                    return (
                        <Badge bg="primary" className="badge-soft-primary fs-12 fw-semibold px-2 py-1">
                            {!isNaN(num) ? `+${num.toFixed(2)}%` : (val ? `+${val}%` : '—')}
                        </Badge>
                    );
                },
            },
            {
                key: 'final_salary',
                label: 'Final Salary',
                align: 'end',
                headerClassName: 'text-end',
                className: 'text-end',
                render: (val) => {
                    const num = parseFloat(val);
                    return (
                        <span className="fw-bold text-success fs-13 font-monospace">
                            {!isNaN(num) ? formatCurrency(num) : (val || '—')}
                        </span>
                    );
                },
            },
            {
                key: 'effective_from',
                label: 'Effective Date',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (val) => (
                    <span className="text-muted fs-12 font-monospace">
                        {val ? formatDateText(val) : '—'}
                    </span>
                ),
            },
            {
                key: 'is_applied',
                label: 'Applied',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val) => (
                    <Badge
                        bg={val ? 'success' : 'secondary'}
                        className={`badge-soft-${val ? 'success' : 'secondary'} fs-11 px-2 py-0.5`}
                    >
                        {val ? 'Applied' : 'Pending'}
                    </Badge>
                ),
            },
            {
                key: 'status',
                label: 'Status',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => (
                    <StatusBadge value={row?.status_display || value} />
                ),
            },
            {
                key: 'created_at',
                label: 'Created At',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value) => (
                    <span className="text-muted fs-11 font-monospace">
                        {value ? formatDateText(value) : '—'}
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

export default useSalaryIncrementManagementTableConfig;
