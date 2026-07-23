import React from 'react';
import { Alert, Badge } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const formatDate = (dateString) => {
    if (!dateString) return '—';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
};

const formatCurrency = (amount) => {
    if (amount === undefined || amount === null || amount === '') return '৳0.00';
    return `৳${parseFloat(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const getStatusColor = (status) => {
    const statusColors = {
        'PENDING': 'warning',
        'APPROVED': 'info',
        'PAID': 'primary',
        'RECOVERED': 'success',
        'REJECTED': 'danger',
        'CANCELLED': 'secondary'
    };
    return statusColors[status] || 'secondary';
};

const DeleteSalaryAdvanceModal = ({
    show,
    onHide,
    selectedAdvance = null,
    onConfirm,
    submitting = false
}) => {
    if (!selectedAdvance) return null;

    const handleSubmit = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        onConfirm(selectedAdvance.id);
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Delete Salary Advance"
            size="md"
            onSubmit={handleSubmit}
            submitLabel={submitting ? "Deleting..." : "Delete Permanently"}
            submitVariant="danger"
            submitting={submitting}
            submitDisabled={submitting}
        >
            <div>
                <div className="text-center mb-3">
                    <IconifyIcon icon="solar:danger-triangle-broken" className="text-danger fs-48 mb-2 animate__animated animate__pulse animate__infinite" />
                    <h5 className="text-danger fw-semibold">Confirm Deletion</h5>
                </div>

                <div className="bg-light p-3 rounded mb-3">
                    <h6 className="fw-semibold text-dark fs-14 mb-2">Advance Details</h6>
                    <div className="mb-1">Employee: <strong>{selectedAdvance.employee_full_name}</strong></div>
                    <div className="mb-1">Amount: <strong>{formatCurrency(selectedAdvance.advance_amount)}</strong></div>
                    <div className="mb-1">Date: <strong>{formatDate(selectedAdvance.advance_date)}</strong></div>
                    <div className="mb-0">Status: <Badge bg={getStatusColor(selectedAdvance.status)}>{selectedAdvance.status}</Badge></div>
                </div>

                <Alert variant="danger" className="mb-0">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-1 text-danger fs-14" style={{ verticalAlign: 'middle' }} />
                    <strong>Warning!</strong> This action cannot be undone. The salary advance record will be permanently deleted.
                </Alert>
            </div>
        </AppModal>
    );
};

export default DeleteSalaryAdvanceModal;
