import { useMemo } from 'react';
import { ProgressBar } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';
import { isSinglePeriod, recoveryPlanLabel } from '@/components/payroll/advance/recoveryPlan';

export const useEmployeeSalaryAdvanceRequestTableConfig = ({
    onView,
    onDelete,
}) => {
    const columns = useMemo(
        () => [
            {
                key: 'advance_amount',
                label: 'Advance Amount',
                align: 'end',
                underlineOnHover: true,
                onClick: onView,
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
                        <div className="fw-medium text-body-emphasis">{row.recovery_period_name || '—'}</div>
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
                    const progress = ((parseFloat(row.total_recovered || 0) / parseFloat(row.advance_amount || 1)) * 100) || 0;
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
                key: 'reason',
                label: 'Reason',
                render: (val) => (
                    <span className="text-wrap d-inline-block text-truncate" style={{ maxWidth: '200px' }} title={val}>
                        {val || '—'}
                    </span>
                ),
            },

            {
                key: 'status',
                label: 'Status',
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
                visibleWhen: (row) => row.can_delete,
            },
        ],
        [onView, onDelete]
    );

    return {
        columns,
        actions,
    };
};
