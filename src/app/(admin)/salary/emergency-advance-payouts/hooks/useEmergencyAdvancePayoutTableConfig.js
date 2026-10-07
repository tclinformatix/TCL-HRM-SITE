import { useMemo } from 'react';
import { OverlayTrigger, Tooltip } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';

export const useEmergencyAdvancePayoutTableConfig = ({ onView, onEdit, onDelete, onHistory }) => {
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
                key: 'pay_period_name',
                label: 'Pay Period',
                render: (val, row) => (
                    <div>
                        <div className="fw-medium text-dark d-flex align-items-center gap-1">
                            {val || '—'}
                            {row.has_sync_issue && (
                                <OverlayTrigger
                                    placement="top"
                                    overlay={
                                        <Tooltip>
                                            Payroll for this period was calculated before this record. It is not
                                            included until the employee is recalculated.
                                        </Tooltip>
                                    }
                                >
                                    <span className="text-warning">
                                        <IconifyIcon icon="solar:danger-triangle-bold" />
                                    </span>
                                </OverlayTrigger>
                            )}
                        </div>
                        <small className="text-muted">{row.payroll_run_name || 'No payroll run yet'}</small>
                    </div>
                ),
            },
            {
                key: 'kind',
                label: 'Type',
                render: (val, row) => (
                    <span className={`badge ${val === 'EARLY_PAYOUT' ? 'bg-success-subtle text-success' : 'bg-primary-subtle text-primary'}`}>
                        {row.kind_display}
                    </span>
                ),
            },
            {
                key: 'amount',
                label: 'Amount',
                align: 'end',
                render: (val, row) => (
                    <div>
                        <span className="fw-bold text-primary font-monospace">{formatCurrency(val)}</span>
                        <div><small className="text-muted">{row.amount_source_display}</small></div>
                    </div>
                ),
            },
            {
                key: 'status',
                label: 'Status',
                align: 'center',
                render: (val, row) => <StatusBadge value={val} status_display={row.status_display} />,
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
            { key: 'view', onClick: onView },
            { key: 'edit', onClick: onEdit, visibleWhen: (row) => Boolean(row.can_edit) },
            { key: 'history', onClick: onHistory },
            { key: 'delete', onClick: onDelete, visibleWhen: (row) => Boolean(row.can_delete) },
        ],
        [onView, onEdit, onDelete, onHistory]
    );

    return { columns, actions };
};

export default useEmergencyAdvancePayoutTableConfig;
