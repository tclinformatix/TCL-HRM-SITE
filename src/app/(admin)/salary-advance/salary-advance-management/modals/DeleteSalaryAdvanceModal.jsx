import React from 'react';
import { Alert } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';

// Empty line to keep matching clean after removing getStatusColor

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
                    <div className="mb-1">Date: <strong>{formatDate(selectedAdvance.advance_date, '—')}</strong></div>
                    <div className="mb-0">Status: <StatusBadge value={selectedAdvance.status} /></div>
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
