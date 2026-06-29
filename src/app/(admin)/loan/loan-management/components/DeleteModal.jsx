'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Modal, Alert, Badge, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState } from 'react';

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
    // ✅ ADD ERROR STATE
    const [deleteError, setDeleteError] = useState('');

    return (
        <Modal show={show} onHide={onHide} centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-2" />
                    Delete Loan
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {/* ✅ ADD ERROR ALERT */}
                {deleteError && (
                    <Alert variant="danger" dismissible onClose={() => setDeleteError('')} className="mb-3">
                        {deleteError}
                    </Alert>
                )}
                
                {selectedLoan && (
                    <div>
                        <div className="text-center mb-3">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="text-danger fs-48 mb-2" />
                            <h5 className="text-danger">Confirm Deletion</h5>
                        </div>

                        <div className="bg-light p-3 rounded mb-3">
                            <h6>Loan Details</h6>
                            {/* ✅ FIXED: Use employee_name string instead of nested object */}
                            <div>
                                Employee: <strong>{selectedLoan.employee_name || 'N/A'}</strong>
                            </div>
                            <div>Employee ID: <strong>{selectedLoan.employee}</strong></div>
                            <div>Loan Type: <strong>{selectedLoan.loan_type_name || selectedLoan.loan_type?.loan_name}</strong></div>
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
                <AppButton variant="secondary" onClick={onHide}>
                    Cancel
                </AppButton>
                <AppButton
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
                </AppButton>
            </Modal.Footer>
        </Modal>
    );
};

export default DeleteModal;