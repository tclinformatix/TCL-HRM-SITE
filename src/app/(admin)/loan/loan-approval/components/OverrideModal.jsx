'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Modal, Alert, Card, CardBody, Row, Col, Table, Badge, Form, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';

/**
 * OverrideModal Component
 * Modal for overriding loan approval status
 */
const OverrideModal = ({
    show,
    onHide,
    overrideAction,
    selectedApproval,
    comments,
    setComments,
    modalError,
    setModalError,
    submitting,
    onSubmit,
    formatCurrency,
    getStatusBadge
}) => {
    return (
        <Modal show={show} onHide={onHide} size="lg" centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:shield-check-bold-duotone" className="me-2" />
                    Override Loan Request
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
                        {/* Warning Alert */}
                        <Alert variant="warning">
                            <IconifyIcon icon="solar:danger-triangle-bold-duotone" className="me-2" />
                            <strong>Override Action:</strong> You are about to {overrideAction === 'approve' ? 'approve' : 'reject'} this request regardless of its current status.
                        </Alert>

                        {/* Request Information */}
                        <div className="mb-4">
                            <h6 className="mb-3">Request Information</h6>
                            <Card className="border">
                                <CardBody>
                                    <Row>
                                        {/* Left Column */}
                                        <Col md={6}>
                                            <Table size="sm" borderless>
                                                <tbody>
                                                    <tr>
                                                        <td className="fw-bold" style={{ width: '50%' }}>Employee:</td>
                                                        <td>{selectedApproval.loan_details?.employee_full_name}</td>
                                                    </tr>
                                                    <tr>
                                                        <td className="fw-bold">Employee ID:</td>
                                                        <td>{selectedApproval.loan_details?.employee_id}</td>
                                                    </tr>
                                                    <tr>
                                                        <td className="fw-bold">Current Status:</td>
                                                        <td>
                                                            <Badge bg={getStatusBadge(selectedApproval.status)}>
                                                                {selectedApproval.status}
                                                            </Badge>
                                                        </td>
                                                    </tr>
                                                </tbody>
                                            </Table>
                                        </Col>

                                        {/* Right Column */}
                                        <Col md={6}>
                                            <Table size="sm" borderless>
                                                <tbody>
                                                    <tr>
                                                        <td className="fw-bold" style={{ width: '50%' }}>Amount:</td>
                                                        <td className="text-success fw-bold">
                                                            ৳{formatCurrency(selectedApproval.loan_details?.loan_amount)}
                                                        </td>
                                                    </tr>
                                                    <tr>
                                                        <td className="fw-bold">Date:</td>
                                                        <td>{selectedApproval.loan_details?.loan_date}</td>
                                                    </tr>
                                                    <tr>
                                                        <td className="fw-bold">Override Action:</td>
                                                        <td>
                                                            <Badge bg={overrideAction === 'approve' ? 'success' : 'danger'}>
                                                                {overrideAction === 'approve' ? 'APPROVE' : 'REJECT'}
                                                            </Badge>
                                                        </td>
                                                    </tr>
                                                </tbody>
                                            </Table>
                                        </Col>
                                    </Row>
                                </CardBody>
                            </Card>
                        </div>

                        {/* Comments Input */}
                        <Form.Group className="mb-3">
                            <Form.Label className="fw-bold">
                                Override Comments <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={4}
                                value={comments}
                                onChange={(e) => setComments(e.target.value)}
                                placeholder="Please provide detailed comments for this override action"
                                required
                            />
                            <Form.Text className="text-muted">
                                Required: Explain why you are overriding the current status
                            </Form.Text>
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
                    variant={overrideAction === 'approve' ? 'success' : 'danger'}
                    onClick={onSubmit}
                    disabled={submitting || !comments.trim()}
                >
                    {submitting ? (
                        <>
                            <Spinner animation="border" size="sm" className="me-2" />
                            Processing...
                        </>
                    ) : (
                        <>
                            <IconifyIcon icon="solar:shield-check-bold-duotone" className="me-2" />
                            {overrideAction === 'approve' ? 'Override & Approve' : 'Override & Reject'}
                        </>
                    )}
                </AppButton>
            </Modal.Footer>
        </Modal>
    );
};

export default OverrideModal;