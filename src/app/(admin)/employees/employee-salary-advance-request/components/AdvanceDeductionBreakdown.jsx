import React, { useState } from 'react';
import { Row, Col, Card, CardHeader, CardBody, Collapse } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';
import dynamic from 'next/dynamic';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

const AdvanceDeductionBreakdown = ({ breakdown }) => {
    const [open, setOpen] = useState(true);

    if (!breakdown) return null;

    const {
        paid_in_past_periods = 0,
        current_period = null,
        remaining_in_future_periods = null
    } = breakdown;

    const periodsData = remaining_in_future_periods?.periods || [];
    const totalFuture = remaining_in_future_periods?.total || 0;

    // Calculate running balance progression
    let runningBalance = totalFuture;
    const balanceData = [];
    periodsData.forEach(p => {
        runningBalance -= (parseFloat(p.amount_due) || 0);
        balanceData.push(runningBalance);
    });

    const chartSeries = [
        {
            name: 'Monthly Repayment',
            type: 'column',
            data: periodsData.map(p => parseFloat(p.amount_due) || 0)
        },
        {
            name: 'Remaining Balance',
            type: 'line',
            data: balanceData
        }
    ];

    const chartOptions = {
        chart: {
            height: 240,
            type: 'line',
            toolbar: {
                show: false
            },
            fontFamily: 'Outfit, Inter, sans-serif'
        },
        stroke: {
            width: [0, 3],
            curve: 'smooth'
        },
        colors: ['#4f46e5', '#10b981'],
        fill: {
            opacity: [0.85, 1],
        },
        plotOptions: {
            bar: {
                columnWidth: '40%',
                borderRadius: 4
            }
        },
        grid: {
            borderColor: '#f3f4f6',
            strokeDashArray: 4,
            xaxis: { lines: { show: false } },
            yaxis: { lines: { show: true } }
        },
        xaxis: {
            categories: periodsData.map(p => p.name),
            axisBorder: { show: false },
            axisTicks: { show: false },
            labels: {
                style: {
                    colors: '#64748b',
                    fontSize: '11px',
                    fontFamily: 'Outfit, Inter, sans-serif'
                }
            }
        },
        yaxis: [
            {
                title: {
                    text: 'Monthly Repayment',
                    style: {
                        color: '#4f46e5',
                        fontWeight: 500,
                        fontFamily: 'Outfit, Inter, sans-serif'
                    }
                },
                labels: {
                    style: {
                        colors: '#4f46e5',
                        fontFamily: 'Outfit, Inter, sans-serif'
                    },
                    formatter: (val) => formatCurrency(val)
                }
            },
            {
                opposite: true,
                title: {
                    text: 'Remaining Balance',
                    style: {
                        color: '#10b981',
                        fontWeight: 500,
                        fontFamily: 'Outfit, Inter, sans-serif'
                    }
                },
                labels: {
                    style: {
                        colors: '#10b981',
                        fontFamily: 'Outfit, Inter, sans-serif'
                    },
                    formatter: (val) => formatCurrency(val)
                }
            }
        ],
        tooltip: {
            shared: true,
            intersect: false,
            y: {
                formatter: (val) => formatCurrency(val)
            },
            theme: 'light',
            style: {
                fontSize: '12px',
                fontFamily: 'Outfit, Inter, sans-serif'
            }
        },
        legend: {
            position: 'top',
            horizontalAlign: 'right',
            fontFamily: 'Outfit, Inter, sans-serif',
            fontSize: '12px',
            labels: {
                colors: '#4b5563'
            }
        },
        markers: {
            size: [0, 4],
            colors: ['#ffffff'],
            strokeColors: ['#10b981'],
            strokeWidth: 2,
            hover: {
                size: 6
            }
        }
    };

    return (
        <Card className="border shadow-none mb-0">
            <CardHeader
                className="bg-body-tertiary py-2 d-flex align-items-center justify-content-between cursor-pointer border-bottom-0"
                onClick={() => setOpen(!open)}
                style={{ cursor: 'pointer', userSelect: 'none' }}
            >
                <div className="d-flex align-items-center gap-2">
                    <div className="bg-primary bg-opacity-10 text-primary rounded-2 d-flex align-items-center justify-content-center" style={{ width: '28px', height: '28px' }}>
                        <IconifyIcon icon="solar:calendar-date-bold-duotone" className="fs-18 text-primary" />
                    </div>
                    <div>
                        <h6 className="mb-0 fw-semibold text-body-emphasis fs-13">Advance Deduction Breakdown</h6>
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
                    <CardBody className="p-3 pt-2">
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

                        {/* Scheduled Future Periods chart */}
                        {periodsData.length > 0 && (
                            <div className="bg-body-tertiary rounded-3 p-3 border shadow-none mt-2">
                                <div className="d-flex align-items-center justify-content-between mb-3 border-bottom pb-2">
                                    <h6 className="fs-12 text-body-emphasis fw-bold mb-0 text-uppercase tracking-wider d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:calendar-date-bold-duotone" className="text-primary fs-16" />
                                        Future Pay Period Repayment Schedule
                                    </h6>
                                    <span className="badge bg-primary bg-opacity-10 text-primary fw-semibold fs-11 px-2.5 py-1 rounded-pill">
                                        {periodsData.length} Installments
                                    </span>
                                </div>
                                <div className="bg-body p-2 rounded border">
                                    <ReactApexChart 
                                        options={chartOptions} 
                                        series={chartSeries} 
                                        type="line" 
                                        height={240} 
                                    />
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
