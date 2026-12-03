import React from 'react';
import { Alert } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const DeleteConfirmationModal = ({
    show,
    onHide,
    onConfirm,
    loading = false,
    employeeName = '',
    employeeId = ''
}) => {
    return (
        <AppModal
            show={show}
            onHide={onHide}
            onSubmit={(e) => {
                e.preventDefault();
                onConfirm();
            }}
            title={
                <span className="text-danger d-flex align-items-center">
                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                    Confirm Employee Deletion
                </span>
            }
            size="md"
            submitLabel="Yes, Delete Employee"
            submitIcon="solar:trash-bin-broken"
            submitVariant="danger"
            submitDisabled={loading}
            submitting={loading}
            cancelLabel="Cancel"
            cancelIcon="solar:close-circle-broken"
            backdrop="static"
        >
            <div className="text-center mb-3">
                <div className="avatar-xl bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3" style={{ width: '72px', height: '72px' }}>
                    <IconifyIcon
                        icon="solar:trash-bin-trash-broken"
                        className="text-danger text-center"
                        style={{ fontSize: '2.5rem' }}
                    />
                </div>
                <h5 className="text-danger mb-2">Are you absolutely sure?</h5>
                <p className="text-muted mb-3">
                    You are about to permanently delete the employee:
                </p>
                <div className="bg-body-tertiary rounded p-3 mb-3">
                    <h6 className="mb-1 text-body">{employeeName}</h6>
                    <small className="text-muted">Employee ID: {employeeId}</small>
                </div>
            </div>

            <Alert variant="danger" className="mb-3">
                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                <strong>Warning:</strong> This action cannot be undone!
            </Alert>

            <div className="mb-3 text-start">
                <h6 className="text-danger mb-2">This will permanently delete:</h6>
                <ul className="text-muted mb-0">
                    <li>All personal information</li>
                    <li>Contact details</li>
                    <li>Educational records</li>
                    <li>Work experience</li>
                    <li>Uploaded documents and certificates</li>
                    <li>Medical and legal history</li>
                    <li>Bank information</li>
                    <li>Work schedule and assignments</li>
                    <li>Salary structure and payment records</li>
                    <li>All related employee data</li>
                </ul>
            </div>

            <Alert variant="warning" className="mb-0 text-start">
                <small>
                    <IconifyIcon icon="solar:shield-check-broken" className="me-1" />
                    This action requires proper authorization and will be logged for audit purposes.
                </small>
            </Alert>
        </AppModal>
    );
};

export default DeleteConfirmationModal;
