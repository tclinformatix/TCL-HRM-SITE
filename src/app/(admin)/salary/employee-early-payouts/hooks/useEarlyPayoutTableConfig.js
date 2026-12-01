import { useMemo } from 'react';
import { EarlyPayoutStatusBadge } from '@/components/payroll/EarlyPayoutAutoClosedNotice';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';

export const useEarlyPayoutTableConfig = ({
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
                        <div className="fw-medium text-dark">{row.employee_name || '—'}</div>
                        <small className="text-muted font-monospace">{row.employee_id}</small>
                    </div>
                ),
            },
            {
                key: 'payroll_run_name',
                label: 'Payroll Run / Pay Period',
                render: (val, row) => (
                    <div>
                        <div className="fw-medium text-dark">{row.payroll_run_name || `Run #${row.payroll_run}`}</div>
                        <small className="text-muted">{row.pay_period_name || '—'}</small>
                    </div>
                ),
            },
            {
                key: 'amount',
                label: 'Payout Amount',
                align: 'end',
                render: (val) => (
                    <span className="fw-bold text-primary font-monospace">
                        {formatCurrency(val)}
                    </span>
                ),
            },
            {
                key: 'reason',
                label: 'Reason',
                render: (val) => (
                    <span className="text-muted fs-13 text-truncate d-inline-block" style={{ maxWidth: '220px' }} title={val}>
                        {val || '—'}
                    </span>
                ),
            },
            {
                key: 'status',
                label: 'Status',
                align: 'center',
                render: (val, row) => <EarlyPayoutStatusBadge record={row} value={val} />,
            },
            {
                key: 'created_at',
                label: 'Requested At',
                render: (val) => formatDate(val, '—'),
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
                key: 'history',
                onClick: onHistory,
            },
            {
                key: 'delete',
                onClick: onDelete,
                visibleWhen: (row) => Boolean(row.can_delete),
            },
        ],
        [onView, onDelete, onHistory]
    );

    return { columns, actions };
};

export default useEarlyPayoutTableConfig;
