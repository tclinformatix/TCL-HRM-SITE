'use client';

import { useMemo } from 'react';
import { Badge, Button } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import StatusBadge from '@/components/ui/StatusBadge';

const capitalizeStatus = (status) => {
    if (!status) return '';
    return status
        .split(/[_\s]+/)
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
};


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
    onHistory,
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
            align: 'center',
            render: (value) => (
                <div className="fw-semibold fs-13" style={{ color: '#61b5c9' }}>
                    {renderTimeHoursLines(value || 0)}
                </div>
            )
        },
        {
            key: 'overtime_hours',
            label: 'Overtime Hours',
            width: '110px',
            align: 'center',
            render: (value) => (
                <div className="fw-semibold fs-13" style={{ color: '#de973f' }}>
                    {renderTimeHoursLines(value || 0)}
                </div>
            )
        },
        {
            key: 'status',
            label: 'Status',
            width: '120px',
            align: 'start',
            render: (value, record) => (
                <div className="d-flex flex-column align-items-start gap-1 w-100">
                    {record.leave_details?.applied_for_leave && record.leave_details?.link && (
                        <a
                            href={record.leave_details.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="badge badge-soft-info d-inline-flex align-items-center gap-1 text-decoration-none text-underline-hover px-2 py-1 mb-1 fw-semibold"
                            style={{ fontSize: '11px', cursor: 'pointer' }}
                        >
                            <IconifyIcon icon="solar:clipboard-text-broken" className="fs-12 text-info" />
                            <span>Applied for Leave</span>
                        </a>
                    )}
                    {record.regularization_details?.applied_for_regularization && record.regularization_details?.link && (
                        <a
                            href={record.regularization_details.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="badge badge-soft-info d-inline-flex align-items-center gap-1 text-decoration-none text-underline-hover px-2 py-1 mb-1 fw-semibold"
                            style={{ fontSize: '11px', cursor: 'pointer' }}
                        >
                            <IconifyIcon icon="solar:clipboard-text-broken" className="fs-12 text-info" />
                            <span>Applied for Regularization</span>
                        </a>
                    )}
                    <div className="position-relative d-flex align-items-center justify-content-start w-100" style={{ minHeight: '24px' }}>
                        <StatusBadge value={value} status_display={capitalizeStatus(value)} />
                        {/*
                          A status computed from punch data the system knows is incomplete.
                          It is still shown - a missing row is worse than a hedged one - but
                          it must not read as settled fact. This is the 31 Aug case: a whole
                          company recorded as arriving after lunch because the morning had
                          never been fetched, stated with the same confidence as a real day.
                        */}
                        {record.data_confidence === 'provisional' && (
                            <IconifyIcon
                                icon="solar:question-circle-broken"
                                className="text-warning fs-14 position-absolute"
                                style={{ top: '50%', right: record.is_locked ? '20px' : '0', transform: 'translateY(-50%)' }}
                                title={record.provisional_reason || 'Source punch data may be incomplete'}
                            />
                        )}
                        {record.is_locked && (
                            <IconifyIcon
                                icon="solar:lock-broken"
                                className="text-warning fs-14 position-absolute end-0"
                                style={{ top: '50%', transform: 'translateY(-50%)' }}
                                title="Record is locked"
                            />
                        )}
                    </div>
                </div>
            )
        },
        {
            key: 'display_notes',
            label: 'Punches/Remarks',
            width: '140px',
            align: 'center',
            render: (value, record) => {
                const notesVal = record.display_notes || record.diplay_notes || record.notes;
                const remarksVal = record.manually_attendance_notes;
                const hasNotes = !!notesVal;
                const hasRemarks = !!remarksVal;

                if (!hasNotes && !hasRemarks) {
                    return <span className="text-muted fs-12">—</span>;
                }

                return (
                    <Button
                        variant="link"
                        size="sm"
                        className="btn-soft-primary px-2 py-1 border-0 rounded-pill d-inline-flex align-items-center gap-1 text-decoration-none shadow-none"
                        style={{ fontSize: '11px', fontWeight: 600, transition: 'all 0.2s ease-in-out' }}
                        onClick={() => handleNotesView(notesVal, remarksVal, record.id)}
                        title="View details"
                    >
                        <IconifyIcon icon="solar:document-text-linear" className="fs-13" />
                        <span>View</span>
                    </Button>
                );
            }
        }
    ], [formatTime, getStatusColor, handleNotesView]);

    const actions = useMemo(() => [
        {
            key: 'report',
            label: 'Employee Reports',
            icon: 'solar:document-text-broken',
            variant: 'soft-info',
            visible: uiPermissions.canReport,
            disabled: loadingStates.report,
            onClick: (record) => handleEmployeeAction(record.employee)
        },
        {
            key: 'history',
            onClick: onHistory,
            visible: uiPermissions.canAuditView,
        }
    ], [uiPermissions.canReport, uiPermissions.canAuditView, loadingStates.report, handleEmployeeAction, onHistory]);

    return { columns, actions };
};
