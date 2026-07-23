import React from 'react';
import { Row, Col, Card, CardHeader, CardBody, Table, Badge, ProgressBar } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const formatDate = (dateString) => {
    if (!dateString) return '—';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
};

const formatCurrency = (amount) => {
    if (amount === undefined || amount === null || amount === '') return '৳0.00';
    return `৳${parseFloat(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const getStatusColor = (status) => {
    const statusColors = {
        'PENDING': 'warning',
        'APPROVED': 'info',
        'PAID': 'primary',
        'RECOVERED': 'success',
        'REJECTED': 'danger',
        'CANCELLED': 'secondary'
    };
    return statusColors[status] || 'secondary';
};

const SalaryAdvanceDetailModal = ({
    show,
    onHide,
    selectedAdvance = null,
    companies = []
}) => {
    if (!selectedAdvance) return null;

    const progress = ((selectedAdvance.total_recovered / selectedAdvance.advance_amount) * 100) || 0;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Salary Advance Details"
            size="lg"
            submitLabel="Close"
            onSubmit={onHide}
            showSubmit={false}
            cancelLabel="Close"
        >
            {/* Employee and Advance Information */}
            <Row className="mb-4">
                <Col md={6}>
                    <Card className="h-100 border">
                        <CardHeader className="bg-light py-2">
                            <h6 className="mb-0">
                                <IconifyIcon icon="solar:user-id-bold-duotone" className="me-2" />
                                Employee Information
                            </h6>
                        </CardHeader>
                        <CardBody className="p-3">
                            <Table size="sm" bordered className="mb-0">
                                <tbody>
                                    <tr>
                                        <td className="fw-bold bg-light" style={{ width: '40%' }}>Name</td>
                                        <td>{selectedAdvance.employee_full_name}</td>
                                    </tr>
                                    <tr>
                                        <td className="fw-bold bg-light">Employee ID</td>
                                        <td>{selectedAdvance.employee}</td>
                                    </tr>
                                    <tr>
                                        <td className="fw-bold bg-light">Company</td>
                                        <td>{companies.find(c => String(c.id) === String(selectedAdvance.company))?.name || 'N/A'}</td>
                                    </tr>
                                </tbody>
                            </Table>
                        </CardBody>
                    </Card>
                </Col>
                <Col md={6}>
                    <Card className="h-100 border">
                        <CardHeader className="bg-light py-2">
                            <h6 className="mb-0">
                                <IconifyIcon icon="solar:wallet-money-bold-duotone" className="me-2" />
                                Advance Details
                            </h6>
                        </CardHeader>
                        <CardBody className="p-3">
                            <Table size="sm" bordered className="mb-0">
                                <tbody>
                                    <tr>
                                        <td className="fw-bold bg-light" style={{ width: '40%' }}>Amount</td>
                                        <td className="text-success fw-bold">{formatCurrency(selectedAdvance.advance_amount)}</td>
                                    </tr>
                                    <tr>
                                        <td className="fw-bold bg-light">Advance Date</td>
                                        <td>{formatDate(selectedAdvance.advance_date)}</td>
                                    </tr>
                                    <tr>
                                        <td className="fw-bold bg-light">Total Recovered</td>
                                        <td>{formatCurrency(selectedAdvance.total_recovered)}</td>
                                    </tr>
                                    <tr>
                                        <td className="fw-bold bg-light">Remaining</td>
                                        <td className="text-warning fw-bold">{formatCurrency(selectedAdvance.remaining_balance)}</td>
                                    </tr>
                                    <tr>
                                        <td className="fw-bold bg-light">Status</td>
                                        <td>
                                            <Badge bg={getStatusColor(selectedAdvance.status)}>
                                                {selectedAdvance.status}
                                            </Badge>
                                        </td>
                                    </tr>
                                </tbody>
                            </Table>
                        </CardBody>
                    </Card>
                </Col>
            </Row>

            {/* Recovery Information */}
            <Row className="mb-4">
                <Col md={12}>
                    <Card className="border">
                        <CardHeader className="bg-light py-2">
                            <h6 className="mb-0">
                                <IconifyIcon icon="solar:chart-2-bold-duotone" className="me-2" />
                                Recovery Information
                            </h6>
                        </CardHeader>
                        <CardBody className="p-3">
                            <Row>
                                <Col md={4}>
                                    <div className="mb-2">
                                        <strong>Recovery Period:</strong> {selectedAdvance.recovery_period_name}
                                    </div>
                                </Col>
                                <Col md={4}>
                                    <div className="mb-2">
                                        <strong>Total Installments:</strong> {selectedAdvance.recovery_installments}
                                    </div>
                                </Col>
                                <Col md={4}>
                                    <div className="mb-2">
                                        <strong>Installment Amount:</strong> {formatCurrency(selectedAdvance.installment_amount)}
                                    </div>
                                </Col>
                            </Row>
                            <div className="mt-3">
                                <div className="d-flex justify-content-between mb-2 fs-13">
                                    <span>Recovery Progress</span>
                                    <span className="fw-bold">
                                        {progress.toFixed(1)}%
                                    </span>
                                </div>
                                <ProgressBar
                                    now={progress}
                                    style={{ height: '10px' }}
                                    variant={selectedAdvance.remaining_balance === 0 ? 'success' : 'info'}
                                />
                            </div>
                        </CardBody>
                    </Card>
                </Col>
            </Row>

            {/* Reason and Remarks */}
            {(selectedAdvance.reason || selectedAdvance.remarks) && (
                <Row className="mb-4">
                    <Col md={12}>
                        <Card className="border">
                            <CardHeader className="bg-light py-2">
                                <h6 className="mb-0">
                                    <IconifyIcon icon="solar:document-text-bold-duotone" className="me-2" />
                                    Additional Information
                                </h6>
                            </CardHeader>
                            <CardBody className="p-3">
                                {selectedAdvance.reason && (
                                    <div className="mb-3">
                                        <h6 className="text-primary font-14 fw-semibold">Reason for Advance:</h6>
                                        <p className="mb-0 bg-light p-2 rounded text-secondary fs-13">{selectedAdvance.reason}</p>
                                    </div>
                                )}
                                {selectedAdvance.remarks && (
                                    <div>
                                        <h6 className="text-primary font-14 fw-semibold">Remarks:</h6>
                                        <p className="mb-0 bg-light p-2 rounded text-secondary fs-13">{selectedAdvance.remarks}</p>
                                    </div>
                                )}
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            )}

            {/* Approval Layers */}
            {selectedAdvance.approvals && selectedAdvance.approvals.length > 0 && (
                <Row className="mb-4">
                    <Col md={12}>
                        <Card className="border">
                            <CardHeader className="bg-light py-2">
                                <h6 className="mb-0">
                                    <IconifyIcon icon="solar:layers-minimalistic-broken" className="me-2" />
                                    Approval Workflow
                                </h6>
                            </CardHeader>
                            <CardBody className="p-3">
                                <div className="table-responsive">
                                    <Table bordered hover className="mb-0">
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
                                            {selectedAdvance.approvals.map((layer, idx) => (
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
            {selectedAdvance.comments && Object.keys(selectedAdvance.comments).length > 0 && (
                <Row className="mb-4">
                    <Col md={12}>
                        <Card className="border">
                            <CardHeader className="bg-light py-2">
                                <h6 className="mb-0">
                                    <IconifyIcon icon="solar:chat-line-broken" className="me-2" />
                                    Comments History
                                </h6>
                            </CardHeader>
                            <CardBody className="p-3">
                                {Object.entries(selectedAdvance.comments).map(([timestamp, comment], idx) => (
                                    <div key={idx} className="mb-3 pb-3 border-bottom last-border-none">
                                        <small className="text-muted d-block mb-1">
                                            <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                                            {timestamp}
                                        </small>
                                        <div className="bg-light p-2 rounded text-secondary fs-13">{comment}</div>
                                    </div>
                                ))}
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            )}

            {/* Legacy approval info (fallback) */}
            {(selectedAdvance.approved_by_name || selectedAdvance.approved_at) && (
                <Row>
                    <Col md={12}>
                        <Card className="border">
                            <CardHeader className="bg-light py-2">
                                <h6 className="mb-0">
                                    <IconifyIcon icon="solar:check-circle-bold-duotone" className="me-2" />
                                    Approval Information
                                </h6>
                            </CardHeader>
                            <CardBody className="p-3">
                                {selectedAdvance.approved_by_name && (
                                    <div className="mb-2">
                                        <strong>Approved By:</strong> {selectedAdvance.approved_by_name}
                                    </div>
                                )}
                                {selectedAdvance.approved_at && (
                                    <div className="mb-2">
                                        <strong>Approved At:</strong> {new Date(selectedAdvance.approved_at).toLocaleString()}
                                    </div>
                                )}
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            )}
        </AppModal>
    );
};

export default SalaryAdvanceDetailModal;
