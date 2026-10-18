import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';
import { EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG } from '../config/module.config';

/**
 * Pure column definition builder for Employee Salary Increment Requests.
 *
 * Per Enterprise standards:
 * - List view only provides read/navigation actions (View Details, Record Audit History).
 * - Workflow and modification actions (Edit, Cancel, Submit) are strictly handled on the Details Page.
 */
export const buildEmployeeSalaryIncrementRequestTableConfig = () => {
    const columns = [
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
                        <span className="fw-semibold text-body-emphasis fs-13">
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
                        {`+${parsed.toFixed(2)}%`}
                    </span>
                );
            },
        },
        {
            key: 'final_salary',
            label: 'Final Salary',
            align: 'end',
            headerClassName: 'text-end',
            className: 'text-end font-monospace fs-13 fw-semibold text-body-emphasis',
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
            key: 'created_by_hr',
            label: 'Origin',
            align: 'center',
            headerClassName: 'text-center',
            className: 'text-center',
            render: (value, row) => {
                const isHr = value !== undefined ? Boolean(value) : Boolean(row?.created_by_hr);
                return (
                    <span className={`badge ${isHr ? 'bg-info-subtle text-info border border-info-subtle' : 'bg-secondary-subtle text-secondary border border-secondary-subtle'} px-2 py-1 fs-11 fw-normal`}>
                        {isHr ? 'HR' : 'Self'}
                    </span>
                );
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
    ];

    const actions = EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG.listActions;

    return { columns, actions };
};

/**
 * React hook wrapper for table configuration.
 */
export const useEmployeeSalaryIncrementRequestTableConfig = () => {
    return useMemo(() => buildEmployeeSalaryIncrementRequestTableConfig(), []);
};

export default useEmployeeSalaryIncrementRequestTableConfig;
