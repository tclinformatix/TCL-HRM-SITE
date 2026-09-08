'use client';

import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDate from '@/utils/formatDate';

export const useMyEarlyPayoutTableConfig = ({ onView, onDelete, onHistory }) => {
    const columns = useMemo(
        () => [
            {
                key: 'pay_period_name',
                label: 'Pay Period',
                sortable: true,
                render: (val, row) => (
                    <span
                        className="fw-semibold text-primary cursor-pointer"
                        role="button"
                        tabIndex={0}
                        onClick={() => onView && onView(row)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                onView && onView(row);
                            }
                        }}
                    >
                        {val || row?.pay_period_name || '—'}
                    </span>
                ),
            },
            {
                key: 'payroll_run_name',
                label: 'Payroll Run',
                sortable: true,
                render: (val, row) => val || (row?.payroll_run ? `Run #${row.payroll_run}` : '—'),
            },
            {
                key: 'amount',
                label: 'Payout Amount',
                sortable: true,
                render: (val) => (
                    <span className="font-monospace fw-semibold text-dark">
                        {formatCurrency(val)}
                    </span>
                ),
            },
            {
                key: 'reason',
                label: 'Reason',
                render: (val) => (
                    <span className="text-muted text-truncate d-inline-block" style={{ maxWidth: 220 }} title={val}>
                        {val || '—'}
                    </span>
                ),
            },
            {
                key: 'created_at',
                label: 'Requested Date',
                sortable: true,
                render: (val) => formatDate(val, '—'),
            },
            {
                key: 'status',
                label: 'Status',
                sortable: true,
                render: (val, row) => (
                    <StatusBadge value={val || row?.status} status_display={row?.status_display} />
                ),
            },
        ],
        [onView]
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

export default useMyEarlyPayoutTableConfig;
