import { useMemo } from 'react';
import { AppBadge, StatusBadge, formatDateText, formatCurrency } from '@/core';
import { HR_SALARY_APPRAISAL_CONFIG } from '../config/module.config';


/**
 * Table configuration hook for Employee Salary Appraisal Management list view.
 * 
 * Note: Following enterprise architecture and requirements, Edit, Delete,
 * Approve, and Reject actions are strictly isolated to the Details Page
 * via DetailsPageHeader / DetailsActionsRenderer.
 */
export const useHrSalaryAppraisalTableConfig = () => {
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
                                {emp.employee_full_name || '—'}
                            </span>
                            <div className="d-flex align-items-center gap-2 text-muted fs-11 mt-1">
                                {emp.employee_id && (
                                    <span className="font-monospace text-primary fw-medium">
                                        {emp.employee_id}
                                    </span>
                                )}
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
                    const display = isIncrement ? 'Increment' : isDecrement ? 'Decrement' : (row?.appraisal_type_display || value);

                    return (
                        <AppBadge
                            variant={isIncrement ? 'success' : isDecrement ? 'danger' : 'secondary'}
                            size="sm"
                            icon={isIncrement ? 'solar:arrow-up-linear' : isDecrement ? 'solar:arrow-down-linear' : 'solar:transfer-horizontal-linear'}
                        >
                            {display}
                        </AppBadge>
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
                        <AppBadge
                            variant={isIncrement ? 'success' : isDecrement ? 'danger' : 'secondary'}
                            size="sm"
                            className="font-monospace"
                        >
                            {prefix}{num.toFixed(2)}%
                        </AppBadge>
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
                label: 'Status',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => (
                    <StatusBadge
                        value={value !== undefined ? (value ? 'applied' : 'scheduled') : (row?.auto_created_approval_status || row?.status)}
                    />
                ),
            },
        ],
        []
    );


    const actions = HR_SALARY_APPRAISAL_CONFIG.listActions;

    return { columns, actions };
};

export default useHrSalaryAppraisalTableConfig;

