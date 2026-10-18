import { useMemo } from 'react';
import { AppBadge } from '@/core';
import { getMonthName } from '../utils/companySalaryAppraisalSettingsApi';
import { COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG } from '../config/module.config';

export const useCompanySalaryAppraisalSettingsTableConfig = () => {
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
                        <AppBadge variant="primary" size="sm">
                            {formatted}
                        </AppBadge>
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
                        <AppBadge
                            variant={isExempt ? 'warning' : 'secondary'}
                            size="sm"
                        >
                            {count} {count === 1 ? 'employee' : 'employees'}
                        </AppBadge>
                    );
                },
            },
        ],
        []
    );

    const actions = COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG.listActions;

    return { columns, actions };
};

export default useCompanySalaryAppraisalSettingsTableConfig;
