import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

export const useHrLeaveRequestsTableConfig = ({
    uiPermissions,
    submitting,
    isLeaveRequestDownloading,
    handleShowDetails,
    handleShowModal,
    handleConfirmAction,
    handleDownloadIndividualPDF,
    formatDate,
    getStatusBadge,
}) => {
    // TableView Columns Configuration
    const columns = useMemo(
        () => [
            {
                key: 'employee_name',
                label: 'Employee',
                render: (value, record) => (
                    <div className="d-flex align-items-center">
                        <div className="avatar-sm bg-light rounded-circle d-flex align-items-center justify-content-center me-2">
                            <IconifyIcon icon="solar:user-broken" className="text-muted" />
                        </div>
                        <div>
                            <div className="fw-medium">{record.employee_name}</div>
                            <small className="text-muted">ID: {record.employee}</small>
                        </div>
                    </div>
                ),
            },
            {
                key: 'leave_type',
                label: 'Leave Type',
                render: (value, record) => <Badge bg="info">{record.leave_type}</Badge>,
            },
            {
                key: 'duration',
                label: 'Duration',
                render: (value, record) => (
                    <div className="small">
                        <div>{formatDate(record.leave_start_date)}</div>
                        <div className="text-muted">to {formatDate(record.leave_end_date)}</div>
                    </div>
                ),
            },
            {
                key: 'leave_days',
                label: 'Days',
                render: (value, record) => <Badge bg="secondary">{record.leave_days} days</Badge>,
            },
            {
                key: 'status',
                label: 'Status',
                render: (value, record) => <Badge bg={getStatusBadge(record.status)}>{record.status}</Badge>,
            },
            {
                key: 'created_at',
                label: 'Submitted',
                render: (value, record) => <small className="text-muted">{formatDate(record.created_at)}</small>,
            },
        ],
        [formatDate, getStatusBadge],
    )

    // TableView Actions Configuration
    const actions = useMemo(
        () => [
            {
                key: 'view',
                label: 'View Details',
                icon: 'solar:eye-broken',
                variant: 'soft-info',
                onClick: handleShowDetails,
            },
            {
                key: 'edit',
                label: 'Edit Request',
                icon: 'solar:pen-2-broken',
                variant: 'soft-primary',
                visible: uiPermissions?.canUpdate,
                visibleWhen: (record) => record.status === 'Pending',
                disabled: submitting,
                onClick: (record) => handleShowModal('edit', record),
            },
            {
                key: 'delete',
                label: 'Delete Request',
                icon: 'solar:trash-bin-trash-broken',
                variant: 'soft-danger',
                visible: uiPermissions?.canDelete,
                visibleWhen: (record) => record.status !== 'Approved',
                disabled: submitting,
                onClick: (record) => handleConfirmAction('delete', record),
            },
            {
                key: 'download_pdf',
                label: 'Download PDF',
                icon: 'solar:download-minimalistic-broken',
                variant: 'soft-success',
                loading: (record) => isLeaveRequestDownloading?.(record),
                disabled: (record) => isLeaveRequestDownloading?.(record),
                onClick: handleDownloadIndividualPDF,
            },
        ],
        [
            uiPermissions,
            submitting,
            isLeaveRequestDownloading,
            handleShowDetails,
            handleShowModal,
            handleConfirmAction,
            handleDownloadIndividualPDF,
        ],
    )

    return { columns, actions }
}

export default useHrLeaveRequestsTableConfig
