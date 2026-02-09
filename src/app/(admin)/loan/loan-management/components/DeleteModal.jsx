'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Modal, Alert, Badge, Button, Spinner } from 'react-bootstrap';

/**
 * DeleteModal Component
 * Modal for confirming loan deletion
 */
const DeleteModal = ({
    show,
    onHide,
    selectedLoan,
    submitting,
    onConfirm,
    formatCurrency,
    formatDate,
    getStatusColor
}) => {
    return (
        <Modal show={show} onHide={onHide} centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-2" />
                    Delete Loan
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {selectedLoan && (
                    <div>
                        <div className="text-center mb-3">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="text-danger fs-48 mb-2" />
                            <h5 className="text-danger">Confirm Deletion</h5>
                        </div>

                        <div className="bg-light p-3 rounded mb-3">
                            <h6>Loan Details</h6>
                            <div>
                                Employee: <strong>
                                    {selectedLoan.employee?.employee_first_name} {selectedLoan.employee?.employee_last_name}
                                </strong>
                            </div>
                            <div>Loan Type: <strong>{selectedLoan.loan_type?.loan_name}</strong></div>
                            <div>Amount: <strong>{formatCurrency(selectedLoan.loan_amount)}</strong></div>
                            <div>Date: <strong>{formatDate(selectedLoan.loan_date)}</strong></div>
                            <div>
                                Status: <Badge bg={getStatusColor(selectedLoan.status)}>{selectedLoan.status}</Badge>
                            </div>
                        </div>

                        <Alert variant="danger">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                            <strong>Warning!</strong> This action cannot be undone. The loan record will be permanently deleted.
                        </Alert>

                        <Alert variant="info">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                            <strong>Note:</strong> You can only delete loans with PENDING status and no approvals.
                        </Alert>
                    </div>
                )}
            </Modal.Body>
            <Modal.Footer>
                <Button variant="secondary" onClick={onHide}>
                    Cancel
                </Button>
                <Button
                    variant="danger"
                    onClick={onConfirm}
                    disabled={submitting}
                >
                    {submitting ? (
                        <>
                            <Spinner animation="border" size="sm" className="me-1" />
                            Deleting...
                        </>
                    ) : (
                        <>
                            <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-1" />
                            Delete Permanently
                        </>
                    )}
                </Button>
            </Modal.Footer>
        </Modal>
    );
};

export default DeleteModal;