import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const getCategoryBadgeClass = (category) => {
    switch (category) {
        case 'STATUTORY':
            return 'bg-primary-subtle text-primary border border-primary-subtle';
        case 'TAX':
            return 'bg-warning-subtle text-warning border border-warning-subtle';
        case 'INSURANCE':
            return 'bg-info-subtle text-info border border-info-subtle';
        case 'LOAN':
            return 'bg-danger-subtle text-danger border border-danger-subtle';
        case 'ADVANCE':
            return 'bg-secondary-subtle text-dark border';
        case 'VOLUNTARY':
            return 'bg-success-subtle text-success border border-success-subtle';
        default:
            return 'bg-light text-muted border';
    }
};

export const useSalaryDeductionTableConfig = ({
    can = {},
    onView,
    onHistory,
} = {}) => {
    const columns = useMemo(
        () => [
            {
                key: 'deduction_code',
                label: 'Code',
                align: 'center',
                copyable: true,
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => {
                    const code = value || row?.deduction_code;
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
                key: 'deduction_name',
                label: 'Deduction Name',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => (
                    <span className="fw-semibold text-dark fs-13">
                        {value || row?.deduction_name || '—'}
                    </span>
                ),
            },
            {
                key: 'category',
                label: 'Category',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => {
                    const cat = value || row?.category;
                    const display = row?.category_display || cat || '—';
                    return (
                        <span
                            className={`badge ${getCategoryBadgeClass(
                                cat
                            )} px-2 py-1 fs-12 fw-medium`}
                        >
                            {display}
                        </span>
                    );
                },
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
                            ? 'Percentage of Gross Salary'
                            : 'Fixed Amount');
                    const isPercentage = type === 'PERCENTAGE';
                    return (
                        <span
                            className={`badge ${
                                isPercentage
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
                key: 'max_deduction_amount',
                label: 'Max Amount',
                align: 'end',
                headerClassName: 'text-end',
                className: 'text-end',
                render: (value, row) => {
                    const amt = value !== undefined && value !== null ? value : row?.max_deduction_amount;
                    if (amt === undefined || amt === null || amt === '') return '—';
                    const num = Number(amt);
                    const formatted = !isNaN(num)
                        ? num.toLocaleString('en-BD', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                          })
                        : amt;
                    return (
                        <span className="text-muted fs-13 font-monospace">
                            ৳{formatted}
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
                            className={`badge ${
                                isMandatory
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

export default useSalaryDeductionTableConfig;
