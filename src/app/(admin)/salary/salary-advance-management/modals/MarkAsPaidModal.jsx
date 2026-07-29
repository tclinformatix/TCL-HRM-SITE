import React from 'react';
import { Alert } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';

const MarkAsPaidModal = ({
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
            title="Mark as Paid"
            size="md"
            onSubmit={handleSubmit}
            submitLabel={submitting ? "Processing..." : "Confirm Mark as Paid"}
            submitting={submitting}
            submitDisabled={submitting}
        >
            <div>
                <Alert variant="warning" className="mb-3">
                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-2 text-warning fs-18" style={{ verticalAlign: 'middle' }} />
                    Are you sure you want to mark this salary advance as paid?
                </Alert>

                <div className="bg-light p-3 rounded">
                    <h6 className="mb-3 fw-semibold text-dark fs-14">Advance Details</h6>
                    <div className="mb-2">
                        <strong>Employee:</strong> {selectedAdvance.employee_full_name || selectedAdvance.employee_name}
                    </div>
                    <div className="mb-2">
                        <strong>Employee ID:</strong> {selectedAdvance.employee || selectedAdvance.employee_id}
                    </div>
                    <div className="mb-2">
                        <strong>Amount:</strong> <span className="text-primary fw-bold">{formatCurrency(selectedAdvance.advance_amount)}</span>
                    </div>
                    <div className="mb-2">
                        <strong>Advance Date:</strong> {formatDate(selectedAdvance.advance_date, '—')}
                    </div>
                    <div className="mb-2">
                        <strong>Recovery:</strong> {selectedAdvance.recovery_installments} installments of {formatCurrency(selectedAdvance.installment_amount || (selectedAdvance.advance_amount / selectedAdvance.recovery_installments))}
                    </div>
                    {selectedAdvance.reason && (
                        <div className="mb-2">
                            <strong>Reason:</strong> {selectedAdvance.reason}
                        </div>
                    )}
                </div>

                <Alert variant="info" className="mt-3 mb-0">
                    <small>
                        <IconifyIcon icon="solar:info-circle-broken" className="me-1 text-info fs-14" style={{ verticalAlign: 'middle' }} />
                        This action will update the status to &quot;PAID&quot; and the amount will be scheduled for recovery in the employee&apos;s salary.
                    </small>
                </Alert>
            </div>
        </AppModal>
    );
};

export default MarkAsPaidModal;
