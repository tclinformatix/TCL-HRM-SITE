'use client';

import { Modal, Table, Spinner, Tab, Tabs, Alert } from 'react-bootstrap';

const LoanBreakdownModal = ({ show, onHide, breakdownData, loading, formatCurrency, formatDate }) => {
    return (
        <Modal show={show} onHide={onHide} size="xl" centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    Loan Periodic Breakdown
                    {breakdownData && (
                        <small className="ms-2 text-muted fs-6">
                            {breakdownData.loan_info?.employee?.name} ({breakdownData.loan_info?.employee?.id})
                        </small>
                    )}
                </Modal.Title>
            </Modal.Header>

            <Modal.Body>
                {loading ? (
                    <div className="text-center py-5">
                        <Spinner animation="border" variant="primary" />
                        <p className="mt-2">Loading breakdown...</p>
                    </div>
                ) : breakdownData ? (
                    <>
                        {/* Loan Summary */}
                        <div className="row g-3 mb-4">
                            <div className="col-md-3">
                                <div className="border rounded p-3 text-center">
                                    <div className="text-muted small">Loan Amount</div>
                                    <div className="fw-bold text-primary">{formatCurrency(breakdownData.loan_info?.loan_amount)}</div>
                                </div>
                            </div>
                            <div className="col-md-3">
                                <div className="border rounded p-3 text-center">
                                    <div className="text-muted small">Total Paid</div>
                                    <div className="fw-bold text-success">{formatCurrency(breakdownData.loan_info?.total_paid)}</div>
                                </div>
                            </div>
                            <div className="col-md-3">
                                <div className="border rounded p-3 text-center">
                                    <div className="text-muted small">Remaining Balance</div>
                                    <div className="fw-bold text-warning">{formatCurrency(breakdownData.loan_info?.remaining_balance)}</div>
                                </div>
                            </div>
                            <div className="col-md-3">
                                <div className="border rounded p-3 text-center">
                                    <div className="text-muted small">Interest Rate</div>
                                    <div className="fw-bold">{breakdownData.loan_info?.interest_rate}%</div>
                                </div>
                            </div>
                        </div>

                        <Tabs defaultActiveKey="past" className="mb-3">
                            {/* Past Repayments Tab */}
                            <Tab eventKey="past" title={`Past Repayments (${breakdownData.past_repayments?.length || 0})`}>
                                {breakdownData.past_repayments?.length > 0 ? (
                                    <div className="table-responsive">
                                        <Table striped hover size="sm">
                                            <thead className="table-secondary">
                                                <tr>
                                                    <th>#</th>
                                                    <th>Pay Period</th>
                                                    <th>Date</th>
                                                    <th>Principal</th>
                                                    <th>Interest</th>
                                                    <th>Amount Paid</th>
                                                    <th>Balance After</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {breakdownData.past_repayments.map((r) => (
                                                    <tr key={r.sn}>
                                                        <td>{r.sn}</td>
                                                        <td>{r.pay_period}</td>
                                                        <td>{formatDate(r.repayment_date)}</td>
                                                        <td>{formatCurrency(r.principal_amount)}</td>
                                                        <td>{formatCurrency(r.interest_amount)}</td>
                                                        <td className="fw-medium text-success">{formatCurrency(r.amount_paid)}</td>
                                                        <td className="text-warning">{formatCurrency(r.balance_after)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    </div>
                                ) : (
                                    <p className="text-muted text-center py-3">No past repayments found.</p>
                                )}
                            </Tab>

                            {/* Upcoming Payments Tab */}
                            <Tab eventKey="upcoming" title={`Upcoming Payments (${breakdownData.upcoming_payments?.length || 0})`}>
                                {breakdownData.loan_skipped_in_period && (
                                    <Alert variant="warning" className="py-2 mb-3">
                                        Loan deduction is <strong>skipped</strong> for the selected pay period. The installment will carry forward to the next period.
                                    </Alert>
                                )}
                                {breakdownData.upcoming_payments?.length > 0 ? (
                                    <div className="table-responsive">
                                        <Table striped hover size="sm">
                                            <thead className="table-primary">
                                                <tr>
                                                    <th>#</th>
                                                    <th>Pay Period</th>
                                                    <th>Expected Date</th>
                                                    <th>Principal</th>
                                                    <th>Interest</th>
                                                    <th>Expected Amount</th>
                                                    <th>Remaining Balance</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {breakdownData.upcoming_payments.map((p) => (
                                                    <tr key={p.sn} className={p.loan_skipped ? 'table-warning' : ''}>
                                                        <td>{p.sn}</td>
                                                        <td>
                                                            {p.pay_period}
                                                            {p.loan_skipped && (
                                                                <span className="badge bg-warning text-dark ms-2" style={{ fontSize: '0.7em' }}>
                                                                    Skipped
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td>{formatDate(p.expected_date)}</td>
                                                        <td>{p.loan_skipped ? <s className="text-muted">{formatCurrency(p.principal_amount)}</s> : formatCurrency(p.principal_amount)}</td>
                                                        <td>{p.loan_skipped ? <s className="text-muted">{formatCurrency(p.interest_amount)}</s> : formatCurrency(p.interest_amount)}</td>
                                                        <td className={p.loan_skipped ? 'text-muted' : 'fw-medium text-primary'}>
                                                            {p.loan_skipped ? <s>{formatCurrency(p.expected_amount)}</s> : formatCurrency(p.expected_amount)}
                                                        </td>
                                                        <td className="text-warning">{formatCurrency(p.remaining_balance)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    </div>
                                ) : (
                                    <p className="text-muted text-center py-3">No upcoming payments.</p>
                                )}
                            </Tab>
                        </Tabs>
                    </>
                ) : null}
            </Modal.Body>
        </Modal>
    );
};

export default LoanBreakdownModal;