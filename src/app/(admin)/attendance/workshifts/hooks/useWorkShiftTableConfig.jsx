import { useMemo } from 'react';
import { truncateText } from '@/utils/text';
import { Badge } from 'react-bootstrap';
import moment from 'moment';

export const useWorkShiftTableConfig = ({ onView, onDelete, onHistory }) => {
    const columns = useMemo(
        () => [
            {
                key: 'name',
                label: 'Shift Name',
                underlineOnHover: true,
                render: (val) => (
                    <span className="fw-semibold text-dark">
                        {truncateText(val || '', 30)}
                    </span>
                ),
            },
            {
                key: 'company',
                label: 'Company',
                render: (val, row) => {
                    const companyName = row?.company?.[0]?.name || '—';
                    return <span className="text-muted fs-13">{truncateText(companyName, 30)}</span>;
                },
            },
            {
                key: 'location',
                label: 'Location',
                render: (val, row) => {
                    const locationName = row?.location?.[0]?.name || '—';
                    return <span className="text-muted fs-13">{truncateText(locationName, 30)}</span>;
                },
            },
            {
                key: 'department',
                label: 'Department',
                render: (val, row) => {
                    const deptName = row?.department?.[0]?.name || '—';
                    return <span className="text-muted fs-13">{truncateText(deptName, 30)}</span>;
                },
            },
            {
                key: 'time_window',
                label: 'Shift Time',
                render: (val, row) => {
                    const start = row?.start_time ? moment(row.start_time, ['HH:mm:ss', 'HH:mm']).format('hh:mm A') : '—';
                    const end = row?.end_time ? moment(row.end_time, ['HH:mm:ss', 'HH:mm']).format('hh:mm A') : '—';
                    return (
                        <div className="d-flex flex-column">
                            <span className="fw-medium text-dark">{`${start} - ${end}`}</span>
                            {row?.is_night_shift && (
                                <span className="text-danger fs-11 fw-medium">Night Shift</span>
                            )}
                        </div>
                    );
                },
            },
            {
                key: 'break_duration_minutes',
                label: 'Break',
                align: 'center',
                render: (val) => <span className="text-dark fs-13">{val ? `${val} m` : '0 m'}</span>,
            },
            {
                key: 'grace_period_minutes',
                label: 'Grace Period',
                align: 'center',
                render: (val) => <span className="text-dark fs-13">{val ? `${val} m` : '0 m'}</span>,
            },
            {
                key: 'flexible_hours',
                label: 'Flexible',
                align: 'center',
                render: (val) => (
                    <Badge bg={val ? 'light-success' : 'light-secondary'} className={val ? 'text-success' : 'text-secondary'}>
                        {val ? 'Yes' : 'No'}
                    </Badge>
                ),
            },
            {
                key: 'created_at',
                label: 'Created',
                render: (val) => (
                    <span className="text-muted fs-13">
                        {val ? moment(val).format('DD MMM YYYY') : '—'}
                    </span>
                ),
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
