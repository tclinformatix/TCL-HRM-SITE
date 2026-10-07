import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDateText from '@/utils/formatDateText';

const formatCurrency = (amount) => {
    if (amount === undefined || amount === null || amount === '') return '—';
    const num = Number(amount);
    if (isNaN(num)) return amount;
    return `৳${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

/**
 * Table configuration hook for Automated Salary Appraisals list view.
 * 
 * In accordance with enterprise architecture standards and requirements:
 * Approve, Reject, and Delete actions are strictly handled on the Details Page
 * via DetailsPageHeader and DetailsActionsRenderer.
 */
export const useAutomatedSalaryAppraisalTableConfig = ({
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
                render: (_value, row) => {
                    const emp = row?.employee_details || {};
                    return (
                        <div className="d-flex flex-column py-1">
                            <span className="fw-semibold text-dark fs-13">
                                {emp.employee_full_name || emp.name || '—'}
                            </span>
                            <div className="d-flex align-items-center gap-2 text-muted fs-11 mt-1">
                                <span className="font-monospace text-primary fw-medium">
                                    {emp.employee_id || '—'}
                                </span>
                                {emp.employee_designation_name && (
                                    <>
                                        <span>•</span>
                                        <span>{emp.employee_designation_name}</span>
                                    </>
                                )}
                                {emp.employee_department_name && (
                                    <>
                                        <span>•</span>
                                        <span>{emp.employee_department_name}</span>
                                    </>
                                )}
                            </div>
                        </div>
                    );
                },
            },
            {
                key: 'appraisal_type',
                label: 'Type',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => {
                    const type = (value || row?.appraisal_type || '').toLowerCase();
                    const isIncrement = type === 'increment';
                    const isDecrement = type === 'decrement';
                    const display = isIncrement
                        ? 'Increment'
                        : isDecrement
                        ? 'Decrement'
                        : (row?.appraisal_type_display || value || '—');

                    return (
                        <Badge
                            bg={isIncrement ? 'soft-success' : isDecrement ? 'soft-danger' : 'soft-secondary'}
                            className={`px-2 py-1 fs-11 fw-medium border ${
                                isIncrement
                                    ? 'border-success border-opacity-25 text-success'
                                    : isDecrement
                                    ? 'border-danger border-opacity-25 text-danger'
                                    : 'border-secondary border-opacity-25 text-secondary'
                            }`}
                        >
                            <IconifyIcon
                                icon={
                                    isIncrement
                                        ? 'solar:arrow-up-linear'
                                        : isDecrement
                                        ? 'solar:arrow-down-linear'
                                        : 'solar:transfer-horizontal-linear'
                                }
                                className="me-1 fs-12 align-middle"
                            />
                            {display}
                        </Badge>
                    );
                },
            },
            {
                key: 'current_salary',
                label: 'Current Salary',
                align: 'end',
                headerClassName: 'text-end',
                className: 'text-end',
                render: (value) => (
                    <span className="fs-13 text-secondary font-monospace">
                        {formatCurrency(value)}
                    </span>
                ),
            },
            {
                key: 'change_by',
                label: 'Change (%)',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => {
                    const type = (row?.appraisal_type || '').toLowerCase();
                    const isIncrement = type === 'increment';
                    const isDecrement = type === 'decrement';
                    const prefix = isIncrement ? '+' : isDecrement ? '-' : '';
                    const num = parseFloat(value || 0);

                    return (
                        <span
                            className={`badge ${
                                isIncrement
                                    ? 'bg-success-subtle text-success'
                                    : isDecrement
                                    ? 'bg-danger-subtle text-danger'
                                    : 'bg-secondary-subtle text-secondary'
                            } fw-semibold font-monospace px-2 py-1 fs-12`}
                        >
                            {prefix}{num.toFixed(2)}%
                        </span>
                    );
                },
            },
            {
                key: 'final_salary',
                label: 'Final Salary',
                align: 'end',
                headerClassName: 'text-end',
                className: 'text-end',
                render: (value) => (
                    <span className="fs-13 fw-bold text-dark font-monospace">
                        {formatCurrency(value)}
                    </span>
                ),
            },
            {
                key: 'effective_from',
                label: 'Effective Period',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => (
                    <div className="d-flex flex-column fs-12 font-monospace text-muted">
                        <span className="text-dark fw-medium">
                            From: {value ? formatDateText(value) : '—'}
                        </span>
                        {row?.effective_to && (
                            <span className="fs-11 text-muted">
                                To: {formatDateText(row.effective_to)}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                key: 'is_applied',
                label: 'Applied',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value) => (
                    <Badge
                        bg={value ? 'soft-primary' : 'soft-secondary'}
                        className={`px-2 py-1 fs-11 fw-medium border ${
                            value
                                ? 'border-primary border-opacity-25 text-primary'
                                : 'border-secondary border-opacity-25 text-secondary'
                        }`}
                    >
                        {value ? 'Applied' : 'Pending'}
                    </Badge>
                ),
            },
            {
                key: 'auto_created_approval_status',
                label: 'Status',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => (
                    <StatusBadge value={value || row?.status || 'Pending'} />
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
                key: 'history',
                label: 'Record Audit History',
                icon: 'solar:history-broken',
                variant: 'soft-secondary',
                visible: can.auditView !== false || can.auditViewModel !== false,
                onClick: (row) => onHistory?.(row),
            },
        ],
        [can, onView, onHistory]
    );

    return { columns, actions };
};

export default useAutomatedSalaryAppraisalTableConfig;
