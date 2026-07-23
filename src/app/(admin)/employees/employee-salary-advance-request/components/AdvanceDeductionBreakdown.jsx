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
                className="bg-light py-3 d-flex align-items-center justify-content-between cursor-pointer border-bottom-0"
                onClick={() => setOpen(!open)}
                style={{ cursor: 'pointer', userSelect: 'none' }}
            >
                <div className="d-flex align-items-center gap-3">
                    <div className="bg-primary bg-opacity-10 text-primary rounded-3 p-2 d-flex align-items-center justify-content-center" style={{ width: '38px', height: '38px' }}>
                        <IconifyIcon icon="solar:calendar-date-bold-duotone" className="fs-22 text-primary" />
                    </div>
                    <div>
                        <h5 className="mb-0 fw-bold text-dark fs-14">Advance Deduction Breakdown</h5>
                        <small className="text-muted fs-11">Repayment schedule and pay period metrics</small>
                    </div>
                </div>
                <div className="d-flex align-items-center gap-2">
                    <IconifyIcon
                        icon={open ? "solar:alt-arrow-up-linear" : "solar:alt-arrow-down-linear"}
                        className="fs-18 text-muted"
                    />
                </div>
            </CardHeader>
            <Collapse in={open}>
                <div>
                    <CardBody className="p-3 pt-0">
                        <Row className="g-3 mb-3">
                            {/* Card 1: Past Recoveries */}
                            <Col xl={3} md={6} sm={12}>
                                <Card className="card-animate border shadow-none h-100 mb-0">
                                    <CardBody className="p-3 d-flex align-items-center">
                                        <div className="avatar-sm bg-secondary bg-opacity-10 rounded-3 text-secondary d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '40px', height: '40px' }}>
                                            <IconifyIcon icon="solar:history-bold-duotone" className="fs-22" />
                                        </div>
                                        <div className="flex-grow-1">
                                            <p className="text-muted mb-0 fs-12 fw-medium">Past Recoveries</p>
                                            <h4 className="mb-0 text-secondary fw-bold mt-1 fs-16">
                                                {formatCurrency(paid_in_past_periods)}
                                            </h4>
                                        </div>
                                    </CardBody>
                                </Card>
                            </Col>

                            {/* Card 2: Current Period Paid */}
                            <Col xl={3} md={6} sm={12}>
                                <Card className="card-animate border shadow-none h-100 mb-0">
                                    <CardBody className="p-3 d-flex align-items-center">
                                        <div className="avatar-sm bg-success bg-opacity-10 rounded-3 text-success d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '40px', height: '40px' }}>
                                            <IconifyIcon icon="solar:check-circle-bold-duotone" className="fs-22" />
                                        </div>
                                        <div className="flex-grow-1">
                                            <p className="text-muted mb-0 fs-12 fw-medium">
                                                Current Paid <span className="text-success-emphasis fw-semibold">({current_period?.name || '—'})</span>
                                            </p>
                                            <h4 className="mb-0 text-success fw-bold mt-1 fs-16">
                                                {formatCurrency(current_period?.already_paid || 0)}
                                            </h4>
                                        </div>
                                    </CardBody>
                                </Card>
                            </Col>

                            {/* Card 3: Current Period Due */}
                            <Col xl={3} md={6} sm={12}>
                                <Card className="card-animate border shadow-none h-100 mb-0">
                                    <CardBody className="p-3 d-flex align-items-center">
                                        <div className="avatar-sm bg-danger bg-opacity-10 rounded-3 text-danger d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '40px', height: '40px' }}>
                                            <IconifyIcon icon="solar:clock-circle-bold-duotone" className="fs-22" />
                                        </div>
                                        <div className="flex-grow-1">
                                            <p className="text-muted mb-0 fs-12 fw-medium">Current Due</p>
                                            <h4 className="mb-0 text-danger fw-bold mt-1 fs-16">
                                                {formatCurrency(current_period?.due_amount || 0)}
                                            </h4>
                                        </div>
                                    </CardBody>
                                </Card>
                            </Col>

                            {/* Card 4: Future Scheduled */}
                            <Col xl={3} md={6} sm={12}>
                                <Card className="card-animate border shadow-none h-100 mb-0">
                                    <CardBody className="p-3 d-flex align-items-center">
                                        <div className="avatar-sm bg-primary bg-opacity-10 rounded-3 text-primary d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '40px', height: '40px' }}>
                                            <IconifyIcon icon="solar:calendar-bold-duotone" className="fs-22" />
                                        </div>
                                        <div className="flex-grow-1">
                                            <p className="text-muted mb-0 fs-12 fw-medium">Future Scheduled</p>
                                            <h4 className="mb-0 text-primary fw-bold mt-1 fs-16">
                                                {formatCurrency(remaining_in_future_periods?.total || 0)}
                                            </h4>
                                        </div>
                                    </CardBody>
                                </Card>
                            </Col>
                        </Row>

                        {/* Unscheduled Balance Alert */}
                        {remaining_in_future_periods?.unscheduled > 0 && (
                            <div className="alert alert-warning border-0 bg-warning bg-opacity-10 d-flex align-items-center gap-2 py-2 px-3 mb-3 fs-12">
                                <IconifyIcon icon="solar:info-circle-bold-duotone" className="text-warning fs-18 flex-shrink-0" />
                                <span className="text-warning-emphasis">
                                    There is an unscheduled balance of <strong>{formatCurrency(remaining_in_future_periods.unscheduled)}</strong> that has not yet been assigned to future pay periods.
                                </span>
                            </div>
                        )}

                        {/* Scheduled Future Periods list */}
                        {remaining_in_future_periods?.periods?.length > 0 && (() => {
                            const half = Math.ceil(remaining_in_future_periods.periods.length / 2);
                            const firstCol = remaining_in_future_periods.periods.slice(0, half);
                            const secondCol = remaining_in_future_periods.periods.slice(half);
                            
                            return (
                                <div className="bg-light-subtle rounded-3 p-3 border shadow-none mt-2">
                                    <div className="d-flex align-items-center justify-content-between mb-3 border-bottom pb-2">
                                        <h6 className="fs-12 text-dark fw-bold mb-0 text-uppercase tracking-wider d-flex align-items-center gap-2">
                                            <IconifyIcon icon="solar:calendar-date-bold-duotone" className="text-primary fs-16" />
                                            Future Pay Period Repayment Schedule
                                        </h6>
                                        <span className="badge bg-primary bg-opacity-10 text-primary fw-semibold fs-11 px-2.5 py-1 rounded-pill">
                                            {remaining_in_future_periods.periods.length} Installments
                                        </span>
                                    </div>
                                    <Row className="g-4">
                                        {/* Left Column */}
                                        <Col md={6}>
                                            <div className="d-flex flex-column gap-1">
                                                {firstCol.map((period, idx) => (
                                                    <div 
                                                        key={period.id || idx} 
                                                        className="d-flex align-items-center justify-content-between py-2 px-2 rounded-2 border-bottom border-light-subtle"
                                                    >
                                                        <div className="d-flex align-items-center gap-2">
                                                            <span className="rounded-circle bg-primary bg-opacity-20 d-flex align-items-center justify-content-center" style={{ width: '18px', height: '18px' }}>
                                                                <span className="rounded-circle bg-primary" style={{ width: '6px', height: '6px' }}></span>
                                                            </span>
                                                            <span className="fw-semibold text-dark fs-12.5">{period.name}</span>
                                                        </div>
                                                        <span className="text-danger fw-bold fs-12.5">
                                                            {formatCurrency(period.amount_due)}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </Col>

                                        {/* Right Column */}
                                        <Col md={6}>
                                            <div className="d-flex flex-column gap-1">
                                                {secondCol.map((period, idx) => (
                                                    <div 
                                                        key={period.id || idx} 
                                                        className="d-flex align-items-center justify-content-between py-2 px-2 rounded-2 border-bottom border-light-subtle"
                                                    >
                                                        <div className="d-flex align-items-center gap-2">
                                                            <span className="rounded-circle bg-primary bg-opacity-20 d-flex align-items-center justify-content-center" style={{ width: '18px', height: '18px' }}>
                                                                <span className="rounded-circle bg-primary" style={{ width: '6px', height: '6px' }}></span>
                                                            </span>
                                                            <span className="fw-semibold text-dark fs-12.5">{period.name}</span>
                                                        </div>
                                                        <span className="text-danger fw-bold fs-12.5">
                                                            {formatCurrency(period.amount_due)}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </Col>
                                    </Row>
                                </div>
                            );
                        })()}
                    </CardBody>
                </div>
            </Collapse>
        </Card>
    );
};

export default AdvanceDeductionBreakdown;
