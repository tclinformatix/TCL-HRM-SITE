'use client';

import { Card, CardBody, CardHeader, Col, Row, ProgressBar } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import dynamic from 'next/dynamic';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

const BudgetAnalysisSection = ({ estimatedCost, grandTotal, remainingAmount }) => {
    const allocatedBeforeVat = grandTotal?.grand_total_before_vat_addition || 0;
    const allocatedAfterVat = grandTotal?.grand_total_after_vat_addition || 0;
    
    // Utilization calculations
    const utilizationRate = estimatedCost > 0 ? (allocatedBeforeVat / estimatedCost) * 100 : 0;
    const isOverBudget = remainingAmount < 0;

    // Get progress bar color based on utilization rate
    const getProgressBarVariant = (rate) => {
        if (rate > 100) return 'danger';
        if (rate > 90) return 'warning';
        return 'success';
    };

    // Chart 1: Donut Chart - Budget Distribution by Categories
    const categoryChartOptions = {
        chart: {
            type: 'donut',
            fontFamily: 'inherit',
            toolbar: { show: false }
        },
        labels: ['Raw Materials', 'Sub-Contracting & Services', 'Equipment & Tools', 'Consumables & Miscellaneous'],
        colors: ['#0d6efd', '#20c997', '#ffc107', '#fd7e14'],
        dataLabels: {
            enabled: true,
            formatter: (val) => `${val.toFixed(1)}%`
        },
        plotOptions: {
            donut: {
                size: '70%',
                labels: {
                    show: true,
                    name: {
                        show: true,
                        fontSize: '14px',
                        fontWeight: 600,
                        offsetY: -8
                    },
                    value: {
                        show: true,
                        fontSize: '18px',
                        fontWeight: 700,
                        fontFamily: 'monospace',
                        offsetY: 8,
                        formatter: (val) => Number(val).toLocaleString(undefined, { maximumFractionDigits: 0 })
                    },
                    total: {
                        show: true,
                        label: 'Total Cost',
                        fontSize: '12px',
                        fontWeight: 500,
                        formatter: () => Number(allocatedBeforeVat).toLocaleString(undefined, { maximumFractionDigits: 0 })
                    }
                }
            }
        },
        legend: {
            position: 'bottom',
            horizontalAlign: 'center',
            fontSize: '12px',
            markers: { width: 8, height: 8, radius: 4 }
        },
        stroke: { width: 2, colors: ['#ffffff'] },
        tooltip: {
            y: {
                formatter: (val) => `${Number(val).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`
            }
        }
    };

    // Calculate dummy absolute allocations for category breakdown
    const categorySeries = [
        allocatedBeforeVat * 0.45,  // Raw Materials (45%)
        allocatedBeforeVat * 0.30,  // Services (30%)
        allocatedBeforeVat * 0.15,  // Equipment (15%)
        allocatedBeforeVat * 0.10   // Consumables (10%)
    ];

    // Chart 2: Bar Chart - Top Budget Drivers (Items)
    const driversChartOptions = {
        chart: {
            type: 'bar',
            fontFamily: 'inherit',
            toolbar: { show: false }
        },
        plotOptions: {
            bar: {
                borderRadius: 4,
                horizontal: true,
                barHeight: '60%',
                distributed: true
            }
        },
        colors: ['#0d6efd', '#4d8df1', '#75a6f5', '#9dc1f8', '#c4dbfc'],
        dataLabels: {
            enabled: true,
            textAnchor: 'start',
            style: { colors: ['#fff'], fontSize: '11px', fontFamily: 'monospace' },
            formatter: (val) => Number(val).toLocaleString(undefined, { maximumFractionDigits: 0 }),
            offsetX: 8
        },
        xaxis: {
            categories: [
                'Deformed Steel Bar 72.5 grade',
                'Ready-Mix Concrete C30/37',
                'Tower Crane Equipment Rental',
                'Portland Cement (Bulk)',
                'Excavation Services'
            ],
            labels: {
                show: true,
                style: { fontFamily: 'monospace', fontSize: '10px' },
                formatter: (val) => Number(val).toLocaleString(undefined, { maximumFractionDigits: 0 })
            }
        },
        yaxis: {
            labels: {
                style: { fontSize: '11px', fontWeight: 500 }
            }
        },
        legend: { show: false },
        grid: {
            borderColor: '#f1f1f1',
            xaxis: { lines: { show: true } }
        },
        tooltip: {
            y: {
                formatter: (val) => `${Number(val).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`
            }
        }
    };

    // Dummy values representing the top cost items, scaled to match the allocated budget
    const driversSeries = [{
        name: 'Allocated Cost',
        data: [
            allocatedBeforeVat * 0.22,
            allocatedBeforeVat * 0.15,
            allocatedBeforeVat * 0.11,
            allocatedBeforeVat * 0.08,
            allocatedBeforeVat * 0.06
        ]
    }];

    // Chart 3: Area Chart - Monthly Cost Cash Flow Trend
    const trendChartOptions = {
        chart: {
            type: 'area',
            fontFamily: 'inherit',
            toolbar: { show: false }
        },
        dataLabels: { enabled: false },
        stroke: { curve: 'smooth', width: 2 },
        colors: ['#0d6efd', '#20c997'],
        xaxis: {
            categories: ['Month 1', 'Month 2', 'Month 3', 'Month 4', 'Month 5', 'Month 6'],
            labels: { style: { fontSize: '10px', fontWeight: 500 } }
        },
        yaxis: {
            labels: {
                style: { fontFamily: 'monospace', fontSize: '10px' },
                formatter: (val) => Number(val).toLocaleString(undefined, { maximumFractionDigits: 0 })
            }
        },
        grid: {
            borderColor: '#f1f1f1',
            strokeDashArray: 3
        },
        tooltip: {
            y: {
                formatter: (val) => `${Number(val).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`
            }
        },
        legend: {
            position: 'top',
            horizontalAlign: 'right',
            fontSize: '12px'
        }
    };

    const trendSeries = [
        {
            name: 'Material Expenses',
            data: [
                allocatedBeforeVat * 0.08,
                allocatedBeforeVat * 0.15,
                allocatedBeforeVat * 0.12,
                allocatedBeforeVat * 0.20,
                allocatedBeforeVat * 0.18,
                allocatedBeforeVat * 0.25
            ]
        },
        {
            name: 'Service Allocations',
            data: [
                allocatedBeforeVat * 0.04,
                allocatedBeforeVat * 0.07,
                allocatedBeforeVat * 0.09,
                allocatedBeforeVat * 0.12,
                allocatedBeforeVat * 0.10,
                allocatedBeforeVat * 0.14
            ]
        }
    ];

    // Dummy KPIs
    const vatLoad = allocatedAfterVat - allocatedBeforeVat;
    const vatPercentage = allocatedBeforeVat > 0 ? (vatLoad / allocatedBeforeVat) * 100 : 0;
    const averageLineItemCost = allocatedBeforeVat > 0 ? (allocatedBeforeVat / 18) : 0; // Dummy 18 items average
    const efficiencyIndex = Math.max(50, Math.min(100, Math.round(100 - (utilizationRate > 100 ? (utilizationRate - 100) * 1.5 : (100 - utilizationRate) * 0.5))));

    return (
        <div className="mb-4">
            {/* KPI Cards */}
            <Row className="g-3 mb-3">
                <Col xl={3} md={6}>
                    <Card className="border-0 shadow-sm h-100 bg-white">
                        <CardBody className="d-flex align-items-center justify-content-between p-3">
                            <div>
                                <small className="text-uppercase text-muted fw-semibold d-block mb-1" style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>
                                    Utilization Ratio
                                </small>
                                <h4 className="fw-bold mb-1 font-monospace">{utilizationRate.toFixed(2)}%</h4>
                                <small className="text-muted d-block">
                                    of BOQ Estimated Cost
                                </small>
                            </div>
                            <div className="avatar-title bg-light-primary rounded-circle p-2 text-primary">
                                <IconifyIcon icon="solar:chart-square-broken" className="fs-24" />
                            </div>
                        </CardBody>
                    </Card>
                </Col>

                <Col xl={3} md={6}>
                    <Card className="border-0 shadow-sm h-100 bg-white">
                        <CardBody className="d-flex align-items-center justify-content-between p-3">
                            <div>
                                <small className="text-uppercase text-muted fw-semibold d-block mb-1" style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>
                                    Total Tax Load (VAT)
                                </small>
                                <h4 className="fw-bold mb-1 font-monospace text-primary">
                                    {vatLoad.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                                </h4>
                                <small className="text-muted d-block">
                                    Effective VAT: <span className="fw-semibold text-dark font-monospace">{vatPercentage.toFixed(1)}%</span>
                                </small>
                            </div>
                            <div className="avatar-title bg-light-success rounded-circle p-2 text-success">
                                <IconifyIcon icon="solar:calculator-broken" className="fs-24" />
                            </div>
                        </CardBody>
                    </Card>
                </Col>

                <Col xl={3} md={6}>
                    <Card className="border-0 shadow-sm h-100 bg-white">
                        <CardBody className="d-flex align-items-center justify-content-between p-3">
                            <div>
                                <small className="text-uppercase text-muted fw-semibold d-block mb-1" style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>
                                    Mean Item Cost
                                </small>
                                <h4 className="fw-bold mb-1 font-monospace text-dark">
                                    {averageLineItemCost.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                                </h4>
                                <small className="text-muted d-block">
                                    Based on allocation averages
                                </small>
                            </div>
                            <div className="avatar-title bg-light-warning rounded-circle p-2 text-warning">
                                <IconifyIcon icon="solar:box-broken" className="fs-24" />
                            </div>
                        </CardBody>
                    </Card>
                </Col>

                <Col xl={3} md={6}>
                    <Card className="border-0 shadow-sm h-100 bg-white">
                        <CardBody className="d-flex align-items-center justify-content-between p-3">
                            <div>
                                <small className="text-uppercase text-muted fw-semibold d-block mb-1" style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>
                                    Budget Health Score
                                </small>
                                <h4 className={`fw-bold mb-1 font-monospace ${efficiencyIndex > 80 ? 'text-success' : 'text-warning'}`}>{efficiencyIndex}/100</h4>
                                <small className="text-muted d-block">
                                    {efficiencyIndex > 90 ? 'Excellent resource fit' : 'Close to estimate limits'}
                                </small>
                            </div>
                            <div className="avatar-title bg-light-danger rounded-circle p-2 text-danger">
                                <IconifyIcon icon="solar:heart-broken" className="fs-24" />
                            </div>
                        </CardBody>
                    </Card>
                </Col>
            </Row>

            {/* Main Progress Indicator */}
            <Card className="mb-3 border-0 shadow-sm">
                <CardBody className="p-3">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                        <span className="fw-semibold text-dark fs-14">
                            Budget Capacity Utilization Limit
                        </span>
                        <span className="font-monospace fw-bold fs-14">
                            {Number(allocatedBeforeVat).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                            {' '} / {' '}
                            {Number(estimatedCost).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                            {' '} ({utilizationRate.toFixed(1)}%)
                        </span>
                    </div>
                    <ProgressBar 
                        now={Math.min(utilizationRate, 100)} 
                        variant={getProgressBarVariant(utilizationRate)} 
                        style={{ height: '8px' }}
                        animated={utilizationRate > 90}
                    />
                    {isOverBudget && (
                        <div className="mt-2 text-danger fs-12 d-flex align-items-center gap-1">
                            <IconifyIcon icon="solar:danger-triangle-bold" className="fs-14" />
                            <span>Warning: Budget allocation is exceeding the capacity limit by {(utilizationRate - 100).toFixed(1)}%</span>
                        </div>
                    )}
                </CardBody>
            </Card>

            {/* Charts Section */}
            <Row className="g-3">
                <Col xl={4} md={6}>
                    <Card className="border-0 shadow-sm h-100 bg-white">
                        <CardHeader className="py-2 border-bottom bg-transparent">
                            <span className="fw-semibold text-dark fs-14 d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:pie-chart-broken" className="text-primary" />
                                Category Cost Distribution
                            </span>
                        </CardHeader>
                        <CardBody className="d-flex align-items-center justify-content-center p-3">
                            <div className="w-100">
                                <ReactApexChart
                                    options={categoryChartOptions}
                                    series={categorySeries}
                                    type="donut"
                                    height={270}
                                />
                            </div>
                        </CardBody>
                    </Card>
                </Col>

                <Col xl={4} md={6}>
                    <Card className="border-0 shadow-sm h-100 bg-white">
                        <CardHeader className="py-2 border-bottom bg-transparent">
                            <span className="fw-semibold text-dark fs-14 d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:sort-by-time-broken" className="text-info" />
                                Top Budget Cost Drivers
                            </span>
                        </CardHeader>
                        <CardBody className="p-3">
                            <ReactApexChart
                                options={driversChartOptions}
                                series={driversSeries}
                                type="bar"
                                height={260}
                            />
                        </CardBody>
                    </Card>
                </Col>

                <Col xl={4} md={12}>
                    <Card className="border-0 shadow-sm h-100 bg-white">
                        <CardHeader className="py-2 border-bottom bg-transparent">
                            <span className="fw-semibold text-dark fs-14 d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:graph-up-broken" className="text-success" />
                                Estimated Cash Flow Schedule
                            </span>
                        </CardHeader>
                        <CardBody className="p-3">
                            <ReactApexChart
                                options={trendChartOptions}
                                series={trendSeries}
                                type="area"
                                height={260}
                            />
                        </CardBody>
                    </Card>
                </Col>
            </Row>
        </div>
    );
};

export default BudgetAnalysisSection;
