import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

export const useSalaryAllowanceTableConfig = ({
    can = {},
    onView,
    onHistory,
} = {}) => {
    // 1. Column Definitions: { key, label, render, headerClassName, className, align, underlineOnHover }
    const columns = useMemo(
        () => [
            {
                key: 'allowance_code',
                label: 'Code',
                // align: 'center',
                copyable: true,
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => {
                    const code = value || row?.allowance_code;
                    return code ? (
                        <span className="badge bg-light text-dark border font-monospace fs-12 px-2 py-1">
                            {code}
                        </span>
                    ) : (
                        <span className="text-muted fs-12 font-monospace">—</span>
                    );
                },
            },
            {
                key: 'allowance_name',
                label: 'Allowance Name',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => (
                    <span className="fw-semibold text-dark fs-13">
                        {value || row?.allowance_name || '—'}
                    </span>
                ),
            },

            {
                key: 'calculation_type',
                label: 'Calculation Type',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => {
                    const type = value || row?.calculation_type;
                    const display =
                        row?.calculation_type_display ||
                        (type === 'PERCENTAGE'
                            ? 'Percentage of Base Salary'
                            : 'Fixed Amount');
                    const isPercentage = type === 'PERCENTAGE';
                    return (
                        <span
                            className={`badge ${isPercentage
                                ? 'bg-primary-subtle text-primary border border-primary-subtle'
                                : 'bg-info-subtle text-info border border-info-subtle'
                                } px-2 py-1 fs-12 fw-medium`}
                        >
                            <IconifyIcon
                                icon={
                                    isPercentage
                                        ? 'solar:pie-chart-2-broken'
                                        : 'solar:banknote-2-broken'
                                }
                                className="me-1 fs-13 align-middle"
                            />
                            {display}
                        </span>
                    );
                },
            },
            {
                key: 'default_amount',
                label: 'Default Amount',
                align: 'end',
                headerClassName: 'text-end',
                className: 'text-end',
                render: (value, row) => {
                    const amt = value !== undefined && value !== null ? value : row?.default_amount;
                    if (amt === undefined || amt === null || amt === '') return '—';
                    const isPercentage = row?.calculation_type === 'PERCENTAGE';
                    if (isPercentage) {
                        return (
                            <span className="fw-semibold text-dark fs-13 font-monospace">
                                {amt}%
                            </span>
                        );
                    }
                    const num = Number(amt);
                    const formatted = !isNaN(num)
                        ? num.toLocaleString('en-BD', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                        })
                        : amt;
                    return (
                        <span className="fw-semibold text-dark fs-13 font-monospace">
                            ৳{formatted}
                        </span>
                    );
                },
            },
            {
                key: 'is_taxable',
                label: 'Taxable',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => {
                    const isTaxable =
                        value !== undefined ? Boolean(value) : Boolean(row?.is_taxable);
                    return (
                        <span
                            className={`badge ${isTaxable
                                ? 'bg-warning-subtle text-warning border border-warning-subtle'
                                : 'bg-secondary-subtle text-secondary border border-secondary-subtle'
                                } px-2 py-1 fs-12 fw-medium`}
                        >
                            {isTaxable ? 'Taxable' : 'Non-Taxable'}
                        </span>
                    );
                },
            },
            {
                key: 'is_mandatory',
                label: 'Mandatory',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => {
                    const isMandatory =
                        value !== undefined ? Boolean(value) : Boolean(row?.is_mandatory);
                    return (
                        <span
                            className={`badge ${isMandatory
                                ? 'bg-danger-subtle text-danger border border-danger-subtle'
                                : 'bg-light text-muted border'
                                } px-2 py-1 fs-12 fw-medium`}
                        >
                            {isMandatory ? 'Mandatory' : 'Optional'}
                        </span>
                    );
                },
            },
            {
                key: 'is_active',
                label: 'Status',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => {
                    const active =
                        value !== undefined ? Boolean(value) : Boolean(row?.is_active);
                    return <StatusBadge value={active ? 'ACTIVE' : 'INACTIVE'} />;
                },
            },
        ],
        []
    );

    // 2. Action Items: { key, label, icon, variant, visible, onClick }
    // Per user instructions and enterprise details page pattern, Edit and Delete
    // are strictly delegated to the Details Page renderer.
    const actions = useMemo(
        () => [
            {
                key: 'view',
                label: 'View Details',
                icon: 'solar:eye-broken',
                variant: 'soft-info',
                visible: can?.view !== false,
                onClick: (row) => onView?.(row),
            },
            {
                key: 'history',
                label: 'Record Audit History',
                icon: 'solar:history-broken',
                variant: 'soft-secondary',
                visible: can?.auditView !== false || can?.auditViewModel !== false,
                onClick: (row) => onHistory?.(row),
            },
        ],
        [can, onView, onHistory]
    );

    return { columns, actions };
};

export default useSalaryAllowanceTableConfig;
