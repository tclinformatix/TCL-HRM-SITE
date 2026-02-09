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
        <Modal show={show} onHide={onHide} size="xl" scrollable centered>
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
                                            {/* ✅ FIXED: Use employee_name string */}
                                            <td>{selectedLoan.employee_name || 'N/A'}</td>
                                        </tr>
                                        <tr>
                                            <td className="fw-bold bg-light">Employee ID</td>
                                            <td>{selectedLoan.employee}</td>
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
                                            {/* ✅ FIXED: Use loan_type_name string */}
                                            <td>{selectedLoan.loan_type_name || selectedLoan.loan_type?.loan_name}</td>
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
                                    <p className="mb-0 bg-light p-3 rounded" style={{ whiteSpace: 'pre-wrap' }}>
                                        {selectedLoan.remarks}
                                    </p>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* ✅ NEW: Approval Hierarchy */}
                {selectedLoan.approvals && selectedLoan.approvals.length > 0 && (
                    <Row className="mb-4">
                        <Col md={12}>
                            <Card className="border">
                                <CardHeader className="bg-light">
                                    <h6 className="mb-0">
                                        <IconifyIcon icon="solar:layers-minimalistic-broken" className="me-2" />
                                        Approval Hierarchy
                                    </h6>
                                </CardHeader>
                                <CardBody>
                                    {/* Progress Indicator */}
                                    <div className="mb-4">
                                        <div className="d-flex justify-content-between mb-2">
                                            {selectedLoan.approvals
                                                .sort((a, b) => a.layer_order - b.layer_order)
                                                .map((layer, index) => (
                                                    <div key={index} className="text-center" style={{ flex: 1 }}>
                                                        <Badge 
                                                            bg={
                                                                layer.layer_status === 'Approved' ? 'success' : 
                                                                layer.layer_status === 'Rejected' ? 'danger' : 
                                                                'warning'
                                                            }
                                                            className="mb-1"
                                                        >
                                                            {layer.layer_name}
                                                        </Badge>
                                                    </div>
                                                ))}
                                        </div>
                                        <ProgressBar className="mb-2" style={{ height: '8px' }}>
                                            {selectedLoan.approvals
                                                .filter(l => l.layer_status === 'Approved')
                                                .map((_, index) => (
                                                    <ProgressBar
                                                        key={index}
                                                        variant="success"
                                                        now={100 / selectedLoan.approvals.length}
                                                    />
                                                ))}
                                        </ProgressBar>
                                        <div className="text-center">
                                            <small className="text-muted">
                                                {selectedLoan.approvals.filter(l => l.layer_status === 'Approved').length} of{' '}
                                                {selectedLoan.approvals.length} layers approved
                                            </small>
                                        </div>
                                    </div>

                                    {/* Layer Details */}
                                    {selectedLoan.approvals
                                        .sort((a, b) => a.layer_order - b.layer_order)
                                        .map((layer, index) => (
                                            <Card key={index} className="mb-2 border">
                                                <CardBody className="p-3">
                                                    <div className="d-flex justify-content-between align-items-start">
                                                        <div className="flex-grow-1">
                                                            <div className="d-flex align-items-center mb-2">
                                                                <h6 className="mb-0 me-3">{layer.layer_name}</h6>
                                                                <Badge 
                                                                    bg={
                                                                        layer.layer_status === 'Approved' ? 'success' : 
                                                                        layer.layer_status === 'Rejected' ? 'danger' : 
                                                                        'warning'
                                                                    }
                                                                >
                                                                    {layer.layer_status}
                                                                </Badge>
                                                            </div>

                                                            <div className="mb-2">
                                                                <small className="text-muted d-block">Approver(s):</small>
                                                                <div>
                                                                    {layer.all_signatories?.map((sig, idx) => (
                                                                        <div key={idx} className="ms-2">
                                                                            <small>
                                                                                • {sig.employee_name} ({sig.employee_id}) - {sig.designation}
                                                                            </small>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            </div>

                                                            {layer.action_by && (
                                                                <div className="mb-2">
                                                                    <small className="text-muted d-block">Action By:</small>
                                                                    <strong>
                                                                        {layer.action_by.employee_name} ({layer.action_by.employee_id})
                                                                    </strong>
                                                                </div>
                                                            )}

                                                            {layer.action_date && (
                                                                <div className="mb-2">
                                                                    <small className="text-muted d-block">Action Date:</small>
                                                                    <strong>{formatDate(layer.action_date)}</strong>
                                                                </div>
                                                            )}

                                                            {/* Comments */}
                                                            {layer.comments && Object.keys(layer.comments).length > 0 && (
                                                                <div className="mt-2">
                                                                    <small className="text-muted d-block mb-1">Comments:</small>
                                                                    <div className="bg-light p-2 rounded">
                                                                        {typeof layer.comments === 'string' ? (
                                                                            <small>{layer.comments}</small>
                                                                        ) : (
                                                                            Object.entries(layer.comments).map(([key, value], idx) => (
                                                                                <div key={idx} className="mb-1">
                                                                                    <small className="text-muted">{key}:</small>
                                                                                    <div><small>{value}</small></div>
                                                                                </div>
                                                                            ))
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </CardBody>
                                            </Card>
                                        ))}
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Timeline */}
                <Row>
                    <Col md={12}>
                        <Card className="border">
                            <CardHeader className="bg-light">
                                <h6 className="mb-0">
                                    <IconifyIcon icon="solar:clock-circle-broken" className="me-2" />
                                    Timeline
                                </h6>
                            </CardHeader>
                            <CardBody>
                                <Row>
                                    <Col md={4}>
                                        <div className="mb-2">
                                            <small className="text-muted d-block">Created At</small>
                                            <strong>{formatDate(selectedLoan.created_at)}</strong>
                                        </div>
                                    </Col>
                                    {selectedLoan.updated_at && (
                                        <Col md={4}>
                                            <div className="mb-2">
                                                <small className="text-muted d-block">Last Updated</small>
                                                <strong>{formatDate(selectedLoan.updated_at)}</strong>
                                            </div>
                                        </Col>
                                    )}
                                    {selectedLoan.approved_at && (
                                        <Col md={4}>
                                            <div className="mb-2">
                                                <small className="text-muted d-block">Approved At</small>
                                                <strong>{formatDate(selectedLoan.approved_at)}</strong>
                                            </div>
                                        </Col>
                                    )}
                                </Row>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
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