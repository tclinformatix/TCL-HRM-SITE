import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';

export const useBonusTypesTableConfig = ({
    can = {},
    onView,
    onHistory,
}) => {
    const columns = useMemo(
        () => [
            {
                key: 'bonus_name',
                label: 'Bonus Name & Code',
                render: (value, row) => {
                    const record = row || {};
                    const name = value || record.bonus_name || '—';
                    const code = record.bonus_code || '';
                    return (
                        <div className="d-flex flex-column py-1">
                            <span className="fw-semibold text-primary">{name}</span>
                            {code ? (
                                <span className="font-monospace text-muted fs-11 mt-1">
                                    {code}
                                </span>
                            ) : null}
                        </div>
                    );
                },
            },
            {
                key: 'calculation_type',
                label: 'Calculation Type',
                render: (value, row) => {
                    const record = row || {};
                    const type = value || record.calculation_type;
                    const display = record.calculation_type_display || (
                        type === 'FIXED' ? 'Fixed Amount' :
                        type === 'PERCENTAGE' ? 'Percentage of Salary' :
                        type === 'PERFORMANCE' ? 'Performance Based' :
                        type || '—'
                    );

                    let badgeClass = 'bg-primary-subtle text-primary border-primary-subtle';
                    let iconName = 'solar:calculator-minimalistic-broken';

                    if (type === 'FIXED') {
                        badgeClass = 'bg-info-subtle text-info border-info-subtle';
                        iconName = 'solar:tag-price-broken';
                    } else if (type === 'PERCENTAGE') {
                        badgeClass = 'bg-primary-subtle text-primary border-primary-subtle';
                        iconName = 'solar:pie-chart-2-broken';
                    } else if (type === 'PERFORMANCE') {
                        badgeClass = 'bg-warning-subtle text-warning border-warning-subtle';
                        iconName = 'solar:chart-square-broken';
                    }

                    return (
                        <span className={`badge border fs-12 px-2 py-1 d-inline-flex align-items-center gap-1 ${badgeClass}`}>
                            <IconifyIcon icon={iconName} className="fs-13" />
                            {display}
                        </span>
                    );
                },
            },
            {
                key: 'value_display',
                label: 'Amount / Rate',
                render: (_val, row) => {
                    const record = row || {};
                    const type = record.calculation_type;

                    if (type === 'FIXED') {
                        const amount = record.default_amount;
                        return (
                            <span className="fw-semibold text-dark font-monospace fs-13">
                                {record.amount_display ? `৳${record.amount_display}` : formatCurrency(amount)}
                            </span>
                        );
                    }

                    if (type === 'PERCENTAGE') {
                        const pct = record.percentage;
                        if (pct !== null && pct !== undefined && pct !== '') {
                            return (
                                <span className="badge bg-purple-subtle text-purple border border-purple-subtle font-monospace fs-12 px-2 py-1">
                                    {pct}% of salary
                                </span>
                            );
                        }
                        return <span className="text-muted">—</span>;
                    }

                    if (type === 'PERFORMANCE') {
                        if (record.default_amount) {
                            return (
                                <span className="fw-semibold text-dark font-monospace fs-13">
                                    {record.amount_display ? `৳${record.amount_display}` : formatCurrency(record.default_amount)}
                                </span>
                            );
                        }
                        if (record.percentage) {
                            return (
                                <span className="badge bg-purple-subtle text-purple border border-purple-subtle font-monospace fs-12 px-2 py-1">
                                    {record.percentage}%
                                </span>
                            );
                        }
                        return <span className="text-muted fst-italic fs-12">Performance Based</span>;
                    }

                    return <span className="text-muted">—</span>;
                },
            },
            {
                key: 'is_taxable',
                label: 'Tax Treatment',
                render: (value, row) => {
                    const record = row || {};
                    const isTaxable = value !== undefined ? value : record.is_taxable;
                    return isTaxable ? (
                        <span className="badge bg-warning-subtle text-warning border border-warning-subtle fs-12 px-2 py-1 d-inline-flex align-items-center gap-1">
                            <IconifyIcon icon="solar:shield-warning-broken" />
                            Taxable
                        </span>
                    ) : (
                        <span className="badge bg-light text-secondary border fs-12 px-2 py-1">
                            Non-Taxable
                        </span>
                    );
                },
            },
            {
                key: 'is_recurring',
                label: 'Recurrence',
                render: (value, row) => {
                    const record = row || {};
                    const isRecurring = value !== undefined ? value : record.is_recurring;
                    return isRecurring ? (
                        <span className="badge bg-success-subtle text-success border border-success-subtle fs-12 px-2 py-1 d-inline-flex align-items-center gap-1">
                            <IconifyIcon icon="solar:restart-broken" />
                            Recurring
                        </span>
                    ) : (
                        <span className="badge bg-light text-muted border fs-12 px-2 py-1">
                            One-Time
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
                    return <StatusBadge status={isActive ? 'ACTIVE' : 'INACTIVE'} />;
                },
            },
        ],
        []
    );

    // Row Actions: View Details and Record History
    // (Edit and Delete are intentionally excluded from the List Page per specifications,
    // they are auto-rendered on the Details Page using DetailsPageHeader / DetailsActionsRenderer)
    const actions = useMemo(
        () => [
            {
                key: 'view',
                label: 'View Details',
                icon: 'solar:eye-broken',
                onClick: (row) => onView?.(row),
            },
            {
                key: 'history',
                label: 'Audit History',
                icon: 'solar:history-broken',
                hidden: can && !can.auditView,
                onClick: (row) => onHistory?.(row),
            },
        ],
        [can, onView, onHistory]
    );

    return { columns, actions };
};

export default useBonusTypesTableConfig;
