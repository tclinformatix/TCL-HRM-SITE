import { useMemo } from 'react';
import { ProgressBar } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';
import { isSinglePeriod, recoveryPlanLabel } from '@/components/payroll/advance/recoveryPlan';

export const useSalaryAdvanceTableConfig = ({
    onView,
    onDelete,
    onHistory,
}) => {
    const columns = useMemo(
        () => [
            {
                key: 'employee_name',
                label: 'Employee',
                underlineOnHover: true,
                render: (val, row) => (
                    <div>
                        <div className="fw-medium text-dark">{row.employee_name}</div>
                        <small className="text-muted">ID: {row.employee_id}</small>
                    </div>
                ),
            },
            {
                key: 'advance_amount',
                label: 'Advance Amount',
                align: 'end',
                render: (val) => (
                    <span className="fw-bold text-primary font-monospace">
                        {formatCurrency(val)}
                    </span>
                ),
            },
            {
                key: 'advance_date',
                label: 'Advance Date',
                render: (val) => formatDate(val, '—'),
            },
            {
                key: 'recovery_period_name',
                label: 'Recovery Period',
                render: (val, row) => (
                    <div>
                        <div className="fw-medium text-dark">{row.recovery_period_name}</div>
                        <small className="text-muted">
                            {isSinglePeriod(row)
                                ? 'Repaid in full from this salary'
                                : `${formatCurrency(row.installment_amount)} per installment`}
                        </small>
                    </div>
                ),
            },
            {
                key: 'recovery_installments',
                label: 'Recovery',
                align: 'center',
                render: (val, row) => recoveryPlanLabel(row),
            },
            {
                key: 'recovery_status',
                label: 'Recovery Status',
                width: 200,
                render: (val, row) => {
                    const progress = ((row.total_recovered / row.advance_amount) * 100) || 0;
                    return (
                        <div style={{ minWidth: 150 }}>
                            <div className="fs-12">Recovered: {formatCurrency(row.total_recovered)}</div>
                            <div className="text-warning fs-12">Remaining: {formatCurrency(row.remaining_balance)}</div>
                            <div className="mt-1">
                                <ProgressBar
                                    now={progress}
                                    style={{ height: '6px' }}
                                />
                            </div>
                        </div>
                    );
                },
            },
            {
                key: 'status',
                label: 'Status',
                render: (val, row) => (
                    <div className="d-flex flex-column align-items-start gap-1">
                        <StatusBadge value={val} />
                        {row?.conversion?.available && (
                            <span
                                className="badge bg-info-subtle text-info border border-info-subtle fw-normal fs-11"
                                title="Its period's payroll is approved: open it to pay it as part of the salary.">
                                Convert to salary
                            </span>
                        )}
                    </div>
                ),
            },
        ],
        []
    );

    const actions = useMemo(
        () => [
            {
                key: 'view',
                onClick: onView,
            },
            {
                key: 'delete',
                onClick: onDelete,
                visibleWhen: row => row?.can_delete ?? false,
            },
            {
                key: 'history',
                onClick: onHistory,
            },
        ],
        [onView, onDelete, onHistory]
    );

    return {
        columns,
        actions,
    };
};
