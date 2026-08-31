import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDate from '@/utils/formatDate';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

export const useMyLeaveRequestTableConfig = ({
    onView,
    onCancel,
    onExport,
    canExport = false,
    exportingId = null,
}) => {
    const columns = useMemo(
        () => [
            {
                key: 'dates',
                label: 'Leave Period',
                render: (val, row) => {
                    const start = formatDate(row.leave_start_date, '—');
                    const end = formatDate(row.leave_end_date, '—');
                    const isSameDate = row.leave_start_date === row.leave_end_date;

                    return (
                        <div>
                            <div className="fw-medium text-dark">
                                {isSameDate ? start : `${start} — ${end}`}
                            </div>
                            <small className="text-muted d-flex align-items-center gap-1 mt-0.5">
                                <IconifyIcon icon="solar:clock-circle-broken" className="fs-12" />
                                {row.leave_days} {row.leave_days === 1 ? 'Day' : 'Days'}
                            </small>
                        </div>
                    );
                },
            },
            {
                key: 'leave_policy',
                label: 'Leave Type',
                underlineOnHover: true,
                render: (val, row) => (
                    <div className="d-flex align-items-center gap-2">
                        <div
                            className="avatar-sm rounded-circle d-flex align-items-center justify-content-center bg-primary-subtle text-primary flex-shrink-0"
                            style={{ width: '32px', height: '32px' }}
                        >
                            <IconifyIcon icon="solar:calendar-date-broken" className="fs-18" />
                        </div>
                        <div>
                            <div className="fw-semibold text-dark">
                                {row.leave_policy?.leave_type || '—'}
                            </div>
                        </div>
                    </div>
                ),
            },

            {
                key: 'leave_days',
                label: 'Duration',
                align: 'center',
                render: (val, row) => (
                    <Badge bg="info-subtle" text="info" className="px-2 py-1 fs-12 fw-medium border border-info-subtle">
                        {row.leave_days} {row.leave_days === 1 ? 'day' : 'days'}
                    </Badge>
                ),
            },

            {
                key: 'created_at',
                label: 'Applied On',
                render: (val) => (
                    <div className="text-muted fs-12">
                        {formatDate(val, '—')}
                    </div>
                ),
            },
            {
                key: 'status',
                label: 'Status',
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
                key: 'export',
                label: 'Export PDF',
                icon: 'solar:download-broken',
                variant: 'soft-success',
                visible: Boolean(canExport),
                loading: (row) => exportingId === row.id,
                onClick: onExport,
            },
            {
                key: 'cancel',
                onClick: onCancel,
                visibleWhen: (row) => {
                    const status = String(row?.status || '').toLowerCase();
                    return status === 'pending';
                },
            },
        ],
        [onView, onCancel, onExport, canExport, exportingId]
    );

    return {
        columns,
        actions,
    };
};

export default useMyLeaveRequestTableConfig;
