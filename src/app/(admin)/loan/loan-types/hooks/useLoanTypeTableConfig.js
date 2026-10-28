import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatMaxLimit } from '../utils/loanTypeConstants';

export const useLoanTypeTableConfig = ({
    can = {},
    onView,
    onHistory,
} = {}) => {
    // 1. Column Definitions: { key, label, render, headerClassName, className, align, underlineOnHover }
    const columns = useMemo(
        () => [
            {
                key: 'loan_code',
                label: 'Code',
                copyable: true,
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value) =>
                    value ? (
                        <span className="badge bg-light text-dark border font-monospace fs-12 px-2 py-1">
                            {value}
                        </span>
                    ) : (
                        <span className="text-muted fs-12 font-monospace">—</span>
                    ),
            },
            {
                key: 'loan_name',
                label: 'Loan Name',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value) => <span className="fw-semibold text-dark fs-13">{value || '—'}</span>,
            },
            {
                key: 'max_loan_amount',
                label: 'Max Limit',
                align: 'end',
                headerClassName: 'text-end',
                className: 'text-end',
                render: (_, row) => {
                    const isPercentage = row?.max_loan_calculation_type === 'PERCENTAGE';
                    return (
                        <span className="fw-semibold text-dark fs-13 font-monospace">
                            <IconifyIcon
                                icon={isPercentage ? 'solar:pie-chart-2-broken' : 'solar:banknote-2-broken'}
                                className="me-1 fs-13 align-middle text-muted"
                            />
                            {formatMaxLimit(row)}
                        </span>
                    );
                },
            },
            {
                key: 'interest_rate',
                label: 'Interest',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => (
                    <div className="d-flex flex-column">
                        <span className="fw-semibold text-dark fs-13">
                            {value != null ? `${Number(value)}% / year` : '—'}
                        </span>
                        <span className="text-muted fs-11">{row?.interest_method_display || row?.interest_method}</span>
                    </div>
                ),
            },
            {
                key: 'max_repayment_period_months',
                label: 'Max Period',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value) => <span className="fs-13">{value ? `${value} months` : '—'}</span>,
            },
            {
                key: 'repayment_type',
                label: 'Repayment',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => (
                    <span className="badge bg-info-subtle text-info border border-info-subtle px-2 py-1 fs-12 fw-medium">
                        {row?.repayment_type_display || value || '—'}
                    </span>
                ),
            },
            {
                key: 'allow_multiple',
                label: 'Multiple',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value) => (
                    <span
                        className={`badge ${value
                            ? 'bg-primary-subtle text-primary border border-primary-subtle'
                            : 'bg-light text-muted border'
                            } px-2 py-1 fs-12 fw-medium`}
                    >
                        {value ? 'Allowed' : 'Single'}
                    </span>
                ),
            },
            {
                key: 'is_active',
                label: 'Status',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value) => <StatusBadge value={value ? 'ACTIVE' : 'INACTIVE'} />,
            },
        ],
        []
    );

    // 2. Action Items: { key, label, icon, variant, visible, onClick }
    // Edit and Delete are handled on the Details Page.
    const actions = useMemo(
        () => [
            {
                key: 'view',
                label: 'View Details',
                icon: 'solar:eye-broken',
                variant: 'soft-info',
                visible: Boolean(can?.view),
                onClick: (row) => onView?.(row),
            },
            {
                key: 'history',
                label: 'Record Audit History',
                icon: 'solar:history-broken',
                variant: 'soft-secondary',
                visible: Boolean(can?.auditView),
                onClick: (row) => onHistory?.(row),
            },
        ],
        [can, onView, onHistory]
    );

    return { columns, actions };
};

export default useLoanTypeTableConfig;
