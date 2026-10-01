import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';

export const useHREncashmentTableConfig = ({
    can = {},
    onView,
    onHistory,
} = {}) => {
    const columns = useMemo(
        () => [
            {
                key: 'id',
                label: 'Request ID',
                headerClassName: 'text-start',
                className: 'text-start',
                underlineOnHover: true,
                render: (val, row) => (
                    <span className="fw-semibold text-primary font-monospace fs-13">
                        #{val || row?.id}
                    </span>
                ),
            },
            {
                key: 'employee',
                label: 'Employee',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (_, row) => {
                    const emp = row?.employee_details || {};
                    const fullName = emp.employee_full_name || emp.name || '—';
                    const empId = emp.employee_id || '';
                    const dept = emp.employee_department_name || '';
                    const desig = emp.employee_designation_name || '';
                    const meta = [dept, desig].filter(Boolean).join(' • ');

                    return (
                        <div className="d-flex flex-column">
                            <span className="fw-semibold text-dark fs-13">
                                {fullName}
                                {empId && (
                                    <span className="text-muted font-monospace fs-11 ms-1">
                                        ({empId})
                                    </span>
                                )}
                            </span>
                            {meta && (
                                <span className="text-muted fs-11 text-truncate" style={{ maxWidth: '280px' }}>
                                    {meta}
                                </span>
                            )}
                        </div>
                    );
                },
            },
            {
                key: 'number_of_days_requested',
                label: 'Days Requested',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val) => {
                    const days = Number(val || 0);
                    return (
                        <span className="badge bg-light text-dark border fs-12 font-monospace">
                            {days} {days === 1 ? 'Day' : 'Days'}
                        </span>
                    );
                },
            },
            {
                key: 'total_amount_encashed',
                label: 'Total Amount',
                headerClassName: 'text-end',
                className: 'text-end',
                render: (val) => (
                    <span className="fw-semibold text-dark font-monospace fs-13">
                        {formatCurrency(val ?? 0)}
                    </span>
                ),
            },
            {
                key: 'created_by_hr',
                label: 'Origin',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val) =>
                    val ? (
                        <span className="badge bg-warning-subtle text-warning border border-warning-subtle fs-11">
                            HR Initiated
                        </span>
                    ) : (
                        <span className="badge bg-info-subtle text-info border border-info-subtle fs-11">
                            Employee Self
                        </span>
                    ),
            },
            {
                key: 'created_at',
                label: 'Requested Date',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val) => (
                    <span className="text-muted fs-12 font-monospace">
                        {val ? formatDateText(val) : '—'}
                    </span>
                ),
            },
            {
                key: 'status',
                label: 'Status',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val, row) => {
                    const statusText = row?.status_display || val || 'Draft';
                    return <StatusBadge value={statusText} />;
                },
            },
        ],
        []
    );

    // Standard: edit, cancel, and submit actions live exclusively on the details page header
    const actions = useMemo(() => [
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
            icon: 'solar:history-broken',
            variant: 'soft-secondary',
            visible: can.auditView !== false,
            onClick: (row) => onHistory?.(row),
        },
    ], [can, onView, onHistory]);

    return { columns, actions };
};

export default useHREncashmentTableConfig;
