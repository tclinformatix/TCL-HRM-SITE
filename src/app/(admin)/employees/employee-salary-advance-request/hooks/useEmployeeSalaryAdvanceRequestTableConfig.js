import { useMemo } from 'react';
import { ProgressBar } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';

export const useEmployeeSalaryAdvanceRequestTableConfig = ({
    onView,
    onEdit,
    onDelete,
}) => {
    const columns = useMemo(
        () => [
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
                        <div className="fw-medium text-dark">{row.recovery_period_name || '—'}</div>
                        <small className="text-muted">
                            {formatCurrency(row.installment_amount)} per installment
                        </small>
                    </div>
                ),
            },
            {
                key: 'recovery_installments',
                label: 'Installments',
                align: 'center',
                render: (val) => val ? `${val} month${val > 1 ? 's' : ''}` : '0',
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
                key: 'status',
                label: 'Status',
                render: (val) => (
                    <StatusBadge value={val} />
                ),
            },
            {
                key: 'approvals',
                label: 'Approval Progress',
                width: 180,
                render: (val, row) => {
                    const approvals = row.approvals || [];
                    if (approvals.length === 0) {
                        return <small className="text-muted">No approval layers</small>;
                    }
                    const approvedCount = approvals.filter(a => a.layer_status === 'Approved').length;
                    const percent = (approvedCount / approvals.length) * 100;
                    return (
                        <div style={{ minWidth: 120 }}>
                            <small className="text-muted d-block mb-1">
                                {approvedCount} / {approvals.length} Approved
                            </small>
                            <ProgressBar
                                now={percent}
                                style={{ height: '6px' }}
                                variant="info"
                            />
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
                key: 'edit',
                onClick: onEdit,
                visibleWhen: (row) => row.status === 'PENDING',
            },
            {
                key: 'delete',
                onClick: onDelete,
                visibleWhen: (row) => row.status === 'PENDING',
            },
        ],
        [onView, onEdit, onDelete]
    );

    return {
        columns,
        actions,
    };
};
