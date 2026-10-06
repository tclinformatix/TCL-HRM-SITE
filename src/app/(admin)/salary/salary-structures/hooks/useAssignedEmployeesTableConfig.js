import { useMemo } from 'react';
import Link from 'next/link';
import { Form } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import AppButton from '@/components/ui/AppButton';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';

/**
 * Table configuration hook for the Assigned Employees table within a Salary Structure.
 *
 * @param {Object} params
 * @param {Array} params.selectedRowIds - Currently selected employee codes/IDs.
 * @param {Function} params.onToggleSelectRow - Handler for toggling single employee selection.
 * @param {Function} params.onToggleSelectAll - Handler for toggling select all employees.
 * @param {boolean} params.allSelected - Boolean indicating if all visible rows are selected.
 * @param {boolean} params.isHourly - Whether the salary structure is hourly.
 * @param {Object} params.details - Current structure details for default salary fallback.
 * @param {Function} params.onRemoveEmployee - Handler when remove employee action button is clicked.
 */
export const useAssignedEmployeesTableConfig = ({
    selectedRowIds = [],
    onToggleSelectRow,
    onToggleSelectAll,
    allSelected = false,
    isHourly = false,
    details = null,
    onRemoveEmployee,
}) => {
    const columns = useMemo(
        () => [
            {
                key: 'selection',
                width: '40px',
                headerRender: () => (
                    <Form.Check
                        type="checkbox"
                        aria-label="Select all employees"
                        checked={allSelected}
                        onChange={onToggleSelectAll}
                    />
                ),
                render: (_, emp) => {
                    const empCode = emp.employee_code || emp.employee || emp.employee_id || emp.id;
                    const isSelected = selectedRowIds.includes(empCode);
                    return (
                        <Form.Check
                            type="checkbox"
                            aria-label={`Select ${emp.employee_full_name || emp.full_name || empCode}`}
                            checked={isSelected}
                            onChange={() => onToggleSelectRow?.(empCode)}
                        />
                    );
                },
            },
            {
                key: 'employee_id',
                label: 'Employee ID',
                width: '150px',
                render: (_, emp) => {
                    const empCode = emp.employee_code || emp.employee || emp.employee_id || emp.id;
                    return (
                        <Link
                            href={`/employees/${empCode}`}
                            className="font-monospace fw-semibold text-primary px-2 py-1 rounded bg-primary-subtle text-decoration-none d-inline-block fs-12"
                        >
                            {empCode}
                        </Link>
                    );
                },
            },
            {
                key: 'employee_name',
                label: 'Employee Name',
                render: (_, emp) => {
                    const empName =
                        emp.employee_full_name ||
                        emp.full_name ||
                        [emp.employee_first_name, emp.employee_last_name].filter(Boolean).join(' ') ||
                        '—';
                    return (
                        <div>
                            <span className="fw-semibold text-dark">{empName}</span>
                            {emp.company_name && emp.company_name !== details?.company_name && (
                                <div className="fs-11 text-muted">{emp.company_name}</div>
                            )}
                        </div>
                    );
                },
            },
            {
                key: 'effective_from',
                label: 'Effective From',
                render: (val, emp) => {
                    const date = val || emp.effective_from;
                    return (
                        <span className="font-monospace text-muted fs-12">
                            {date ? formatDateText(date) : '—'}
                        </span>
                    );
                },
            },
            {
                key: 'effective_to',
                label: 'Effective To',
                render: (val, emp) => {
                    const date = val || emp.effective_to;
                    return (
                        <span className="font-monospace text-muted fs-12">
                            {date ? formatDateText(date) : 'Present'}
                        </span>
                    );
                },
            },
            {
                key: 'assigned_salary',
                label: 'Assigned Salary',
                render: (_, emp) => {
                    const assignedSalary =
                        emp.base_salary ||
                        emp.custom_base_salary ||
                        emp.hourly_rate ||
                        emp.custom_hourly_rate ||
                        (isHourly ? details?.hourly_rate : details?.base_salary);
                    return (
                        <span className="font-monospace fw-medium text-dark">
                            {assignedSalary ? formatCurrency(assignedSalary) : 'Default Structure'}
                        </span>
                    );
                },
            },
            {
                key: 'status',
                label: 'Status',
                width: '110px',
                render: (_, emp) => (
                    <StatusBadge status={emp.is_active !== false ? 'ACTIVE' : 'INACTIVE'} />
                ),
            },
            {
                key: 'action',
                label: 'Action',
                width: '80px',
                align: 'end',
                render: (_, emp) => {
                    const empName =
                        emp.employee_full_name ||
                        emp.full_name ||
                        emp.employee_code ||
                        'employee';
                    return (
                        <div className="text-end">
                            <AppButton
                                size="sm"
                                variant="outline-danger"
                                icon="solar:user-minus-broken"
                                title={`Remove ${empName} from structure`}
                                onClick={() => onRemoveEmployee?.(emp)}
                            />
                        </div>
                    );
                },
            },
        ],
        [
            selectedRowIds,
            onToggleSelectRow,
            onToggleSelectAll,
            allSelected,
            isHourly,
            details,
            onRemoveEmployee,
        ]
    );

    return { columns };
};

export default useAssignedEmployeesTableConfig;
