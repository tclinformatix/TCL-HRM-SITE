import React, { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

export const useHrLeaveRequestsTableConfig = ({
    uiPermissions,
    submitting,
    downloadingPDF,
    handleConfirmAction,
    handleDownloadIndividualPDF,
    router,
    searchParams,
    getStatusBadge,
    formatDate
}) => {
    // TableView Columns Configuration
    const columns = useMemo(() => [
        {
            key: 'employee_name',
            label: 'Employee',
            render: (value, record) => (
                <div className="d-flex align-items-center">
                    <div className="avatar-sm bg-light rounded-circle d-flex align-items-center justify-content-center me-2">
                        <IconifyIcon icon="solar:user-broken" className="text-muted" />
                    </div>
                    <div>
                        <a href="#" className="fw-semibold text-primary text-decoration-none cursor-pointer text-underline-hover" onClick={(e) => e.preventDefault()}>
                            {record.employee_name}
                        </a>
                        <small className="text-muted d-block">ID: {record.employee}</small>
                    </div>
                </div>
            )
        },
        {
            key: 'leave_type',
            label: 'Leave Type',
            render: (value, record) => (
                <Badge bg="info">{record.leave_type}</Badge>
            )
        },
        {
            key: 'duration',
            label: 'Duration',
            render: (value, record) => (
                <div className="small">
                    <div>{formatDate(record.leave_start_date)}</div>
                    <div className="text-muted">to {formatDate(record.leave_end_date)}</div>
                </div>
            )
        },
        {
            key: 'leave_days',
            label: 'Days',
            render: (value, record) => (
                <Badge bg="secondary">{record.leave_days} days</Badge>
            )
        },
        {
            key: 'status',
            label: 'Status',
            render: (value, record) => (
                <Badge bg={getStatusBadge(record.status)}>
                    {record.status}
                </Badge>
            )
        },
        {
            key: 'created_at',
            label: 'Submitted',
            render: (value, record) => (
                <small className="text-muted">
                    {formatDate(record.created_at)}
                </small>
            )
        }
    ], [getStatusBadge, formatDate]);

    // TableView Actions Configuration
    const actions = useMemo(() => [
        {
            key: 'view',
            label: 'View Details',
            icon: 'solar:eye-broken',
            variant: 'soft-info',
            onClick: (record) => {
                const params = new URLSearchParams(searchParams.toString());
                router.push(`/leave-management/hr-leave-requests/${record.id}?${params.toString()}`);
            }
        },
        {
            key: 'delete',
            label: 'Delete Request',
            icon: 'solar:trash-bin-trash-broken',
            variant: 'soft-danger',
            visible: uiPermissions.canDelete,
            visibleWhen: (record) => record.status !== 'Approved',
            disabled: submitting,
            onClick: (record) => handleConfirmAction('delete', record)
        },
        {
            key: 'download_pdf',
            label: 'Download PDF',
            icon: 'solar:download-minimalistic-broken',
            variant: 'soft-primary',
            disabled: downloadingPDF,
            onClick: handleDownloadIndividualPDF
        }
    ], [uiPermissions, submitting, downloadingPDF, handleConfirmAction, handleDownloadIndividualPDF, router, searchParams]);

    return { columns, actions };
};
