import { useMemo } from 'react';
import { ProgressBar } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';

export const useEmployeeLoanTableConfig = ({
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
                        <div className="fw-medium text-dark">
                            {row.employee_details?.employee_full_name || '—'}
                        </div>
                        <small className="text-muted">
                            ID: {row.employee_details?.employee_id || '—'}
                        </small>
                    </div>
                ),
            },
            {
                key: 'loan_type_name',
                label: 'Loan Type',
                render: (val, row) => (
                    <div>
                        <div className="fw-medium text-dark">{row.loan_type_name || '—'}</div>
                        <small className="text-muted">
                            Interest: {row.interest_rate !== undefined ? `${row.interest_rate}%` : '0%'}
                        </small>
                    </div>
                ),
            },
            {
                key: 'loan_amount',
                label: 'Loan Amount',
                align: 'end',
                render: (val) => (
                    <span className="fw-bold text-primary font-monospace">
                        {formatCurrency(val)}
                    </span>
                ),
            },
            {
                key: 'loan_date',
                label: 'Loan Date',
                render: (val) => formatDate(val, '—'),
            },
            {
                key: 'repayment_info',
                label: 'Repayment Info',
                render: (val, row) => (
                    <div>
                        <div className="fw-medium text-dark">
                            {row.total_installments || '0'} Installments
                        </div>
                        <small className="text-muted">
                            {formatCurrency(row.installment_amount)} / month
                        </small>
                    </div>
                ),
            },
            {
                key: 'repayment_status',
                label: 'Repayment Progress',
                width: 200,
                render: (val, row) => {
                    const paid = parseFloat(row.total_paid) || 0;
                    const amount = parseFloat(row.loan_amount) || 1;
                    const progress = (paid / amount) * 100 || 0;
                    return (
                        <div style={{ minWidth: 150 }}>
                            <div className="fs-12">Paid: {formatCurrency(row.total_paid)}</div>
                            <div className="text-warning fs-12">Remaining: {formatCurrency(row.remaining_balance)}</div>
                            <div className="mt-1">
                                <ProgressBar
                                    now={progress}
                                    style={{ height: '6px' }}
                                    variant={progress === 100 ? 'success' : 'primary'}
                                    animated={progress > 0 && progress < 100}
                                />
                            </div>
                        </div>
                    );
                },
            },
            {
                key: 'status',
                label: 'Status',
                render: (val) => (
                    <StatusBadge value={val} />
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
                visibleWhen: (row) => row.can_delete || row.status === 'PENDING',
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
