import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';

export const usePayrollRunTableConfig = ({
    onView,
    onDelete,
    onHistory,
}) => {
    const columns = useMemo(
        () => [
            {
                key: 'run_name',
                label: 'Run Name',
                underlineOnHover: true,
                render: (val, row) => (
                    <div>
                        <div className="fw-medium text-dark">{row.run_name || '—'}</div>
                        <small className="text-muted">ID: {row.id}</small>
                    </div>
                ),
            },
            {
                key: 'pay_period_name',
                label: 'Pay Period',
                render: (val) => val || '—',
            },
            {
                key: 'location_names',
                label: 'Locations',
                render: (val, row) => {
                    const locationNames = row.location_names || row.locations?.map(l => l.name || l.location_name).filter(Boolean).join(', ') || '—';
                    const locationCount = row.location_count || row.locations?.length || 0;
                    return (
                        <div>
                            <div className="text-dark">{locationNames}</div>
                            {locationCount > 0 && (
                                <small className="text-muted">({locationCount} location{locationCount > 1 ? 's' : ''})</small>
                            )}
                        </div>
                    );
                },
            },
            {
                key: 'total_employees',
                label: 'Total Employees',
                align: 'center',
                render: (val) => val ?? '0',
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
        ],
        [onView, onDelete, onHistory]
    );

    return {
        columns,
        actions,
    };
};
