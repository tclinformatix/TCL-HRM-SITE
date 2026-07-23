import React, { useState } from 'react';
import { Row, Col, Card, CardHeader, CardBody, Collapse } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';

const AdvanceDeductionBreakdown = ({ breakdown }) => {
    const [open, setOpen] = useState(true);

    if (!breakdown) return null;

    const {
        paid_in_past_periods = 0,
        current_period = null,
        remaining_in_future_periods = null
    } = breakdown;

    return (
        <Card className="border shadow-none mb-0">
            <CardHeader
                className="bg-light py-2 d-flex align-items-center justify-content-between cursor-pointer"
                onClick={() => setOpen(!open)}
                style={{ cursor: 'pointer', userSelect: 'none' }}
            >
                <div className="d-flex align-items-center gap-2">
                    <div className="bg-primary-subtle text-primary rounded p-1 d-flex align-items-center justify-content-center" style={{ width: '28px', height: '28px' }}>
                        <IconifyIcon icon="solar:calendar-date-bold-duotone" className="fs-18" />
                    </div>
                    <div>
                        <h6 className="mb-0 fw-semibold text-dark">Advance Deduction Breakdown</h6>
                        <small className="text-muted fs-11">Repayment schedule and pay period metrics</small>
                    </div>
                </div>
                <div className="d-flex align-items-center gap-2">
                    <IconifyIcon
                        icon={open ? "solar:alt-arrow-up-linear" : "solar:alt-arrow-down-linear"}
                        className="fs-16 text-muted"
                    />
                </div>
            </CardHeader>
            <Collapse in={open}>
                <div>
                    <CardBody className="p-3">
                        <Row className="g-3 mb-3">
                            {/* Card 1: Past Recoveries */}
                            <Col xl={3} md={6} sm={12}>
                                <Card className="border-0 bg-secondary bg-opacity-10 h-100 mb-0">
                                    <CardBody className="text-center p-3">
                                        <IconifyIcon icon="solar:history-broken" className="text-secondary fs-24 mb-2" />
                                        <h4 className="mb-1 text-secondary fw-semibold">
                                            {formatCurrency(paid_in_past_periods)}
                                        </h4>
                                        <p className="text-muted mb-0 fs-12">Past Recoveries</p>
                                    </CardBody>
                                </Card>
                            </Col>

                            {/* Card 2: Current Period Paid */}
                            <Col xl={3} md={6} sm={12}>
                                <Card className="border-0 bg-success bg-opacity-10 h-100 mb-0">
                                    <CardBody className="text-center p-3">
                                        <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-24 mb-2" />
                                        <h4 className="mb-1 text-success fw-semibold">
                                            {formatCurrency(current_period?.already_paid || 0)}
                                        </h4>
                                        <p className="text-muted mb-0 fs-12">
                                            Current Paid ({current_period?.name || '—'})
                                        </p>
                                    </CardBody>
                                </Card>
                            </Col>

                            {/* Card 3: Current Period Due */}
                            <Col xl={3} md={6} sm={12}>
                                <Card className="border-0 bg-danger bg-opacity-10 h-100 mb-0">
                                    <CardBody className="text-center p-3">
                                        <IconifyIcon icon="solar:clock-circle-broken" className="text-danger fs-24 mb-2" />
                                        <h4 className="mb-1 text-danger fw-semibold">
                                            {formatCurrency(current_period?.due_amount || 0)}
                                        </h4>
                                        <p className="text-muted mb-0 fs-12">Current Due</p>
                                    </CardBody>
                                </Card>
                            </Col>

                            {/* Card 4: Future Scheduled */}
                            <Col xl={3} md={6} sm={12}>
                                <Card className="border-0 bg-primary bg-opacity-10 h-100 mb-0">
                                    <CardBody className="text-center p-3">
                                        <IconifyIcon icon="solar:calendar-broken" className="text-primary fs-24 mb-2" />
                                        <h4 className="mb-1 text-primary fw-semibold">
                                            {formatCurrency(remaining_in_future_periods?.total || 0)}
                                        </h4>
                                        <p className="text-muted mb-0 fs-12">Future Scheduled</p>
                                    </CardBody>
                                </Card>
                            </Col>
                        </Row>

                        {/* Unscheduled Balance Alert */}
                        {remaining_in_future_periods?.unscheduled > 0 && (
                            <div className="alert alert-warning border-0 bg-warning bg-opacity-10 d-flex align-items-center gap-2 py-2 px-3 mb-3 fs-12">
                                <IconifyIcon icon="solar:info-circle-broken" className="text-warning fs-16" />
                                <span className="text-warning-emphasis">
                                    There is an unscheduled balance of <strong>{formatCurrency(remaining_in_future_periods.unscheduled)}</strong> that has not yet been assigned to future pay periods.
                                </span>
                            </div>
                        )}

                        {/* Scheduled Future Periods list */}
                        {remaining_in_future_periods?.periods?.length > 0 && (
                            <div className="bg-light-subtle rounded p-3 border shadow-none mt-2">
                                <h6 className="fs-12 text-muted fw-semibold mb-2 text-uppercase tracking-wider d-flex align-items-center gap-1">
                                    <IconifyIcon icon="solar:list-bold-duotone" className="text-primary" />
                                    Future Pay Period Repayment Schedule
                                </h6>
                                <div className="table-responsive">
                                    <table className="table table-hover table-sm mb-0 fs-12 align-middle">
                                        <thead className="bg-light">
                                            <tr>
                                                <th className="py-2 ps-3 border-0">Future Pay Period</th>
                                                <th className="py-2 pe-3 text-end border-0">Scheduled Deduction</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {remaining_in_future_periods.periods.map((period, idx) => (
                                                <tr key={period.id || idx}>
                                                    <td className="py-2 ps-3 border-bottom text-dark">
                                                        <span className="d-inline-flex align-items-center gap-2">
                                                            <span className="rounded-circle bg-primary" style={{ width: '6px', height: '6px' }}></span>
                                                            {period.name}
                                                        </span>
                                                    </td>
                                                    <td className="py-2 pe-3 text-end border-bottom text-danger fw-semibold">
                                                        {formatCurrency(period.amount_due)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </CardBody>
                </div>
            </Collapse>
        </Card>
    );
};

export default AdvanceDeductionBreakdown;
