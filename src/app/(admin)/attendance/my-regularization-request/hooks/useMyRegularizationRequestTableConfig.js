import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDate from '@/utils/formatDate';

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
                    return (
                        <div>
                            <div className="fw-medium text-dark">
                                {att.check_in_time || '—'} - {att.check_out_time || '—'}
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
                    const formatTime = (timeStr) => {
                        if (!timeStr) return '—';
                        // Extract time part if it is full ISO/DateTime string
                        if (timeStr.includes(' ')) {
                            return timeStr.split(' ')[1];
                        }
                        if (timeStr.includes('T')) {
                            return timeStr.split('T')[1].split('+')[0];
                        }
                        return timeStr;
                    };
                    const checkIn = formatTime(reg.requested_check_in_time);
                    const checkOut = formatTime(reg.requested_check_out_time);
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
