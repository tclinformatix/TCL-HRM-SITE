import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

export const useLeavePolicyTableConfig = ({
    onView,
    onHistory,
    onDelete,
} = {}) => {
    const columns = useMemo(
        () => [
            {
                key: 'leave_type',
                label: 'Leave Type',
                headerClassName: 'text-start',
                className: 'text-start',
                underlineOnHover: true,
                render: (value, row) => {
                    const leaveType = value || row?.leave_type || '—';
                    const isPaid = row?.is_paid;
                    const isSpecial = row?.is_special_leave;
                    const isEarned = row?.include_earned_leave;

                    return (
                        <div className="d-flex flex-column align-items-start py-0.5">
                            <span className="fw-semibold fs-13 mb-1 text-body-emphasis">
                                {leaveType}
                            </span>
                            <div className="d-flex flex-wrap align-items-center gap-1">
                                {isPaid ? (
                                    <span className="badge badge-soft-success border border-success border-opacity-25 px-2 py-0.5 rounded fs-11 fw-medium">
                                        Paid
                                    </span>
                                ) : (
                                    <span className="badge badge-soft-secondary border border-secondary border-opacity-25 px-2 py-0.5 rounded fs-11 fw-medium">
                                        Unpaid
                                    </span>
                                )}
                                {isSpecial && (
                                    <span className="badge badge-soft-warning border border-warning border-opacity-25 px-2 py-0.5 rounded fs-11 fw-medium">
                                        Special Leave
                                    </span>
                                )}
                                {isEarned && (
                                    <span className="badge badge-soft-info border border-info border-opacity-25 px-2 py-0.5 rounded fs-11 fw-medium">
                                        Earned Leave
                                    </span>
                                )}
                            </div>
                        </div>
                    );
                },
            },

            {
                key: 'leave_days_per_year',
                label: 'Days / Year',
                render: (value, row) => {
                    const days = value !== undefined && value !== null ? value : row?.leave_days_per_year;
                    return (
                        <span className="badge badge-soft-primary border border-primary border-opacity-25 px-2 py-1 rounded font-monospace fs-12 fw-semibold">
                            {days !== null && days !== undefined ? `${days} days` : '0 days'}
                        </span>
                    );
                },
            },
            {
                key: 'is_active',
                label: 'Status',
                render: (value, row) => {
                    const isActive = value !== undefined && value !== null ? value : row?.is_active;
                    return <StatusBadge value={isActive} />;
                },
            },
            {
                key: 'created_at',
                label: 'Created At',
                render: (value, row) => {
                    const dateVal = value || row?.created_at;
                    return (
                        <span className="text-muted fs-12 font-monospace">
                            {dateVal ? new Date(dateVal).toLocaleDateString('en-GB', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric'
                            }) : '—'}
                        </span>
                    );
                },
            },
        ],
        []
    );

    const actions = useMemo(
        () => [
            {
                key: 'view',
                label: 'View Details',
                icon: 'solar:eye-broken',
                variant: 'soft-info',
                onClick: (row) => onView?.(row),
            },
            {
                key: 'history',
                label: 'Record Audit History',
                icon: 'solar:history-broken',
                variant: 'soft-secondary',
                onClick: (row) => onHistory?.(row),
            },
            {
                key: 'delete',
                label: 'Delete Policy',
                icon: 'solar:trash-bin-trash-broken',
                variant: 'soft-danger',
                onClick: (row) => onDelete?.(row),
            },
        ],
        [onView, onHistory, onDelete]
    );

    return { columns, actions };
};

export default useLeavePolicyTableConfig;
