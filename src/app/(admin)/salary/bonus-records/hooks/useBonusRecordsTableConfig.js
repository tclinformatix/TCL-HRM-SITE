import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';

export const useBonusRecordsTableConfig = ({
    can = {},
    onView,
    onHistory,
} = {}) => {
    // 1. Column Definitions: { key, label, render, headerClassName, className, align, underlineOnHover }
    const columns = useMemo(
        () => [
            {
                key: 'employee_full_name',
                label: 'Employee',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => (
                    <div className="d-flex flex-column">
                        <span className="fw-semibold text-dark fs-13">
                            {value || row?.employee || '—'}
                        </span>
                        {row?.employee && (
                            <span className="text-muted fs-11 font-monospace">
                                ID: {row.employee}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                key: 'bonus_type_name',
                label: 'Bonus Type',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => (
                    <div className="d-flex flex-column">
                        <span className="fw-medium text-dark fs-13">
                            {value || '—'}
                        </span>
                        {row?.bonus_type_code && (
                            <span className="text-muted fs-11 font-monospace">
                                {row.bonus_type_code}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                key: 'pay_period_name',
                label: 'Pay Period',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value) => (
                    <span className="text-dark fs-13">
                        {value || '—'}
                    </span>
                ),
            },
            {
                key: 'bonus_amount',
                label: 'Bonus Amount',
                align: 'end',
                headerClassName: 'text-end',
                className: 'text-end',
                render: (value) => (
                    <span className="fw-semibold text-muted fs-13 font-monospace">
                        {formatCurrency(value)}
                    </span>
                ),
            },
            {
                key: 'calculated_amount',
                label: 'Calculated Amount',
                align: 'end',
                headerClassName: 'text-end',
                className: 'text-end',
                render: (value) => (
                    <span className="fw-bold text-dark fs-13 font-monospace">
                        {formatCurrency(value)}
                    </span>
                ),
            },
            {
                key: 'bonus_date',
                label: 'Bonus Date',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value) => (
                    <span className="text-muted fs-12 font-monospace">
                        {value ? formatDateText(value) : '—'}
                    </span>
                ),
            },
            {
                key: 'status',
                label: 'Status',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => (
                    <StatusBadge
                        value={value ?? row?.status}
                        status_display={row?.status_display}
                    />
                ),
            },
        ],
        []
    );

    // 2. Action Items: { key, label, icon, variant, visible, onClick }
    // Per Enterprise Standard and user specification, Edit, Delete, Approve, Reject, and Mark-as-paid
    // actions are exclusively executed on the Details Page.
    const actions = useMemo(
        () => [
            {
                key: 'view',
                label: 'View Details',
                icon: 'solar:eye-broken',
                variant: 'soft-info',
                visible: can.view !== false,
                onClick: (row) => onView?.(row),
            },
            {
                key: 'history',
                label: 'Record Audit History',
                icon: 'solar:history-broken',
                variant: 'soft-secondary',
                visible: can.auditView !== false || can.auditViewModel !== false,
                onClick: (row) => onHistory?.(row),
            },
        ],
        [can, onView, onHistory]
    );

    return { columns, actions };
};

export default useBonusRecordsTableConfig;
