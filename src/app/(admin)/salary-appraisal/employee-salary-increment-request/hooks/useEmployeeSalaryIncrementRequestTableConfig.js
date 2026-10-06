import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';

/**
 * Table configuration hook for Employee Salary Increment Requests.
 *
 * Per Enterprise standards:
 * - List view only provides read/navigation actions (View Details, Record Audit History).
 * - Workflow and modification actions (Edit, Cancel, Submit) are strictly handled on the Details Page.
 *
 * @param {Object} params
 * @param {Object} params.can - Permissions object.
 * @param {Function} params.onView - Handler for navigation to details.
 * @param {Function} params.onHistory - Handler to open row audit history modal.
 */
export const useEmployeeSalaryIncrementRequestTableConfig = ({
    can = {},
    onView,
    onHistory,
} = {}) => {
    // 1. Column Definitions
    const columns = useMemo(
        () => [
            {
                key: 'employee',
                label: 'Employee',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                render: (_, row) => {
                    const emp = row?.employee_details;
                    const fullName = emp?.employee_full_name || '—';
                    const empId = emp?.employee_id;
                    const designation = emp?.employee_designation_name;
                    const department = emp?.employee_department_name;

                    const subtitleParts = [
                        empId ? `ID: ${empId}` : null,
                        designation || null,
                        department || null,
                    ].filter(Boolean);

                    return (
                        <div className="d-flex flex-column">
                            <span className="fw-semibold text-dark fs-13">
                                {fullName}
                            </span>
                            {subtitleParts.length > 0 && (
                                <span className="text-muted fs-11 font-monospace">
                                    {subtitleParts.join(' • ')}
                                </span>
                            )}
                        </div>
                    );
                },
            },
            {
                key: 'current_salary',
                label: 'Current Salary',
                align: 'end',
                headerClassName: 'text-end',
                className: 'text-end font-monospace fs-13 text-muted',
                render: (value, row) => {
                    const salary = value ?? row?.current_salary;
                    return salary !== undefined && salary !== null
                        ? formatCurrency(salary)
                        : '—';
                },
            },
            {
                key: 'increment_percentage',
                label: 'Increment (%)',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => {
                    const pct = value ?? row?.increment_percentage;
                    const parsed = parseFloat(pct);
                    if (isNaN(parsed)) return '—';
                    return (
                        <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1 fs-12 fw-semibold">
                            +{parsed.toFixed(2)}%
                        </span>
                    );
                },
            },
            {
                key: 'final_salary',
                label: 'Final Salary',
                align: 'end',
                headerClassName: 'text-end',
                className: 'text-end font-monospace fs-13 fw-semibold text-dark',
                render: (value, row) => {
                    const salary = value ?? row?.final_salary;
                    return salary !== undefined && salary !== null
                        ? formatCurrency(salary)
                        : '—';
                },
            },
            {
                key: 'effective_from',
                label: 'Effective Date',
                headerClassName: 'text-start',
                className: 'text-start font-monospace fs-12 text-muted',
                render: (value, row) => {
                    const date = value ?? row?.effective_from;
                    return date ? formatDateText(date) : '—';
                },
            },
            {
                key: 'status',
                label: 'Status',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (_, row) => (
                    <StatusBadge
                        value={row?.status}
                        status_display={row?.status_display}
                    />
                ),
            },
        ],
        []
    );

    // 2. Action Items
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

export default useEmployeeSalaryIncrementRequestTableConfig;
