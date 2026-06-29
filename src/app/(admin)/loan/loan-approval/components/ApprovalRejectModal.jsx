'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Modal, Alert, Card, CardBody, Row, Col, Table, Badge, Form, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';

/**
 * ApprovalRejectModal Component
 * Modal for approving or rejecting loan requests
 */
const ApprovalRejectModal = ({
    show,
    onHide,
    action,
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
                    <IconifyIcon
                        icon={action === 'approve' ? 'solar:check-circle-bold-duotone' : 'solar:close-circle-bold-duotone'}
                        className="me-2"
                    />
                    {action === 'approve' ? 'Approve' : 'Reject'} Loan Request
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {/* Error Alert */}
                {modalError && (
                    <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                        {modalError}
                    </Alert>
                )}

                {/* Loan Information */}
                {selectedApproval && (
                    <div className="mb-4">
                        <h6 className="mb-3">Loan Request Information</h6>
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
                                                    <td className="fw-bold">Company:</td>
                                                    <td>{selectedApproval.company_name}</td>
                                                </tr>
                                                <tr>
                                                    <td className="fw-bold">Layer:</td>
                                                    <td>
                                                        <Badge bg="primary">
                                                            Layer {selectedApproval.layer_order}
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
                                                    <td className="fw-bold" style={{ width: '50%' }}>Loan Amount:</td>
                                                    <td className="text-success fw-bold">
                                                        ৳{formatCurrency(selectedApproval.loan_details?.loan_amount)}
                                                    </td>
                                                </tr>
                                                <tr>
                                                    <td className="fw-bold">Loan Date:</td>
                                                    <td>{selectedApproval.loan_details?.loan_date}</td>
                                                </tr>
                                                <tr>
                                                    <td className="fw-bold">Total Paid:</td>
                                                    <td>৳{formatCurrency(selectedApproval.loan_details?.total_paid)}</td>
                                                </tr>
                                                <tr>
                                                    <td className="fw-bold">Remaining:</td>
                                                    <td className="text-warning fw-bold">
                                                        ৳{formatCurrency(selectedApproval.loan_details?.remaining_balance)}
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </Table>
                                    </Col>
                                </Row>

                                {/* Remarks */}
                                {selectedApproval.loan_details?.remarks && (
                                    <div className="mt-3 pt-3 border-top">
                                        <strong>Remarks:</strong>
                                        <p className="mt-2 mb-0">{selectedApproval.loan_details.remarks}</p>
                                    </div>
                                )}
                            </CardBody>
                        </Card>
                    </div>
                )}

                {/* Comments Input */}
                <Form.Group className="mb-3">
                    <Form.Label className="fw-bold">
                        {action === 'approve' ? 'Approval Comments' : 'Rejection Reason'}
                        {action === 'reject' && <span className="text-danger"> *</span>}
                    </Form.Label>
                    <Form.Control
                        as="textarea"
                        rows={4}
                        value={comments}
                        onChange={(e) => setComments(e.target.value)}
                        placeholder={
                            action === 'reject'
                                ? 'Please provide a reason for rejection'
                                : 'Optional comments about this approval'
                        }
                        required={action === 'reject'}
                    />
                    <Form.Text className="text-muted">
                        {action === 'approve'
                            ? 'Optional: Add any comments or notes about this approval'
                            : 'Required: Explain why this request is being rejected'}
                    </Form.Text>
                </Form.Group>

                {/* Info/Warning Alert */}
                {action === 'approve' && (
                    <Alert variant="info">
                        <IconifyIcon icon="solar:info-circle-bold-duotone" className="me-2" />
                        <strong>Note:</strong> Approving this request will move it to the next stage in the approval workflow.
                    </Alert>
                )}

                {action === 'reject' && (
                    <Alert variant="warning">
                        <IconifyIcon icon="solar:danger-triangle-bold-duotone" className="me-2" />
                        <strong>Warning:</strong> Rejecting this request will stop the approval process and the employee will need to create a new request.
                    </Alert>
                )}
            </Modal.Body>

            {/* Footer */}
            <Modal.Footer>
                <AppButton variant="secondary" onClick={onHide} disabled={submitting}>
                    Cancel
                </AppButton>
                <AppButton
                    variant={action === 'approve' ? 'success' : 'danger'}
                    onClick={onSubmit}
                    disabled={submitting || (action === 'reject' && !comments.trim())}
                >
                    {submitting ? (
                        <>
                            <Spinner animation="border" size="sm" className="me-2" />
                            Processing...
                        </>
                    ) : (
                        <>
                            <IconifyIcon
                                icon={action === 'approve' ? 'solar:check-circle-bold-duotone' : 'solar:close-circle-bold-duotone'}
                                className="me-2"
                            />
                            {action === 'approve' ? 'Approve Request' : 'Reject Request'}
                        </>
                    )}
                </AppButton>
            </Modal.Footer>
        </Modal>
    );
};

export default ApprovalRejectModal;