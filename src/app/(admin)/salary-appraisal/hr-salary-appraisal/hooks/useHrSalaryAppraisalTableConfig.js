import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDateText from '@/utils/formatDateText';
import { actionTypeMeta, salaryDirectionMeta, workflowStatusVariant } from '../utils/actionTypes';

const formatCurrency = (amount) => {
    if (amount === undefined || amount === null || amount === '') return '—';
    const num = Number(amount);
    if (isNaN(num)) return amount;
    return `৳${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

/**
 * Table configuration hook for Employee Promotion and Appraisals list view.
 * 
 * Note: Following enterprise architecture and requirements, Edit, Delete,
 * Approve, and Reject actions are strictly isolated to the Details Page
 * via DetailsPageHeader / DetailsActionsRenderer.
 */
export const useHrSalaryAppraisalTableConfig = ({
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
                key: 'action_type',
                label: 'Action',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => {
                    const action = actionTypeMeta(value, row?.action_type_display);
                    const designationChanged =
                        row?.final_designation_title &&
                        row?.final_designation_title !== row?.current_designation_title;

                    return (
                        <div className="d-flex flex-column align-items-center gap-1">
                            <Badge
                                bg={`soft-${action.color}`}
                                className={`px-2 py-1 fs-11 fw-medium border border-${action.color} border-opacity-25 text-${action.color}`}
                            >
                                <IconifyIcon icon={action.icon} className="me-1 fs-12 align-middle" />
                                {action.label}
                            </Badge>
                            {designationChanged && (
                                <span className="text-muted fs-11">
                                    {row?.current_designation_title || '—'} → {row.final_designation_title}
                                </span>
                            )}
                        </div>
                    );
                },
            },
            {
                key: 'appraisal_type',
                label: 'Salary',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => {
                    const direction = salaryDirectionMeta(value || row?.appraisal_type, row?.appraisal_type_display);
                    const type = String(value || row?.appraisal_type || '').toLowerCase();
                    const icon =
                        type === 'increment'
                            ? 'solar:arrow-up-linear'
                            : type === 'decrement'
                                ? 'solar:arrow-down-linear'
                                : 'solar:minus-circle-linear';

                    return (
                        <Badge
                            bg={`soft-${direction.color}`}
                            className={`px-2 py-1 fs-11 fw-medium border border-${direction.color} border-opacity-25 text-${direction.color}`}
                        >
                            <IconifyIcon icon={icon} className="me-1 fs-12 align-middle" />
                            {direction.label}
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
                    if (!isIncrement && !isDecrement) {
                        return <span className="text-muted fs-12">No change</span>;
                    }

                    return (
                        <span
                            className={`badge ${isIncrement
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
                key: 'approval_status',
                label: 'Approval Status',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                // Empty for records made before approval existed
                render: (value, row) =>
                    value ? (
                        <StatusBadge value={value} status_display={row?.approval_status_display} />
                    ) : (
                        <span className="text-muted">—</span>
                    ),
            },
            {
                key: 'workflow_status',
                label: 'Workflow Status',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value) =>
                    value ? (
                        <StatusBadge value={value} variant={workflowStatusVariant(value)} />
                    ) : (
                        <span className="text-muted">—</span>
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

export default useHrSalaryAppraisalTableConfig;
