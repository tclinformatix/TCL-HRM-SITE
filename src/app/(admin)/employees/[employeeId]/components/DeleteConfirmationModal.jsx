import React from 'react';
import { Modal, Alert } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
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
        <Modal
            show={show}
            onHide={onHide}
            backdrop="static"
            keyboard={false}
            centered
            size="md"
        >
            <Modal.Header closeButton={!loading}>
                <Modal.Title className="text-danger">
                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                    Confirm Employee Deletion
                </Modal.Title>
            </Modal.Header>

            <Modal.Body>
                <div className="text-center mb-3">
                    <div className="avatar-xl bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                        <IconifyIcon
                            icon="solar:trash-bin-trash-broken"
                            className="text-danger"
                            style={{ fontSize: '2.5rem' }}
                        />
                    </div>
                    <h5 className="text-danger mb-2">Are you absolutely sure?</h5>
                    <p className="text-muted mb-3">
                        You are about to permanently delete the employee:
                    </p>
                    <div className="bg-light rounded p-3 mb-3">
                        <h6 className="mb-1 text-dark">{employeeName}</h6>
                        <small className="text-muted">Employee ID: {employeeId}</small>
                    </div>
                </div>

                <Alert variant="danger" className="mb-3">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    <strong>Warning:</strong> This action cannot be undone!
                </Alert>

                <div className="mb-3">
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

                <Alert variant="warning" className="mb-0">
                    <small>
                        <IconifyIcon icon="solar:shield-check-broken" className="me-1" />
                        This action requires proper authorization and will be logged for audit purposes.
                    </small>
                </Alert>
            </Modal.Body>

            <Modal.Footer>
                <AppButton
                    variant="outline-secondary"
                    onClick={onHide}
                    disabled={loading}
                >
                    <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                    Cancel
                </AppButton>
                <AppButton
                    variant="danger"
                    onClick={onConfirm}
                    disabled={loading}
                >
                    {loading ? (
                        <>
                            <div className="spinner-border spinner-border-sm me-2" role="status" />
                            Deleting...
                        </>
                    ) : (
                        <>
                            <IconifyIcon icon="solar:trash-bin-broken" className="me-1" />
                            Yes, Delete Employee
                        </>
                    )}
                </AppButton>
            </Modal.Footer>
        </Modal>
    );
};

export default DeleteConfirmationModal;