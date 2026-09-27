import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import CountBadge from '@/components/ui/CountBadge';
import DisbursementProgress from '@/components/payroll/DisbursementProgress';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';

export const usePayrollRunTableConfig = ({
    onView,
    onDelete,
    onHistory,
    // Opens the Payroll Disbursement page on an approved run. Omitted when the user may
    // not pay, so the row action does not appear at all.
    onDisburse = null,
}) => {
    const columns = useMemo(
        () => [
            {
                key: 'run_name',
                label: 'Run Name',
                underlineOnHover: true,
                render: (val, row) => (
                    // Run names can run to a sentence; let them wrap rather than push the
                    // status and progress columns off the card.
                    <div style={{ maxWidth: 320, whiteSpace: 'normal' }}>
                        <div className="fw-semibold text-dark">{row.run_name || '—'}</div>
                        <small className="text-muted">
                            {row.pay_period_name || '—'} · #{row.id}
                        </small>
                    </div>
                ),
            },
            {
                key: 'location_names',
                label: 'Locations',
                render: (val, row) => {
                    const locationNames = row.location_names || row.locations?.map(l => l.name || l.location_name).filter(Boolean).join(', ') || '—';
                    const locationCount = row.location_count || row.locations?.length || 0;
                    return (
                        <div className="d-flex align-items-center gap-2">
                            <span className="text-dark text-truncate" style={{ maxWidth: 200 }} title={locationNames}>
                                {locationNames}
                            </span>
                            {locationCount > 1 && <CountBadge count={locationCount} variant="info" />}
                        </div>
                    );
                },
            },
            {
                key: 'total_employees',
                label: 'Employees',
                align: 'center',
                render: (val) => <CountBadge count={val ?? 0} variant="secondary" />,
            },
            {
                key: 'total_net_pay',
                label: 'Total Net Pay',
                align: 'end',
                render: (val) => (
                    <span className="fw-bold text-primary font-monospace">
                        {formatCurrency(val)}
                    </span>
                ),
            },
            {
                // How far the money has gone out — only once a run is approved.
                key: 'disbursement',
                label: 'Disbursement',
                render: (val) => (val ? (
                    <DisbursementProgress
                        compact
                        netTotal={val.net_total}
                        paidTotal={val.paid_total}
                        heldAmount={val.held_amount}
                        partialCount={val.partial_count}
                        heldCount={val.held_count}
                    />
                ) : <span className="text-muted fs-12">—</span>),
            },
            {
                key: 'status',
                label: 'Status',
                render: (val, row) => (
                    <StatusBadge value={val} status_display={row.status_display} />
                ),
            },
            {
                key: 'created_at',
                label: 'Created At',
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
                key: 'delete',
                onClick: onDelete,
                visibleWhen: (row) => row.can_delete,
            },
            {
                key: 'history',
                onClick: onHistory,
            },
            ...(onDisburse ? [{
                key: 'disburse',
                label: 'Disburse',
                icon: 'solar:card-send-broken',
                onClick: onDisburse,
                visibleWhen: (row) => String(row.status || '').toUpperCase() === 'APPROVED',
            }] : []),
        ],
        [onView, onDelete, onHistory, onDisburse]
    );

    return {
        columns,
        actions,
    };
};
