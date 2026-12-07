import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';
import NextActionChip from '../components/NextActionChip';
import { NEXT_ACTION_SHORTCUTS, ROUTE_META, STATUS_VARIANT, runStatusLabel } from '../utils/emergencyMeta';

export const useEmergencyAdvancePayoutTableConfig = ({ onView, onEdit, onDelete, onHistory, onNextStep }) => {
    const columns = useMemo(
        () => [
            {
                key: 'employee_name',
                label: 'Employee',
                underlineOnHover: true,
                render: (val, row) => (
                    <div>
                        <div className="fw-medium text-dark">{row.employee_name || '—'}</div>
                        <small className="text-muted font-monospace">{row.employee_id} · #{row.id}</small>
                    </div>
                ),
            },
            {
                key: 'pay_period_name',
                label: 'Pay Period',
                render: (val, row) => (
                    <div>
                        <div className="fw-medium text-dark">{val || '—'}</div>
                        <small className="text-muted">{runStatusLabel(row.payroll?.status)}</small>
                    </div>
                ),
            },
            {
                key: 'amount',
                label: 'Amount',
                align: 'end',
                render: (val) => <span className="fw-bold text-primary font-monospace">{formatCurrency(val)}</span>,
            },
            {
                key: 'status',
                label: 'Status',
                align: 'center',
                render: (val, row) => (
                    <StatusBadge value={val} status_display={row.status_display} variant={STATUS_VARIANT[val]} />
                ),
            },
            {
                key: 'resolution_route',
                label: 'Resolved Through',
                render: (val, row) => {
                    const meta = ROUTE_META[val];
                    if (!meta) return <span className="text-muted">—</span>;
                    return (
                        <div>
                            <span className="d-inline-flex align-items-center gap-1">
                                <IconifyIcon icon={meta.icon} className={`text-${meta.variant}`} />
                                {meta.label}
                            </span>
                            {row.salary_advance_id && (
                                <div><small className="text-muted">Advance #{row.salary_advance_id}</small></div>
                            )}
                        </div>
                    );
                },
            },
            {
                key: 'next_action',
                label: 'Next Step',
                // Pay from payroll / raise advance / disburse advance go straight to the
                // record with that step's modal open.
                render: (val, row) => (
                    <NextActionChip
                        action={val}
                        onClick={NEXT_ACTION_SHORTCUTS[val?.key || val] && onNextStep
                            ? () => onNextStep(row, val?.key || val)
                            : null}
                    />
                ),
            },
            {
                key: 'disbursement_date',
                label: 'Disbursement Date',
                // Blank until money has gone out (payroll payment or advance disbursement).
                render: (val) => formatDate(val, ''),
            },
            {
                key: 'created_at',
                label: 'Recorded',
                render: (val) => formatDate(val, '—'),
            },
        ],
        [onNextStep]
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
