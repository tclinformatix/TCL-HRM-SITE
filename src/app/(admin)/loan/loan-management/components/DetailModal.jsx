'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Modal, Card, CardBody, CardHeader, Row, Col, Table, Badge, Button, ProgressBar } from 'react-bootstrap';

/**
 * DetailModal Component
 * Modal for viewing detailed loan information including approval workflow
 */
const DetailModal = ({
    show,
    onHide,
    selectedLoan,
    companies,
    loanTypes,
    formatCurrency,
    formatDate,
    getStatusColor
}) => {
    if (!selectedLoan) return null;

    return (
        <Modal show={show} onHide={onHide} size="xl" centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                    Loan Details
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {/* Employee and Loan Information */}
                <Row className="mb-4">
                    <Col md={6}>
                        <Card className="h-100 border">
                            <CardHeader className="bg-light">
                                <h6 className="mb-0">
                                    <IconifyIcon icon="solar:user-id-bold-duotone" className="me-2" />
                                    Employee Information
                                </h6>
                            </CardHeader>
                            <CardBody>
                                <Table size="sm" bordered>
                                    <tbody>
                                        <tr>
                                            <td className="fw-bold bg-light" style={{ width: '40%' }}>Name</td>
                                            <td>
                                                {selectedLoan.employee?.employee_first_name} {selectedLoan.employee?.employee_last_name}
                                            </td>
                                        </tr>
                                        <tr>
                                            <td className="fw-bold bg-light">Employee ID</td>
                                            <td>{selectedLoan.employee?.employee_id}</td>
                                        </tr>
                                        <tr>
                                            <td className="fw-bold bg-light">Company</td>
                                            <td>
                                                {companies.find(c => c.id === selectedLoan.company)?.name || 'N/A'}
                                            </td>
                                        </tr>
                                    </tbody>
                                </Table>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={6}>
                        <Card className="h-100 border">
                            <CardHeader className="bg-light">
                                <h6 className="mb-0">
                                    <IconifyIcon icon="solar:wallet-money-bold-duotone" className="me-2" />
                                    Loan Details
                                </h6>
                            </CardHeader>
                            <CardBody>
                                <Table size="sm" bordered>
                                    <tbody>
                                        <tr>
                                            <td className="fw-bold bg-light" style={{ width: '40%' }}>Loan Type</td>
                                            <td>{selectedLoan.loan_type?.loan_name}</td>
                                        </tr>
                                        <tr>
                                            <td className="fw-bold bg-light">Amount</td>
                                            <td className="text-success fw-bold">{formatCurrency(selectedLoan.loan_amount)}</td>
                                        </tr>
                                        <tr>
                                            <td className="fw-bold bg-light">Interest Rate</td>
                                            <td>{selectedLoan.interest_rate}%</td>
                                        </tr>
                                        <tr>
                                            <td className="fw-bold bg-light">Loan Date</td>
                                            <td>{formatDate(selectedLoan.loan_date)}</td>
                                        </tr>
                                        <tr>
                                            <td className="fw-bold bg-light">Status</td>
                                            <td>
                                                <Badge bg={getStatusColor(selectedLoan.status)}>
                                                    {selectedLoan.status}
                                                </Badge>
                                            </td>
                                        </tr>
                                    </tbody>
                                </Table>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Repayment Information */}
                <Row className="mb-4">
                    <Col md={12}>
                        <Card className="border">
                            <CardHeader className="bg-light">
                                <h6 className="mb-0">
                                    <IconifyIcon icon="solar:chart-2-bold-duotone" className="me-2" />
                                    Repayment Information
                                </h6>
                            </CardHeader>
                            <CardBody>
                                <Row>
                                    <Col md={3}>
                                        <div className="mb-2">
                                            <strong>Repayment Start:</strong> {formatDate(selectedLoan.repayment_start_date)}
                                        </div>
                                    </Col>
                                    <Col md={3}>
                                        <div className="mb-2">
                                            <strong>Total Installments:</strong> {selectedLoan.total_installments}
                                        </div>
                                    </Col>
                                    <Col md={3}>
                                        <div className="mb-2">
                                            <strong>Installment Amount:</strong> {formatCurrency(selectedLoan.installment_amount)}
                                        </div>
                                    </Col>
                                    <Col md={3}>
                                        <div className="mb-2">
                                            <strong>Total Paid:</strong> {formatCurrency(selectedLoan.total_paid)}
                                        </div>
                                    </Col>
                                </Row>
                                <div className="mt-3">
                                    <div className="d-flex justify-content-between mb-2">
                                        <span>Repayment Progress</span>
                                        <span className="fw-bold">
                                            {selectedLoan.loan_amount > 0 
                                                ? ((selectedLoan.total_paid / selectedLoan.loan_amount) * 100).toFixed(1) 
                                                : 0}%
                                        </span>
                                    </div>
                                    <ProgressBar
                                        now={selectedLoan.loan_amount > 0 
                                            ? ((selectedLoan.total_paid / selectedLoan.loan_amount) * 100) 
                                            : 0}
                                        style={{ height: '10px' }}
                                        variant={selectedLoan.remaining_balance === 0 ? 'success' : 'info'}
                                    />
                                    <div className="d-flex justify-content-between mt-2">
                                        <small className="text-muted">Paid: {formatCurrency(selectedLoan.total_paid)}</small>
                                        <small className="text-warning fw-bold">
                                            Remaining: {formatCurrency(selectedLoan.remaining_balance)}
                                        </small>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Remarks */}
                {selectedLoan.remarks && (
                    <Row className="mb-4">
                        <Col md={12}>
                            <Card className="border-info">
                                <CardHeader className="bg-light">
                                    <h6 className="mb-0">
                                        <IconifyIcon icon="solar:document-text-bold-duotone" className="me-2" />
                                        Remarks
                                    </h6>
                                </CardHeader>
                                <CardBody>
                                    <p className="mb-0 bg-light p-3 rounded">{selectedLoan.remarks}</p>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Approval Layers */}
                {selectedLoan.approvals && selectedLoan.approvals.length > 0 && (
                    <Row className="mb-4">
                        <Col md={12}>
                            <Card className="border">
                                <CardHeader className="bg-light">
                                    <h6 className="mb-0">
                                        <IconifyIcon icon="solar:layers-minimalistic-broken" className="me-2" />
                                        Approval Workflow
                                    </h6>
                                </CardHeader>
                                <CardBody>
                                    <div className="table-responsive">
                                        <Table bordered hover responsive>
                                            <thead className="bg-light">
                                                <tr>
                                                    <th>Layer</th>
                                                    <th>Type</th>
                                                    <th>Signatories</th>
                                                    <th>Status</th>
                                                    <th>Action By</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {selectedLoan.approvals.map((layer, idx) => (
                                                    <tr key={idx}>
                                                        <td>
                                                            <Badge bg="primary">{layer.layer_name}</Badge>
                                                        </td>
                                                        <td>
                                                            <small>{layer.layer_type}</small>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-wrap gap-1">
                                                                {layer.all_signatories?.slice(0, 2).map((sig, sigIdx) => (
                                                                    <Badge key={sigIdx} bg="info" className="me-1">
                                                                        {sig.employee_name}
                                                                    </Badge>
                                                                ))}
                                                                {layer.all_signatories?.length > 2 && (
                                                                    <Badge bg="secondary">
                                                                        +{layer.all_signatories.length - 2} more
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                            <small className="text-muted d-block mt-1">
                                                                Total: {layer.total_signatories}
                                                            </small>
                                                        </td>
                                                        <td>
                                                            <Badge bg={getStatusColor(layer.layer_status)}>
                                                                {layer.layer_status}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <div className="fw-medium">
                                                                    {layer.action_by?.employee_name || 'Pending'}
                                                                </div>
                                                                {layer.action_by?.employee_id && (
                                                                    <small className="text-muted">
                                                                        ID: {layer.action_by.employee_id}
                                                                    </small>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Comments History */}
                {selectedLoan.comments && Object.keys(selectedLoan.comments).length > 0 && (
                    <Row className="mb-4">
                        <Col md={12}>
                            <Card className="border">
                                <CardHeader className="bg-light">
                                    <h6 className="mb-0">
                                        <IconifyIcon icon="solar:chat-line-broken" className="me-2" />
                                        Comments History
                                    </h6>
                                </CardHeader>
                                <CardBody>
                                    {Object.entries(selectedLoan.comments).map(([timestamp, comment], idx) => (
                                        <div key={idx} className="mb-3 pb-3 border-bottom">
                                            <small className="text-muted d-block mb-1">
                                                <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                                                {timestamp}
                                            </small>
                                            <div className="bg-light p-2 rounded">{comment}</div>
                                        </div>
                                    ))}
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Approval Information */}
                {(selectedLoan.approved_by || selectedLoan.approved_at) && (
                    <Row>
                        <Col md={12}>
                            <Card className="border">
                                <CardHeader className="bg-light">
                                    <h6 className="mb-0">
                                        <IconifyIcon icon="solar:check-circle-bold-duotone" className="me-2" />
                                        Approval Information
                                    </h6>
                                </CardHeader>
                                <CardBody>
                                    {selectedLoan.approved_by && (
                                        <div className="mb-2">
                                            <strong>Approved By:</strong> {selectedLoan.approved_by.employee_first_name} {selectedLoan.approved_by.employee_last_name} ({selectedLoan.approved_by.employee_id})
                                        </div>
                                    )}
                                    {selectedLoan.approved_at && (
                                        <div className="mb-2">
                                            <strong>Approved At:</strong> {new Date(selectedLoan.approved_at).toLocaleString()}
                                        </div>
                                    )}
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}
            </Modal.Body>
            <Modal.Footer>
                <Button variant="secondary" onClick={onHide}>
                    Close
                </Button>
            </Modal.Footer>
        </Modal>
    );
};

export default DetailModal;