import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';

export const useEmployeeSalaryStructureTableConfig = ({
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
                    const fullName = row?.employee_full_name || emp?.employee_full_name || row?.employee || '—';
                    const employeeId = row?.employee_code || emp?.employee_id || row?.employee || '';
                    const department = emp?.department || '';
                    const designation = emp?.designation || '';

                    return (
                        <div className="d-flex flex-column">
                            <span className="fw-semibold text-dark fs-13">
                                {fullName}
                            </span>
                            <span className="text-muted fs-11 font-monospace">
                                {employeeId}
                                {department || designation ? ` • ${[department, designation].filter(Boolean).join(' - ')}` : ''}
                            </span>
                        </div>
                    );
                },
            },
            {
                key: 'salary_structure',
                label: 'Salary Structure',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (_, row) => {
                    const struct = row?.salary_structure_details || {};
                    const structureName = row?.structure_name || struct?.structure_name || (typeof row?.salary_structure === 'string' ? row.salary_structure : `Structure #${row?.salary_structure || '—'}`);
                    const gradeName = struct?.salary_grade_name || '';
                    const salaryType = row?.salary_type || struct?.salary_type || 'BASE_SALARY';

                    return (
                        <div className="d-flex flex-column">
                            <span className="fw-semibold text-dark fs-13">
                                {structureName}
                            </span>
                            <span className="text-muted fs-11 font-monospace">
                                {gradeName ? `${gradeName} • ` : ''}{salaryType.replace(/_/g, ' ')}
                            </span>
                        </div>
                    );
                },
            },
            {
                key: 'base_salary',
                label: 'Base Salary',
                align: 'end',
                headerClassName: 'text-end',
                className: 'text-end',
                render: (_, row) => {
                    const struct = row?.salary_structure_details || {};
                    const isCustom = row?.custom_base_salary !== null && row?.custom_base_salary !== undefined && row?.custom_base_salary !== '';
                    const salary = isCustom
                        ? row.custom_base_salary
                        : (row?.base_salary || struct?.base_salary);

                    return (
                        <div className="d-flex align-items-center justify-content-end gap-1">
                            <span className="fw-semibold text-dark fs-13 font-monospace">
                                {salary !== null && salary !== undefined ? formatCurrency(salary) : '—'}
                            </span>
                            {isCustom && (
                                <span className="badge bg-warning-subtle text-warning fs-10 px-1 py-0.5 rounded">
                                    Custom
                                </span>
                            )}
                        </div>
                    );
                },
            },
            {
                key: 'effective_from',
                label: 'Effective From',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val) => (
                    <span className="text-muted fs-12 font-monospace">
                        {val ? formatDateText(val) : '—'}
                    </span>
                ),
            },
            {
                key: 'effective_to',
                label: 'Effective To',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val) => (
                    <span className="text-muted fs-12 font-monospace">
                        {val ? formatDateText(val) : <span className="text-success">Present / Open</span>}
                    </span>
                ),
            },
            {
                key: 'is_active',
                label: 'Status',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val) => (
                    <StatusBadge value={val ? 'active' : 'inactive'} />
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
                visible: can.auditView !== false,
                onClick: (row) => onHistory?.(row),
            },
        ],
        [can, onView, onHistory]
    );

    return { columns, actions };
};

export default useEmployeeSalaryStructureTableConfig;
