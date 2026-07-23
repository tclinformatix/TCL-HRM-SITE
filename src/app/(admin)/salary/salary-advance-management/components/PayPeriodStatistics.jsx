import React from 'react';
import { Card, CardBody, CardHeader, Table, Row, Col } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';

const PayPeriodStatistics = ({ statistics, loading }) => {
    if (loading) {
        return (
            <Card className="border shadow-none mb-4 bg-white" style={{ borderRadius: '8px' }}>
                <CardBody className="d-flex justify-content-center align-items-center py-4">
                    <div className="spinner-border text-primary spinner-border-sm" role="status">
                        <span className="visually-hidden">Loading...</span>
                    </div>
                    <span className="ms-2 text-muted fw-medium fs-13">Loading pay period statistics...</span>
                </CardBody>
            </Card>
        );
    }

    if (!statistics) return null;

    const { pay_period, is_processed, entries = [], total = 0 } = statistics;

    return (
        <Card className="border shadow-none mb-4 bg-white" style={{ borderRadius: '8px' }}>
            <CardHeader className="bg-light py-2.5 d-flex align-items-center justify-content-between border-bottom-0">
                <div className="d-flex align-items-center gap-2">
                    <div className="bg-success bg-opacity-10 text-success rounded-2 d-flex align-items-center justify-content-center" style={{ width: '28px', height: '28px' }}>
                        <IconifyIcon icon="solar:calculator-bold-duotone" className="fs-18 text-success" />
                    </div>
                    <div>
                        <h6 className="mb-0 fw-bold text-dark fs-13">
                            Repayment Analytics for {pay_period?.name || 'Selected Period'}
                        </h6>
                        <small className="text-muted fs-11">
                            {pay_period?.start_date} to {pay_period?.end_date}
                        </small>
                    </div>
                </div>
                <span className={`badge bg-${is_processed ? 'success' : 'warning'} bg-opacity-10 text-${is_processed ? 'success' : 'warning'} fw-semibold fs-11 px-2.5 py-1 rounded-pill`}>
                    {is_processed ? 'Processed' : 'Unprocessed'}
                </span>
            </CardHeader>
            <CardBody className="p-3">
                <Row className="g-3">
                    {/* Left Column: Summary Card */}
                    <Col lg={3} md={4} sm={12}>
                        <div className="bg-success bg-opacity-10 rounded-3 p-3 h-100 d-flex flex-column justify-content-center align-items-center text-center border border-success border-opacity-10">
                            <div className="bg-success bg-opacity-20 text-success rounded-circle p-2.5 d-flex align-items-center justify-content-center mb-2.5" style={{ width: '48px', height: '48px' }}>
                                <IconifyIcon icon="solar:wallet-money-bold-duotone" className="fs-24 text-success" />
                            </div>
                            <p className="text-success-emphasis mb-1 fs-11 fw-bold text-uppercase tracking-wider">Expected Recovery</p>
                            <h3 className="mb-1 text-success fw-bold font-monospace fs-20">
                                {formatCurrency(total)}
                            </h3>
                            <span className="badge bg-white text-success border border-success border-opacity-20 mt-2 fs-10 px-2 py-1.5 fw-semibold rounded-pill shadow-none">
                                {entries.length} Active Advances
                            </span>
                        </div>
                    </Col>
                    
                    {/* Right Column: Table List */}
                    <Col lg={9} md={8} sm={12}>
                        <div className="border rounded bg-white overflow-hidden h-100">
                            <div className="table-responsive" style={{ maxHeight: '250px' }}>
                                <Table hover size="sm" className="mb-0 align-middle fs-12">
                                    <thead className="table-light border-bottom">
                                        <tr>
                                            <th className="py-2.5 ps-3 text-dark fw-bold" style={{ width: '25%' }}>Employee</th>
                                            <th className="py-2.5 text-dark fw-bold" style={{ width: '35%' }}>Department / Designation</th>
                                            <th className="py-2.5 text-end text-dark fw-bold" style={{ width: '20%' }}>Expected Deduction</th>
                                            <th className="py-2.5 pe-3 text-end text-dark fw-bold" style={{ width: '20%' }}>Remaining Balance</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {entries.length > 0 ? (
                                            entries.map((entry, idx) => (
                                                <tr key={entry.advance_id || idx}>
                                                    <td className="py-2.5 ps-3 text-dark">
                                                        <div className="fw-semibold text-dark fs-12.5">{entry.employee?.employee_full_name}</div>
                                                        <small className="text-muted font-monospace fs-10">{entry.employee?.employee_id}</small>
                                                    </td>
                                                    <td className="py-2.5 text-dark">
                                                        <div className="fw-medium text-dark-emphasis fs-12">{entry.employee?.department}</div>
                                                        <small className="text-muted fs-10">{entry.employee?.designation}</small>
                                                    </td>
                                                    <td className="py-2.5 text-end text-dark fw-bold fs-12">
                                                        {formatCurrency(entry.expected_amount)}
                                                    </td>
                                                    <td className="py-2.5 pe-3 text-end text-muted fw-medium fs-12">
                                                        {formatCurrency(entry.remaining_after)}
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={4} className="text-center py-4 text-muted border-0">
                                                    No advances scheduled for recovery in this period.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </Table>
                            </div>
                        </div>
                    </Col>
                </Row>
            </CardBody>
        </Card>
    );
};

export default PayPeriodStatistics;
