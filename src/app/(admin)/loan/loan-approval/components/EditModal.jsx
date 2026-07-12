'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Modal, Alert, Form, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';

/**
 * EditModal Component
 * Modal for editing loan request details
 */
const EditModal = ({
    show,
    onHide,
    selectedApproval,
    editFormData,
    setEditFormData,
    modalError,
    setModalError,
    submitting,
    onSubmit
}) => {
    return (
        <Modal show={show} onHide={onHide} size="lg" centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:pen-bold-duotone" className="me-2" />
                    Edit Loan Request
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {/* Error Alert */}
                {modalError && (
                    <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                        {modalError}
                    </Alert>
                )}

                {selectedApproval && (
                    <>
                        {/* Employee Info */}
                        <div className="mb-3">
                            <strong>Employee:</strong> {selectedApproval.loan_details?.employee_full_name}
                            <br />
                            <small className="text-muted">ID: {selectedApproval.loan_details?.employee_id}</small>
                        </div>

                        {/* Loan Amount */}
                        <Form.Group className="mb-3">
                            <Form.Label className="fw-bold">
                                Loan Amount <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="number"
                                step="0.01"
                                value={editFormData.loan_amount}
                                onChange={(e) => setEditFormData({
 ...editFormData,
loan_amount: e.target.value 
})}
                                placeholder="Enter loan amount"
                                required
                            />
                        </Form.Group>

                        {/* Loan Date */}
                        <Form.Group className="mb-3">
                            <Form.Label className="fw-bold">
                                Loan Date <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="date"
                                value={editFormData.loan_date}
                                onChange={(e) => setEditFormData({
 ...editFormData,
loan_date: e.target.value 
})}
                                required
                            />
                        </Form.Group>

                        {/* Remarks */}
                        <Form.Group className="mb-3">
                            <Form.Label className="fw-bold">Remarks</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                value={editFormData.remarks}
                                onChange={(e) => setEditFormData({
 ...editFormData,
remarks: e.target.value 
})}
                                placeholder="Additional remarks"
                            />
                        </Form.Group>
                    </>
                )}
            </Modal.Body>

            {/* Footer */}
            <Modal.Footer>
                <AppButton variant="secondary" onClick={onHide} disabled={submitting}>
                    Cancel
                </AppButton>
                <AppButton
                    variant="primary"
                    onClick={onSubmit}
                    disabled={submitting || !editFormData.loan_amount || !editFormData.loan_date}
                >
                    {submitting ? (
                        <>
                            <Spinner animation="border" size="sm" className="me-2" />
                            Updating...
                        </>
                    ) : (
                        <>
                            <IconifyIcon icon="solar:diskette-bold-duotone" className="me-2" />
                            Update
                        </>
                    )}
                </AppButton>
            </Modal.Footer>
        </Modal>
    );
};

export default EditModal;