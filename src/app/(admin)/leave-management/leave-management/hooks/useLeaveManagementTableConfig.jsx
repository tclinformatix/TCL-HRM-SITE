import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import { truncateText } from '@/utils/text';
import formatDate from '@/utils/formatDate';

export const useLeaveManagementTableConfig = ({ onView, onHistory, onDelete }) => {
    const columns = useMemo(
        () => [
            {
                key: 'employee',
                label: 'Employee',
                underlineOnHover: true,
                render: (_, row) => {
                    const emp = row?.employee || {};
                    const fullName = emp.employee_full_name || '—';
                    const empId = emp.employee_id || '';
                    const designation = emp.employee_designation || '';
                    const department = emp.employee_department || '';

                    return (
                        <div className="d-flex flex-column py-0.5">
                            <span className="fw-semibold text-dark fs-13">
                                {truncateText(fullName, 35)}
                                {empId && (
                                    <span className="text-muted fw-normal fs-12 ms-1 font-monospace">
                                        ({empId})
                                    </span>
                                )}
                            </span>
                            {(designation || department) && (
                                <span className="text-muted fs-11 mt-0.5">
                                    {[designation, department].filter(Boolean).join(' • ')}
                                </span>
                            )}
                        </div>
                    );
                },
            },
            {
                key: 'leave_policy',
                label: 'Leave Type',
                render: (_, row) => {
                    const policyName = row?.leave_policy?.leave_type || '—';
                    return (
                        <Badge bg="primary-subtle" text="primary" className="border border-primary-subtle px-2 py-1 fs-12 fw-medium">
                            {policyName}
                        </Badge>
                    );
                },
            },
            {
                key: 'duration',
                label: 'Leave Period',
                render: (_, row) => {
                    const startDate = row?.leave_start_date ? formatDate(row.leave_start_date, '—') : '—';
                    const endDate = row?.leave_end_date ? formatDate(row.leave_end_date, '—') : '—';
                    const isSingleDay = row?.leave_start_date === row?.leave_end_date;

                    return (
                        <div className="d-flex flex-column">
                            <span className="fw-medium text-dark fs-13">
                                {isSingleDay ? startDate : `${startDate} → ${endDate}`}
                            </span>
                        </div>
                    );
                },
            },
            {
                key: 'leave_days',
                label: 'Days',
                align: 'center',
                render: (val) => (
                    <span className="badge bg-light text-dark border px-2 py-1 fs-12 fw-semibold font-monospace">
                        {val ?? 0} {val === 1 ? 'Day' : 'Days'}
                    </span>
                ),
            },
            {
                key: 'working_location',
                label: 'Location',
                render: (_, row) => {
                    const location = row?.employee?.employee_working_location || '—';
                    return (
                        <span className="text-muted fs-12">
                            {truncateText(location, 28)}
                        </span>
                    );
                },
            },
            {
                key: 'created_at',
                label: 'Applied On',
                render: (val, row) => {
                    const formattedDate = val ? formatDate(val, '—') : '—';
                    const creatorName = row?.created_by?.employee_full_name;
                    return (
                        <div className="d-flex flex-column">
                            <span className="text-dark fs-12">{formattedDate}</span>
                            {creatorName && (
                                <span className="text-muted fs-11" title={`Created by ${creatorName}`}>
                                    by {truncateText(creatorName, 20)}
                                </span>
                            )}
                        </div>
                    );
                },
            },
            {
                key: 'status',
                label: 'Status',
                align: 'center',
                render: (val) => <StatusBadge value={val} />,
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
                key: 'history',
                onClick: onHistory,
            },
            {
                key: 'delete',
                onClick: onDelete,
            },
        ],
        [onView, onHistory, onDelete]
    );

    return {
        columns,
        actions,
    };
};

export default useLeaveManagementTableConfig;
