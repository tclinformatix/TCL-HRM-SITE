import { useMemo } from 'react';
import TableLink from '@/components/table/TableLink';
import { Badge } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';

export const useSalaryStructureTableConfig = () => {
    const columns = useMemo(
        () => [
            {
                key: 'structure_name',
                label: 'Structure Name',
                render: (value, row) => (
                    <TableLink
                        basePath="/salary/salary-structures"
                        id={row?.id}
                        subText={row?.description}
                        subTextTruncate={240}
                    >
                        {value || row?.structure_name || '—'}
                    </TableLink>
                ),
            },
            {
                key: 'salary_grade_name',
                label: 'Salary Grade',
                render: (value, row) => {
                    const record = row || {};
                    const gradeName = value || record.salary_grade_name || record.salary_grade_details?.grade_name || '—';
                    return (
                        <span className="badge bg-light text-dark border font-monospace fs-12 px-2 py-1">
                            {gradeName}
                        </span>
                    );
                },
            },
            {
                key: 'salary_type',
                label: 'Salary Type',
                render: (value, row) => {
                    const record = row || {};
                    const salaryType = value || record.salary_type;
                    const isHourly = salaryType === 'HOURLY';
                    return (
                        <span
                            className={`badge ${isHourly
                                ? 'bg-warning-subtle text-warning border border-warning-subtle'
                                : 'bg-primary-subtle text-primary border border-primary-subtle'
                                } px-2 py-1 fs-12`}
                        >
                            {isHourly ? 'Hourly Rate' : 'Base Salary'}
                        </span>
                    );
                },
            },
            {
                key: 'rate_or_base',
                label: 'Salary / Rate',
                render: (_val, row) => {
                    const record = row || {};
                    const isHourly = record.salary_type === 'HOURLY';
                    const amount = isHourly ? record.hourly_rate : record.base_salary;
                    const num = Number(amount);
                    if (amount === null || amount === undefined || isNaN(num)) {
                        return <span className="text-muted">—</span>;
                    }
                    return (
                        <span className="fw-semibold text-dark">
                            {formatCurrency(num)}
                            {isHourly && <span className="text-muted fs-11 fw-normal"> / hr</span>}
                        </span>
                    );
                },
            },
            {
                key: 'components',
                label: 'Components',
                render: (_val, row) => {
                    const record = row || {};
                    return (
                        <div className="d-flex align-items-center gap-1 flex-wrap">
                            <span
                                className="badge bg-info-subtle text-info border border-info-subtle fs-11 fw-medium px-2 py-1"
                                title={`${record.allowances_count || 0} Allowance Types`}
                            >
                                <IconifyIcon icon="solar:wallet-money-broken" className="me-1" />
                                {record.allowances_count || 0} Allowances
                            </span>
                            <span
                                className="badge bg-danger-subtle text-danger border border-danger-subtle fs-11 fw-medium px-2 py-1"
                                title={`${record.deductions_count || 0} Deduction Types`}
                            >
                                <IconifyIcon icon="solar:hand-money-broken" className="me-1" />
                                {record.deductions_count || 0} Deductions
                            </span>
                        </div>
                    );
                },
            },
            {
                key: 'employees_count',
                label: 'Employees',
                render: (value, row) => {
                    const record = row || {};
                    const count = value !== undefined ? value : (record.employees_count ?? 0);
                    return (
                        <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle fs-11 px-2 py-1">
                            <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-1" />
                            {count}
                        </span>
                    );
                },
            },
            {
                key: 'is_active',
                label: 'Status',
                render: (value, row) => {
                    const record = row || {};
                    const isActive = value !== undefined ? value : record.is_active;
                    return <StatusBadge value={isActive ? 'active' : 'inactive'} />;
                },
            },
        ],
        []
    );

    // Row Actions: View Details, Clone, Audit History
    const actions = useMemo(() => ['view', 'clone', 'history'], []);

    return { columns, actions };
};

export default useSalaryStructureTableConfig;
