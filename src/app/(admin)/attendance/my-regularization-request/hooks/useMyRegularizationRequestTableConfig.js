import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDate from '@/utils/formatDate';
import formatTime from '@/utils/formatTime';

export const useMyRegularizationRequestTableConfig = ({
    onView,
    onDelete,
    onHistory,
}) => {
    const columns = useMemo(
        () => [
            {
                key: 'employee',
                label: 'Employee',
                underlineOnHover: true,
                render: (val, row) => {
                    const emp = row.employee_details || {};
                    return (
                        <div>
                            <div className="fw-medium text-dark">{emp.employee_full_name || '—'}</div>
                            <small className="text-muted">ID: {emp.employee_id || '—'}</small>
                        </div>
                    );
                },
            },
            {
                key: 'date',
                label: 'Date',
                render: (val, row) => {
                    const dateVal = row.regularization_details?.date || row.attendance_details?.date;
                    return formatDate(dateVal, '—');
                },
            },
            {
                key: 'current_attendance',
                label: 'Current Attendance',
                render: (val, row) => {
                    const att = row.attendance_details || {};
                    const checkIn = att.check_in_time ? formatTime(att.check_in_time) : '—';
                    const checkOut = att.check_out_time ? formatTime(att.check_out_time) : '—';
                    return (
                        <div>
                            <div className="fw-medium text-dark">
                                {checkIn} - {checkOut}
                            </div>
                            <small className="text-muted text-capitalize">
                                Status: {att.status || '—'}
                            </small>
                        </div>
                    );
                },
            },
            {
                key: 'requested_attendance',
                label: 'Requested Attendance',
                render: (val, row) => {
                    const reg = row.regularization_details || {};
                    const checkIn = reg.requested_check_in_time ? formatTime(reg.requested_check_in_time) : '—';
                    const checkOut = reg.requested_check_out_time ? formatTime(reg.requested_check_out_time) : '—';
                    const isLeave = reg.requested_status === 'on_leave';
                    
                    return (
                        <div>
                            {isLeave ? (
                                <div className="fw-medium text-dark">On Leave</div>
                            ) : (
                                <div className="fw-medium text-dark">
                                    {checkIn} - {checkOut}
                                </div>
                            )}
                            <small className="text-muted text-capitalize">
                                Status: {reg.requested_status || '—'} 
                                {isLeave && reg.requested_leave_type?.leave_type 
                                    ? ` (${reg.requested_leave_type.leave_type})` 
                                    : ''}
                            </small>
                        </div>
                    );
                },
            },
            {
                key: 'created_at',
                label: 'Requested On',
                render: (val, row) => {
                    const createdAt = row.regularization_details?.created_at;
                    return createdAt ? formatDate(createdAt.split('T')[0], '—') : '—';
                },
            },
            {
                key: 'status',
                label: 'Status',
                render: (val, row) => {
                    const status = row.regularization_details?.status || 'pending';
                    return <StatusBadge value={status} />;
                },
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
                visibleWhen: (row) => !!row.can_delete,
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
