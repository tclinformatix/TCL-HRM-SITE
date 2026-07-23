import { useMemo } from 'react';
import { ProgressBar } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';

export const useSalaryAdvanceTableConfig = ({
    onView,
    onEdit,
    onDelete,
    onMarkAsPaid,
    onDownloadPdf,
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
                            {formatCurrency(row.installment_amount)} per installment
                        </small>
                    </div>
                ),
            },
            {
                key: 'recovery_installments',
                label: 'Installments',
                align: 'center',
                render: (val) => val || '0',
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
                key: 'edit',
                onClick: onEdit,
                visibleWhen: (row) => row.status === 'PENDING',
            },
            {
                key: 'markPaid',
                label: 'Mark as Paid',
                icon: 'solar:card-broken',
                variant: 'soft-primary',
                title: 'Mark as Paid',
                onClick: onMarkAsPaid,
                visibleWhen: (row) => row.status === 'APPROVED',
            },
            {
                key: 'delete',
                onClick: onDelete,
                visibleWhen: (row) => row.status === 'PENDING',
            },
            {
                key: 'downloadPdf',
                label: 'Export Employee Report',
                icon: 'solar:download-minimalistic-broken',
                variant: 'soft-info',
                title: 'Export Employee Report',
                onClick: onDownloadPdf,
            },
            {
                key: 'history',
                onClick: onHistory,
            },
        ],
        [onView, onEdit, onDelete, onMarkAsPaid, onDownloadPdf, onHistory]
    );

    return {
        columns,
        actions,
    };
};
