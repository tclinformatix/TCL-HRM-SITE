import { useMemo } from 'react';
import TableLink from '@/components/table/TableLink';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';

export const useResignationTableConfig = ({
    can = {},
    onView,
    onHistory,
} = {}) => {
    const columns = useMemo(
        () => [
            {
                key: 'employee',
                label: 'Employee',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                render: (_, row) => {
                    const emp = row?.employee_details || {};
                    const fullName = emp?.employee_full_name || '—';
                    const employeeId = emp?.employee_id || '';
                    const department = emp?.employee_department_name || '';
                    const designation = emp?.employee_designation_name || '';

                    return (
                        <TableLink
                            basePath="/offboarding/employee-resignation-management"
                            id={row?.id}
                            variant="dark"
                            className="fs-13"
                            subText={
                                employeeId ? (
                                    <span className="font-monospace">
                                        {employeeId}
                                        {department || designation ? ` • ${[department, designation].filter(Boolean).join(' - ')}` : ''}
                                    </span>
                                ) : null
                            }
                        >
                            {fullName}
                        </TableLink>
                    );
                },
            },
            {
                key: 'resignation_reason',
                label: 'Reason',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (_, row) => (
                    <span className="text-dark fs-13">
                        {row?.resignation_reason_display || '—'}
                    </span>
                ),
            },
            {
                key: 'notice_period_type',
                label: 'Notice Type',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (_, row) => (
                    <span className="badge bg-light text-secondary border fs-12 text-capitalize">
                        {row?.notice_period_type_display || '—'}
                    </span>
                ),
            },
            {
                key: 'submission_date',
                label: 'Submission Date',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val) => (
                    <span className="text-muted fs-12 font-monospace">
                        {val ? formatDateText(val) : '—'}
                    </span>
                ),
            },
            {
                key: 'last_working_day',
                label: 'Last Working Day',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val) => (
                    <span className="text-muted fs-12 font-monospace fw-medium">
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
                    const statusText = row?.status_display || val;
                    return <StatusBadge value={statusText} />;
                },
            },
        ],
        []
    );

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
            label: 'Record Audit History',
            icon: 'solar:history-broken',
            variant: 'soft-secondary',
            visible: can.auditView !== false || can.auditViewModel !== false,
            onClick: (row) => onHistory?.(row),
        },
    ], [can, onView, onHistory]);

    return { columns, actions };
};

export default useResignationTableConfig;
