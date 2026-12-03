import React, { useMemo } from 'react';
import { Row, Col, Card, CardHeader, CardBody, Table, Badge, ProgressBar } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';
import { isSinglePeriod, recoveryPlanLabel } from '@/components/payroll/advance/recoveryPlan';

const ViewAdvanceRequestModal = ({
    show,
    onHide,
    record = null
}) => {
    // Standardize signatory details layers from data
    const signatoryLayers = useMemo(() => {
        const sigDetails = record?.signatory_details || {};
        if (sigDetails.data && typeof sigDetails.data === 'object') {
            return Object.entries(sigDetails.data).map(([sequence, items]) => {
                return {
                    sequence: parseInt(sequence, 10),
                    items: Array.isArray(items) ? items : []
                };
            }).sort((a, b) => a.sequence - b.sequence);
        }
        return [];
    }, [record]);

    if (!record) return null;

    const progress = ((parseFloat(record.total_recovered || 0) / parseFloat(record.advance_amount || 1)) * 100) || 0;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Salary Advance Request Details"
            size="xl"
            onSubmit={onHide}
            showSubmit={false}
            cancelLabel="Close"
        >
            {/* Employee and Request Summary */}
            <Row className="mb-4 g-3">
                <Col lg={6}>
                    <Card className="h-100 border shadow-none mb-0">
                        <CardHeader className="bg-body-tertiary py-2">
                            <h6 className="mb-0 d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:user-id-bold-duotone" className="text-primary fs-18" />
                                Employee Details
                            </h6>
                        </CardHeader>
                        <CardBody className="p-3">
                            {record.employee_details ? (
                                <Table size="sm" bordered className="mb-0 fs-13">
                                    <tbody>
                                        <tr>
                                            <td className="fw-medium bg-body-tertiary" style={{ width: '35%' }}>Full Name</td>
                                            <td>{record.employee_details.employee_full_name || record.employee_full_name}</td>
                                        </tr>
                                        <tr>
                                            <td className="fw-medium bg-body-tertiary">Employee ID</td>
                                            <td>{record.employee_details.employee_id || record.employee}</td>
                                        </tr>
                                        <tr>
                                            <td className="fw-medium bg-body-tertiary">Company</td>
                                            <td>{record.employee_details.company_name}</td>
                                        </tr>
                                        <tr>
                                            <td className="fw-medium bg-body-tertiary">Department</td>
                                            <td>{record.employee_details.department || '—'}</td>
                                        </tr>
                                        <tr>
                                            <td className="fw-medium bg-body-tertiary">Designation</td>
                                            <td>{record.employee_details.designation || '—'}</td>
                                        </tr>
                                    </tbody>
                                </Table>
                            ) : (
                                <Table size="sm" bordered className="mb-0 fs-13">
                                    <tbody>
                                        <tr>
                                            <td className="fw-medium bg-body-tertiary" style={{ width: '35%' }}>Employee ID</td>
                                            <td>{record.employee}</td>
                                        </tr>
                                        <tr>
                                            <td className="fw-medium bg-body-tertiary">Employee Name</td>
                                            <td>{record.employee_full_name || record.employee_name}</td>
                                        </tr>
                                    </tbody>
                                </Table>
                            )}
                        </CardBody>
                    </Card>
                </Col>

                <Col lg={6}>
                    <Card className="h-100 border shadow-none mb-0">
                        <CardHeader className="bg-body-tertiary py-2">
                            <h6 className="mb-0 d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:wallet-money-bold-duotone" className="text-primary fs-18" />
                                Repayment & Recovery Summary
                            </h6>
                        </CardHeader>
                        <CardBody className="p-3">
                            <Table size="sm" bordered className="mb-0 fs-13">
                                <tbody>
                                    <tr>
                                        <td className="fw-medium bg-body-tertiary" style={{ width: '35%' }}>Advance Amount</td>
                                        <td className="text-success fw-bold font-monospace">{formatCurrency(record.advance_amount)}</td>
                                    </tr>
                                    <tr>
                                        <td className="fw-medium bg-body-tertiary">Advance Date</td>
                                        <td>{formatDate(record.advance_date, '—')}</td>
                                    </tr>
                                    <tr>
                                        <td className="fw-medium bg-body-tertiary">Recovery Start</td>
                                        <td>{record.recovery_period_name || '—'}</td>
                                    </tr>
                                    <tr>
                                        <td className="fw-medium bg-body-tertiary">Recovery Plan</td>
                                        <td>{isSinglePeriod(record) ? 'Repaid in full from one salary' : recoveryPlanLabel(record)}</td>
                                    </tr>
                                    <tr>
                                        <td className="fw-medium bg-body-tertiary">{isSinglePeriod(record) ? 'Deducted' : 'Installment Amt'}</td>
                                        <td className="text-danger fw-medium font-monospace">{formatCurrency(record.installment_amount)}</td>
                                    </tr>
                                </tbody>
                            </Table>
                        </CardBody>
                    </Card>
                </Col>
            </Row>

            {/* Recovery Progress */}
            {record.status !== 'PENDING' && record.status !== 'REJECTED' && (
                <Row className="mb-4">
                    <Col md={12}>
                        <Card className="border shadow-none mb-0">
                            <CardHeader className="bg-body-tertiary py-2">
                                <h6 className="mb-0 d-flex align-items-center gap-2">
                                    <IconifyIcon icon="solar:chart-2-bold-duotone" className="text-primary fs-18" />
                                    Deduction & Recovery Progress
                                </h6>
                            </CardHeader>
                            <CardBody className="p-3">
                                <Row className="g-3 text-center mb-3">
                                    <Col sm={4}>
                                        <small className="text-muted d-block">Total Recovered</small>
                                        <h5 className="text-success mb-0 font-monospace">
                                            {formatCurrency(record.total_recovered)}
                                        </h5>
                                    </Col>
                                    <Col sm={4}>
                                        <small className="text-muted d-block">Remaining Balance</small>
                                        <h5 className="text-warning mb-0 font-monospace">
                                            {formatCurrency(record.remaining_balance)}
                                        </h5>
                                    </Col>
                                    <Col sm={4}>
                                        <small className="text-muted d-block">Progress</small>
                                        <h5 className="text-primary mb-0 font-monospace">
                                            {progress.toFixed(1)}%
                                        </h5>
                                    </Col>
                                </Row>
                                <ProgressBar
                                    now={progress}
                                    style={{ height: '8px' }}
                                    variant={record.remaining_balance === '0.00' || parseFloat(record.remaining_balance) === 0 ? 'success' : 'info'}
                                />
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            )}

            {/* Reason & Remarks */}
            <Row className="mb-4 g-3">
                <Col md={record.remarks ? 6 : 12}>
                    <Card className="h-100 border shadow-none mb-0">
                        <CardHeader className="bg-body-tertiary py-2">
                            <h6 className="mb-0 d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:document-text-bold-duotone" className="text-primary fs-18" />
                                Reason
                            </h6>
                        </CardHeader>
                        <CardBody className="p-3">
                            <p className="mb-0 text-secondary fs-13" style={{ whiteSpace: 'pre-wrap' }}>
                                {record.reason || 'No reason specified.'}
                            </p>
                        </CardBody>
                    </Card>
                </Col>
                {record.remarks && (
                    <Col md={6}>
                        <Card className="h-100 border shadow-none mb-0">
                            <CardHeader className="bg-body-tertiary py-2">
                                <h6 className="mb-0 d-flex align-items-center gap-2">
                                    <IconifyIcon icon="solar:notes-bold-duotone" className="text-primary fs-18" />
                                    Remarks
                                </h6>
                            </CardHeader>
                            <CardBody className="p-3">
                                <p className="mb-0 text-secondary fs-13" style={{ whiteSpace: 'pre-wrap' }}>
                                    {record.remarks}
                                </p>
                            </CardBody>
                        </Card>
                    </Col>
                )}
            </Row>

            {/* Approval workflow timeline from signatory engine */}
            {signatoryLayers.length > 0 && (
                <Row className="mb-4">
                    <Col md={12}>
                        <Card className="border shadow-none mb-0">
                            <CardHeader className="bg-body-tertiary py-2">
                                <h6 className="mb-0 d-flex align-items-center gap-2">
                                    <IconifyIcon icon="solar:layers-minimalistic-broken" className="text-primary fs-18" />
                                    Signatory Approval Progress
                                </h6>
                            </CardHeader>
                            <CardBody className="p-3">
                                <div className="table-responsive">
                                    <Table bordered hover size="sm" className="mb-0 fs-13">
                                        <thead className="bg-body-tertiary">
                                            <tr>
                                                <th style={{ width: '10%' }}>Sequence</th>
                                                <th style={{ width: '30%' }}>Approver Name / Role</th>
                                                <th style={{ width: '20%' }}>Status</th>
                                                <th style={{ width: '20%' }}>Action Date</th>
                                                <th style={{ width: '20%' }}>Comments</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {signatoryLayers.map((layer) => {
                                                const signer = layer.items[0] || {};
                                                const approverInfo = signer.action_by_information || signer.sequence_approver_informtion || {};
                                                return (
                                                    <tr key={layer.sequence}>
                                                        <td className="text-center fw-medium">
                                                            <Badge bg="primary">Layer {layer.sequence}</Badge>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <span className="fw-medium">{approverInfo.full_name || '—'}</span>
                                                                {approverInfo.id && <small className="text-muted d-block">ID: {approverInfo.id}</small>}
                                                                {approverInfo.designation_title && <small className="text-muted d-block">{approverInfo.designation_title}</small>}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <StatusBadge value={signer.layer_final_status || signer.status} />
                                                        </td>
                                                        <td>
                                                            <small className="text-muted">{signer.action_at || '—'}</small>
                                                        </td>
                                                        <td>
                                                            <small className="text-secondary">{signer.sequence_approver_informtion?.comments || '—'}</small>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </Table>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            )}
        </AppModal>
    );
};

export default ViewAdvanceRequestModal;
