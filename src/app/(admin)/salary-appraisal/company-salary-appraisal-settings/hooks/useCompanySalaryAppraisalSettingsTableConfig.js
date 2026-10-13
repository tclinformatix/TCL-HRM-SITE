import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { getMonthName } from '../utils/companySalaryAppraisalSettingsApi';

export const useCompanySalaryAppraisalSettingsTableConfig = ({
    can = {},
    onView,
    onHistory,
} = {}) => {
    // 1. Column Definitions
    const columns = useMemo(
        () => [
            {
                key: 'company_name',
                label: 'Company',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => (
                    <span className="fw-semibold text-dark fs-13">
                        {value || row?.company_name || '—'}
                    </span>
                ),
            },
            {
                key: 'policy',
                label: 'Appraisal Policy',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => {
                    const policyVal = value ?? row?.policy;
                    const parsed = parseFloat(policyVal);
                    const formatted = !isNaN(parsed) ? `${parsed.toFixed(2)}%` : `${policyVal || '0.00'}%`;
                    return (
                        <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-1 fs-12 fw-semibold">
                            {formatted}
                        </span>
                    );
                },
            },
            {
                key: 'schedule',
                label: 'Effective Schedule',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (_, row) => {
                    const monthName = getMonthName(row?.month);
                    const day = row?.date;
                    return (
                        <span className="fw-medium text-dark fs-13">
                            {monthName} {day ? `• Day ${day}` : ''}
                        </span>
                    );
                },
            },
            {
                key: 'skip_employees_count',
                label: 'Exempt Employees',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => {
                    const count = value ?? row?.skip_employees_count ?? 0;
                    const isExempt = count > 0;
                    return (
                        <Badge
                            bg={isExempt ? 'warning-subtle' : 'secondary-subtle'}
                            className={`px-2 py-1 fs-12 fw-medium ${
                                isExempt
                                    ? 'text-warning border border-warning-subtle'
                                    : 'text-muted'
                            }`}
                        >
                            {count} {count === 1 ? 'employee' : 'employees'}
                        </Badge>
                    );
                },
            },
        ],
        []
    );

    const actions = useMemo(
        () => [
            {
                key: 'view',
                onClick: (row) => onView?.(row),
            },
            {
                key: 'history',
                onClick: (row) => onHistory?.(row),
            },
        ],
        [onView, onHistory]
    );

    return { columns, actions };
};

export default useCompanySalaryAppraisalSettingsTableConfig;
