'use client';

import { useMemo } from 'react';
import { Badge, Button } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const renderTimeHoursLines = (decimalHours) => {
    if (!decimalHours || decimalHours === 0) {
        return <span>0 hours</span>;
    }

    const hours = Math.floor(decimalHours);
    const minutes = Math.round((decimalHours - hours) * 60);

    if (hours === 0) {
        return <span>{minutes} mins</span>;
    } else if (minutes === 0) {
        return <span>{hours} hour{hours > 1 ? 's' : ''}</span>;
    } else {
        return (
            <div className="d-flex flex-column align-items-center" style={{ lineHeight: '1.2' }}>
                <span>{hours} hour{hours > 1 ? 's' : ''}</span>
                <span>{minutes} mins</span>
            </div>
        );
    }
};

export const useAttendanceRecordTableConfig = ({
    formatTime,
    formatTimeHours,
    getStatusColor,
    handleNotesView,
    uiPermissions = {},
    loadingStates = {},
    handleEmployeeAction,
    currentPage = 1,
    pageSize = 10,
}) => {
    const columns = useMemo(() => [
        {
            key: 'employee_name',
            label: 'Employee',
            width: '160px',
            render: (value, record) => (
                <div>
                    <div className="fw-medium text-dark text-underline-hover cursor-pointer">{record.employee_name}</div>
                    <div className="fs-12 text-muted">ID: {record.employee}</div>
                </div>
            )
        },
        {
            key: 'employee_department',
            label: 'Department, Designation & Location',
            width: '200px',
            render: (value, record) => (
                <div>
                    <div className="fw-medium text-primary">{record.employee_department || 'N/A'}</div>
                    <div className="fs-12 text-dark">{record.employee_designation || 'N/A'}</div>
                    <div className="fs-12 text-muted">{record.employee_location || 'N/A'}</div>
                </div>
            )
        },
        {
            key: 'check_in_time',
            label: 'Check In',
            width: '130px',
            render: (value, record) => (
                <div>
                    <div className="fw-medium text-dark">{formatTime(record.check_in_time)}</div>
                    <div className="fs-12 text-muted">Location: {record.check_in_location || '—'}</div>
                    <div className="fs-12 text-muted">Method: {record.check_in_method || '—'}</div>
                </div>
            )
        },
        {
            key: 'check_out_time',
            label: 'Check Out',
            width: '130px',
            render: (value, record) => (
                <div>
                    <div className="fw-medium text-dark">{formatTime(record.check_out_time)}</div>
                    <div className="fs-12 text-muted">Location: {record.check_out_location || '—'}</div>
                    <div className="fs-12 text-muted">Method: {record.check_out_method || '—'}</div>
                </div>
            )
        },
        {
            key: 'workhours',
            label: 'Work Hours',
            width: '100px',
            render: (value) => (
                <Badge className="badge-outline-info fs-12 py-1 px-2 d-inline-flex justify-content-center align-items-center" style={{ minWidth: '75px' }}>
                    {renderTimeHoursLines(value || 0)}
                </Badge>
            )
        },
        {
            key: 'overtime_hours',
            label: 'Overtime Hours',
            width: '110px',
            render: (value) => (
                <Badge className="badge-outline-warning fs-12 py-1 px-2 d-inline-flex justify-content-center align-items-center" style={{ minWidth: '75px' }}>
                    {renderTimeHoursLines(value || 0)}
                </Badge>
            )
        },
        {
            key: 'status',
            label: 'Status',
            width: '90px',
            render: (value, record) => (
                <div className="d-flex align-items-center gap-1">
                    <Badge className={`badge-soft-${getStatusColor(value)} fs-12 py-1 px-2`}>
                        {value || 'No Status'}
                    </Badge>
                    {record.is_locked && (
                        <IconifyIcon
                            icon="solar:lock-broken"
                            className="text-warning fs-16"
                            title="Record is locked"
                        />
                    )}
                </div>
            )
        },
        {
            key: 'display_notes',
            label: 'Notes/Remarks',
            width: '110px',
            render: (value, record) => {
                const hasNotes = !!record.display_notes;
                const hasRemarks = !!record.manually_attendance_notes;

                if (!hasNotes && !hasRemarks) {
                    return <small className="text-muted">None</small>;
                }

                return (
                    <Button
                        variant="soft-primary"
                        size="sm"
                        className="d-inline-flex align-items-center gap-1 py-1"
                        onClick={() => handleNotesView(record.display_notes, record.manually_attendance_notes)}
                    >
                        <IconifyIcon icon="solar:notes-bold-duotone" className="fs-16" />
                        <span>View</span>
                    </Button>
                );
            }
        }
    ], [formatTime, formatTimeHours, getStatusColor, handleNotesView]);

    const actions = useMemo(() => [
        {
            key: 'report',
            label: 'Employee Reports',
            icon: 'solar:document-text-broken',
            variant: 'soft-info',
            visible: uiPermissions.canReport,
            disabled: loadingStates.report,
            onClick: (record) => handleEmployeeAction(record.employee)
        }
    ], [uiPermissions.canReport, loadingStates.report, handleEmployeeAction]);

    return { columns, actions };
};
