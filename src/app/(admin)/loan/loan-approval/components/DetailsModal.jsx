'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Modal, Card, CardBody, Row, Col, Table, Badge } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';

/**
 * DetailsModal Component
 * Modal for viewing detailed loan approval information
 */
const DetailsModal = ({
    show,
    onHide,
    selectedApproval,
    approvalPermissions,
    uiPermissions,
    formatCurrency,
    getStatusBadge,
    onEdit,
    onApprove,
    onReject,
    onOverride
}) => {
    if (!selectedApproval) return null;

    const currentStatus = (selectedApproval.loan_details?.final_status || selectedApproval.status || '').toUpperCase();

    return (
        <Modal show={show} onHide={onHide} size="xl" centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:document-text-bold-duotone" className="me-2" />
                    Loan Request Details
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {/* Employee and Loan Information */}
                <Row className="mb-4">
                    {/* Employee Information */}
                    <Col md={6}>
                        <Card className="h-100 border">
                            <CardBody>
                                <h6 className="mb-3">
                                    <IconifyIcon icon="solar:user-id-bold-duotone" className="me-2" />
                                    Employee Information
                                </h6>
                                <Table size="sm" bordered>
                                    <tbody>
                                        <tr>
                                            <td className="fw-bold bg-light" style={{ width: '40%' }}>Name</td>
                                            <td>{selectedApproval.loan_details?.employee_full_name}</td>
                                        </tr>
                                        <tr>
                                            <td className="fw-bold bg-light">Employee ID</td>
                                            <td>{selectedApproval.loan_details?.employee_id}</td>
                                        </tr>
                                        <tr>
                                            <td className="fw-bold bg-light">Company</td>
                                            <td>{selectedApproval.company_name}</td>
                                        </tr>
                                    </tbody>
                                </Table>
                            </CardBody>
                        </Card>
                    </Col>

                    {/* Loan Details */}
                    <Col md={6}>
                        <Card className="h-100 border">
                            <CardBody>
                                <h6 className="mb-3">
                                    <IconifyIcon icon="solar:wallet-money-bold-duotone" className="me-2" />
                                    Loan Details
                                </h6>
                                <Table size="sm" bordered>
                                    <tbody>
                                        <tr>
                                            <td className="fw-bold bg-light" style={{ width: '40%' }}>Amount</td>
                                            <td className="text-success fw-bold">
                                                ৳{formatCurrency(selectedApproval.loan_details?.loan_amount)}
                                            </td>
                                        </tr>
                                        <tr>
                                            <td className="fw-bold bg-light">Loan Date</td>
                                            <td>{selectedApproval.loan_details?.loan_date}</td>
                                        </tr>
                                        <tr>
                                            <td className="fw-bold bg-light">Total Paid</td>
                                            <td>৳{formatCurrency(selectedApproval.loan_details?.total_paid)}</td>
                                        </tr>
                                        <tr>
                                            <td className="fw-bold bg-light">Remaining</td>
                                            <td className="text-warning fw-bold">
                                                ৳{formatCurrency(selectedApproval.loan_details?.remaining_balance)}
                                            </td>
                                        </tr>
                                        <tr>
                                            <td className="fw-bold bg-light">Status</td>
                                            <td>
                                                <Badge bg={getStatusBadge(selectedApproval.status_display)}>
                                                    {selectedApproval.status_display}
                                                </Badge>
                                            </td>
                                        </tr>
                                    </tbody>
                                </Table>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Remarks */}
                {selectedApproval.loan_details?.remarks && (
                    <Card className="mb-3 border-info">
                        <CardBody>
                            <h6 className="mb-3">
                                <IconifyIcon icon="solar:document-text-bold-duotone" className="me-2" />
                                Additional Information
                            </h6>
                            <div>
                                <strong className="text-primary">Remarks:</strong>
                                <p className="mt-2 mb-0 bg-light p-3 rounded">
                                    {selectedApproval.loan_details.remarks}
                                </p>
                            </div>
                        </CardBody>
                    </Card>
                )}

                {/* Approval Workflow */}
                {selectedApproval.approvals && selectedApproval.approvals.length > 0 && (
                    <Card className="mb-3 border">
                        <CardBody>
                            <h6 className="mb-3">
                                <IconifyIcon icon="solar:layers-minimalistic-broken" className="me-2" />
                                Approval Workflow
                            </h6>
                            <div className="table-responsive">
                                <Table size="sm" bordered hover>
                                    <thead className="bg-light">
                                        <tr>
                                            <th>Layer</th>
                                            <th>Type</th>
                                            <th>All Signatories</th>
                                            <th>Status</th>
                                            <th>Action By</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {selectedApproval.approvals.map((layer, idx) => (
                                            <tr key={idx}>
                                                <td>
                                                    <Badge bg="primary">{layer.layer_name}</Badge>
                                                </td>
                                                <td>
                                                    <small>{layer.layer_type}</small>
                                                </td>
                                                <td>
                                                    <div className="d-flex flex-wrap gap-1">
                                                        {layer.all_signatories?.map((sig, sigIdx) => (
                                                            <Badge key={sigIdx} bg="info" className="mb-1">
                                                                {sig.employee_name}
                                                                <br />
                                                                <small className="fw-normal">{sig.designation}</small>
                                                            </Badge>
                                                        ))}
                                                    </div>
                                                    <small className="text-muted d-block mt-1">
                                                        Total: {layer.total_signatories} signator{layer.total_signatories !== 1 ? 'ies' : 'y'}
                                                    </small>
                                                </td>
                                                <td>
                                                    <Badge bg={getStatusBadge(layer.layer_status)}>
                                                        {layer.layer_status}
                                                    </Badge>
                                                </td>
                                                <td>
                                                    <small>
                                                        {layer.action_by?.employee_name || 'Pending'} ({layer.action_by?.employee_id || '-'})
                                                    </small>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </div>
                        </CardBody>
                    </Card>
                )}

                {/* Comments History */}
                {selectedApproval.comments && typeof selectedApproval.comments === 'object' && Object.keys(selectedApproval.comments).length > 0 && (
                    <Card className="mb-3 border">
                        <CardBody>
                            <h6 className="mb-3">
                                <IconifyIcon icon="solar:chat-line-broken" className="me-2" />
                                Comments History
                            </h6>
                            <div className="bg-light p-3 rounded">
                                {Object.entries(selectedApproval.comments).map(([timestamp, comment], idx) => (
                                    <div 
                                        key={idx} 
                                        className={`mb-2 ${idx < Object.entries(selectedApproval.comments).length - 1 ? 'pb-2 border-bottom' : ''}`}
                                    >
                                        <small className="text-muted d-block mb-1">{timestamp}</small>
                                        <div>{comment}</div>
                                    </div>
                                ))}
                            </div>
                        </CardBody>
                    </Card>
                )}

                {/* Current Status Badge */}
                <div className="text-center mt-4">
                    <Badge bg={getStatusBadge(selectedApproval.status_display)} className="fs-5 px-4 py-2">
                        Current Status: {selectedApproval.status_display}
                    </Badge>
                </div>
            </Modal.Body>

            {/* Footer with Action Buttons */}
            <Modal.Footer>
                <AppButton variant="secondary" onClick={onHide}>
                    Close
                </AppButton>

                {/* Edit Button */}
                {(approvalPermissions[selectedApproval.id]?.canUpdate || approvalPermissions[selectedApproval.id]?.canOverride) && (
                    <AppButton
                        variant="info"
                        onClick={() => {
                            onHide();
                            onEdit(selectedApproval);
                        }}
                    >
                        <IconifyIcon icon="solar:pen-bold-duotone" className="me-2" />
                        Edit
                    </AppButton>
                )}

                {/* Normal Approve/Reject - when pending and it's your turn */}
                {selectedApproval.status === 'Pending' && selectedApproval.status_display === 'Pending' && approvalPermissions[selectedApproval.id]?.canApproveReject && (
                    <>
                        {uiPermissions.canApprove && (
                            <AppButton 
                                variant="success" 
                                onClick={() => { 
                                    onHide(); 
                                    onApprove(selectedApproval); 
                                }}
                            >
                                <IconifyIcon icon="solar:check-circle-bold-duotone" className="me-2" />
                                Approve
                            </AppButton>
                        )}
                        {uiPermissions.canReject && (
                            <AppButton 
                                variant="danger" 
                                onClick={() => { 
                                    onHide(); 
                                    onReject(selectedApproval); 
                                }}
                            >
                                <IconifyIcon icon="solar:close-circle-bold-duotone" className="me-2" />
                                Reject
                            </AppButton>
                        )}
                    </>
                )}

                {/* Override Buttons - for highest layer */}
                {approvalPermissions[selectedApproval.id]?.canOverride && !approvalPermissions[selectedApproval.id]?.canApproveReject && (
                    <>
                        {currentStatus !== 'APPROVED' && (
                            <AppButton 
                                variant="warning" 
                                onClick={() => { 
                                    onHide(); 
                                    onOverride(selectedApproval, 'approve'); 
                                }}
                            >
                                <IconifyIcon icon="solar:shield-check-bold-duotone" className="me-2" />
                                Override Approve
                            </AppButton>
                        )}
                        {currentStatus !== 'REJECTED' && (
                            <AppButton 
                                variant="outline-danger" 
                                onClick={() => { 
                                    onHide(); 
                                    onOverride(selectedApproval, 'reject'); 
                                }}
                            >
                                <IconifyIcon icon="solar:shield-warning-bold-duotone" className="me-2" />
                                Override Reject
                            </AppButton>
                        )}
                    </>
                )}
            </Modal.Footer>
        </Modal>
    );
};

export default DetailsModal;