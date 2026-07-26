import React from 'react';
import { Row, Col, Card, CardBody, Table, Badge, ProgressBar, Spinner } from 'react-bootstrap';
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

const SalaryAdvanceTableModal = ({
    show,
    onHide,
    tableData = null,
    tableLoading = false
}) => {
    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={
                <span className="d-flex align-items-center">
                    <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                    Salary Advance Report
                    {tableData?.filters?.employee_id && (
                        <Badge bg="info" className="ms-2 fs-12 fw-normal">Single Employee</Badge>
                    )}
                </span>
            }
            size="xl"
            showSubmit={false}
            cancelLabel="Close"
        >
            {tableLoading ? (
                <div className="text-center py-5">
                    <Spinner animation="border" variant="primary" />
                    <p className="mt-2 text-muted">Loading advance table data...</p>
                </div>
            ) : tableData ? (
                <>
                    {/* Summary Statistics */}
                    <Row className="mb-4">
                        <Col md={12}>
                            <Card className="border-0 bg-light">
                                <CardBody className="p-3">
                                    <h6 className="mb-3 font-14 fw-semibold text-dark">Summary Statistics</h6>
                                    <Row className="mt-3">
                                        <Col md={2} sm={4} className="mb-2">
                                            <div className="text-center">
                                                <h5 className="text-primary mb-1">{tableData.summary?.total_advances}</h5>
                                                <small className="text-muted">Total Advances</small>
                                            </div>
                                        </Col>
                                        <Col md={2} sm={4} className="mb-2">
                                            <div className="text-center">
                                                <h5 className="text-success mb-1">{formatCurrency(tableData.summary?.total_amount_taken)}</h5>
                                                <small className="text-muted">Total Amount</small>
                                            </div>
                                        </Col>
                                        <Col md={2} sm={4} className="mb-2">
                                            <div className="text-center">
                                                <h5 className="text-info mb-1">{formatCurrency(tableData.summary?.total_recovered)}</h5>
                                                <small className="text-muted">Total Recovered</small>
                                            </div>
                                        </Col>
                                        <Col md={2} sm={4} className="mb-2">
                                            <div className="text-center">
                                                <h5 className="text-warning mb-1">{formatCurrency(tableData.summary?.total_outstanding)}</h5>
                                                <small className="text-muted">Outstanding</small>
                                            </div>
                                        </Col>
                                        <Col md={2} sm={4} className="mb-2">
                                            <div className="text-center">
                                                <h5 className="text-secondary mb-1">{tableData.summary?.recovery_rate}%</h5>
                                                <small className="text-muted">Recovery Rate</small>
                                            </div>
                                        </Col>
                                    </Row>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>

                    {/* Status Breakdown */}
                    <Row className="mb-4">
                        <Col md={12}>
                            <Card className="border-0 bg-light">
                                <CardBody className="p-3">
                                    <h6 className="mb-3 font-14 fw-semibold text-dark">Status Breakdown</h6>
                                    <Row>
                                        {tableData.summary?.status_breakdown && Object.entries(tableData.summary.status_breakdown).map(([key, value]) => (
                                            <Col md={2} sm={4} className="mb-2 text-center" key={key}>
                                                <Badge bg={getStatusColor(key)} className="p-2 mb-2 fs-12">
                                                    {value.count}
                                                </Badge>
                                                <div>
                                                    <small className="text-muted fs-11">{value.name}</small>
                                                </div>
                                            </Col>
                                        ))}
                                        {(!tableData.summary?.status_breakdown || Object.keys(tableData.summary.status_breakdown).length === 0) && (
                                            <Col md={12}>
                                                <div className="text-center text-muted fs-13 py-2">
                                                    <em>No status breakdown data available</em>
                                                </div>
                                            </Col>
                                        )}
                                    </Row>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>

                    {/* Detailed Table */}
                    {tableData.advance_data && tableData.advance_data.length > 0 ? (
                        <div className="table-responsive" style={{ maxHeight: '500px', overflowY: 'auto' }}>
                            <Table striped hover size="sm" className="mb-0">
                                <thead className="bg-light sticky-top">
                                    <tr>
                                        <th>Employee</th>
                                        <th>Department</th>
                                        <th>Amount Taken</th>
                                        <th>Date</th>
                                        <th>Status</th>
                                        <th>Recovery Status</th>
                                        <th>Recovery %</th>
                                        <th>Installments</th>
                                        <th>Reason</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {tableData.advance_data.map((advance) => (
                                        <tr key={advance.advance_id}>
                                            <td>
                                                <div>
                                                    <div className="fw-medium">{advance.employee_name}</div>
                                                    <small className="text-muted">ID: {advance.employee_id}</small>
                                                </div>
                                            </td>
                                            <td>
                                                <small className="text-muted">{advance.department || '—'}</small>
                                            </td>
                                            <td className="fw-bold text-primary">
                                                {formatCurrency(advance.amount_taken)}
                                            </td>
                                            <td>
                                                <small>{formatDate(advance.advance_date)}</small>
                                            </td>
                                            <td>
                                                <Badge bg={getStatusColor(advance.status)} size="sm">
                                                    {advance.status_display}
                                                </Badge>
                                            </td>
                                            <td>
                                                <div>
                                                    <small className="text-muted fs-11">{advance.repayment_status}</small>
                                                    <div className="mt-1">
                                                        <ProgressBar
                                                            now={advance.recovery_percentage}
                                                            style={{ height: '4px' }}
                                                            variant={advance.recovery_percentage === 100 ? 'success' : 'info'}
                                                        />
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                <span className={`fw-bold fs-12 ${advance.recovery_percentage === 100 ? 'text-success' : 'text-info'}`}>
                                                    {advance.recovery_percentage}%
                                                </span>
                                            </td>
                                            <td>
                                                <div>
                                                    <small className="text-muted fs-11">
                                                        {advance.recovery_installments} × {formatCurrency(advance.installment_amount)}
                                                    </small>
                                                </div>
                                            </td>
                                            <td>
                                                <small className="text-muted fs-11" title={advance.reason}>
                                                    {advance.reason ? (
                                                        advance.reason.length > 50
                                                            ? `${advance.reason.substring(0, 50)}...`
                                                            : advance.reason
                                                    ) : '—'}
                                                </small>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </div>
                    ) : (
                        <div className="text-center py-5">
                            <IconifyIcon icon="solar:document-text-broken" className="fs-48 text-muted mb-3" />
                            <h5 className="text-muted">No Advance Data Found</h5>
                            <p className="text-muted">{tableData.message || 'No advance records are registered for the selected filters.'}</p>
                        </div>
                    )}
                </>
            ) : (
                <div className="text-center py-5">
                    <IconifyIcon icon="solar:close-circle-broken" className="fs-48 text-muted mb-3" />
                    <h5 className="text-muted">Failed to Load Data</h5>
                </div>
            )}
        </AppModal>
    );
};

export default SalaryAdvanceTableModal;
